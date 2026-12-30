<?php
declare(strict_types=1);
// Called from api.php after session auth; no direct public access through Apache.
if (!isset($userId) || !is_int($userId)) {http_response_code(401);exit;}
const AUDIO_LIMIT = 8388608;     // 8 MiB per MP3
const USER_AUDIO_QUOTA = 314572800; // 300 MiB per account
$method=$_SERVER['REQUEST_METHOD']??'GET';
$card=trim((string)($_GET['card']??$_POST['card']??''));
if ($method==='GET' && isset($_GET['list'])) {
  try {
    $s=db()->prepare('SELECT card_id,size_bytes FROM user_audio WHERE user_id=:u ORDER BY card_id');
    $s->execute(['u'=>$userId]);
    json_out(['files'=>$s->fetchAll(PDO::FETCH_ASSOC),'limitBytes'=>AUDIO_LIMIT,'quotaBytes'=>USER_AUDIO_QUOTA]);
  } catch(Throwable $e) {error_log($e->getMessage());json_out(['error'=>'Áudios indisponíveis'],503);}
}
if ($card==='' || strlen($card)>120 || !preg_match('/^[A-Za-z0-9_-]+$/D',$card)) json_out(['error'=>'Cartão inválido'],422);
if ($method==='GET') {
  try {
    $s=db()->prepare("SELECT encode(payload,'base64') FROM user_audio WHERE user_id=:u AND card_id=:c");
    $s->execute(['u'=>$userId,'c'=>$card]);
    $encoded=$s->fetchColumn();
    if($encoded===false) json_out(['error'=>'Áudio não cadastrado'],404);
    $raw=base64_decode((string)$encoded,true);
    if($raw===false) json_out(['error'=>'Arquivo indisponível'],503);
    header('Content-Type: audio/mpeg');
    header('Content-Disposition: inline; filename="audio.mp3"');
    header('Content-Length: '.strlen($raw));
    header('Cache-Control: private, no-store');
    header('X-Content-Type-Options: nosniff');
    echo $raw;exit;
  }catch(Throwable $e){error_log($e->getMessage());json_out(['error'=>'Áudio indisponível'],503);}
}
if ($method==='DELETE') {
  csrf();
  try {
    $s=db()->prepare('DELETE FROM user_audio WHERE user_id=:u AND card_id=:c');
    $s->execute(['u'=>$userId,'c'=>$card]);
    json_out(['ok'=>true]);
  }catch(Throwable $e){error_log($e->getMessage());json_out(['error'=>'Falha ao excluir o áudio'],503);}
}
if ($method!=='POST') json_out(['error'=>'Método não permitido'],405);
csrf();
// PHP discards the body when post_max_size is exceeded.
if ((int)($_SERVER['CONTENT_LENGTH']??0)>10485760) json_out(['error'=>'Envio excede 10 MB'],413);
$upload=$_FILES['audio']??null;
if(!is_array($upload)) json_out(['error'=>'Envie um arquivo MP3 de até 8 MB'],422);
$err=(int)($upload['error']??UPLOAD_ERR_NO_FILE);
if($err===UPLOAD_ERR_INI_SIZE||$err===UPLOAD_ERR_FORM_SIZE)json_out(['error'=>'MP3 excede o limite de 8 MB'],413);
if($err!==UPLOAD_ERR_OK) json_out(['error'=>'Falha no envio do MP3'],422);
$bytes=(int)($upload['size']??0);
$tmp=$upload['tmp_name']??'';
if($bytes<128||$bytes>AUDIO_LIMIT||!is_string($tmp)||!is_uploaded_file($tmp))json_out(['error'=>'MP3 inválido ou maior que 8 MB'],422);
// Validate audio signatures. Browser MIME and extension are not trusted.
$head=file_get_contents($tmp,false,null,0,8192);
if(!is_string($head)||strlen($head)<4)json_out(['error'=>'Formato de áudio inválido'],415);
$valid=strncmp($head,'ID3',3)===0;
if(!$valid){
  for($i=0;$i+3<min(strlen($head),4096);$i++){
    $b0=ord($head[$i]);$b1=ord($head[$i+1]);$b2=ord($head[$i+2]);
    if($b0===255 && ($b1&224)===224 && ($b1&6)!==0 && ($b2&240)!==240 && ($b2&240)!==0){$valid=true;break;}
  }
}
if(!$valid)json_out(['error'=>'Envie um arquivo MP3 válido'],415);
$payload=file_get_contents($tmp);
if(!is_string($payload)||strlen($payload)!==$bytes)json_out(['error'=>'Erro na leitura do arquivo'],422);
$original=(string)($upload['name']??'audio.mp3');
$original=substr(preg_replace('/[^A-Za-z0-9._-]/','_',basename($original))??'audio.mp3',0,180);
try {
 $pdo=db();$pdo->beginTransaction();
 // Serialize uploads per account to enforce quota even for concurrent requests.
 $lock=$pdo->prepare('SELECT id FROM users WHERE id=:u FOR UPDATE');$lock->execute(['u'=>$userId]);
 if(!$lock->fetchColumn())throw new RuntimeException('Conta indisponível');
 $sum=$pdo->prepare('SELECT COALESCE(SUM(size_bytes),0) FROM user_audio WHERE user_id=:u AND card_id<>:c');
 $sum->execute(['u'=>$userId,'c'=>$card]);
 if((int)$sum->fetchColumn()+$bytes>USER_AUDIO_QUOTA){$pdo->rollBack();json_out(['error'=>'Limite de 300 MB de áudios atingido. Remova MP3s antigos.'],413);}
 $s=$pdo->prepare("INSERT INTO user_audio(user_id,card_id,payload,size_bytes,original_name) VALUES(:u,:c,decode(:p,'base64'),:sz,:n) ON CONFLICT (user_id,card_id) DO UPDATE SET payload=EXCLUDED.payload,size_bytes=EXCLUDED.size_bytes,original_name=EXCLUDED.original_name,uploaded_at=NOW()");
 $s->execute(['u'=>$userId,'c'=>$card,'p'=>base64_encode($payload),'sz'=>$bytes,'n'=>$original]);
 $pdo->commit();json_out(['ok'=>true,'card'=>$card,'bytes'=>$bytes]);
}catch(Throwable $e){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();error_log($e->getMessage());json_out(['error'=>'Não foi possível gravar o MP3'],503);}
