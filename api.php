<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';
header('Cache-Control: no-store');
$userId=auth();
$uri=parse_url($_SERVER['REQUEST_URI']??'',PHP_URL_PATH);
if ($uri==='/api/logout' && $_SERVER['REQUEST_METHOD']==='POST') {
 csrf();$_SESSION=[];session_regenerate_id(true);session_destroy();json_out(['ok'=>true]);
}
if ($uri==='/api/audio') {require __DIR__.'/audio.php';exit;}
if ($uri!=='/api/state') json_out(['error'=>'Rota não encontrada'],404);
if ($_SERVER['REQUEST_METHOD']==='GET') {
 try{$s=db()->prepare('SELECT state,revision FROM user_progress WHERE user_id=:u');$s->execute(['u'=>$userId]);$r=$s->fetch(PDO::FETCH_ASSOC);json_out(['state'=>$r?json_decode($r['state'],true):new stdClass(),'revision'=>$r?(int)$r['revision']:0]);}catch(Throwable $e){error_log($e->getMessage());json_out(['error'=>'Indisponível'],503);}
}
if ($_SERVER['REQUEST_METHOD']!=='PUT') json_out(['error'=>'Método não permitido'],405);
csrf();
if ((int)($_SERVER['CONTENT_LENGTH']??0)>1048576) json_out(['error'=>'Progresso excede 1 MB'],413);
try {
 $body=file_get_contents('php://input');if(strlen($body)>1048576)json_out(['error'=>'Dados excedem 1 MB'],413);
 $input=json_decode($body,true,512,JSON_THROW_ON_ERROR);
 if(!is_array($input)||!isset($input['revision'])||!is_int($input['revision'])||$input['revision']<0||!isset($input['state'])||!is_array($input['state']))json_out(['error'=>'Dados inválidos'],422);
 $state=$input['state'];
 $allowed=['sessions','cards','minutes','notes','notebook','customCards'];
 foreach($state as $key=>$value){if(!in_array($key,$allowed,true)||!is_array($value))json_out(['error'=>'Formato não permitido'],422);}
 $json=json_encode($state,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
 $pdo=db();$pdo->beginTransaction();
 if($input['revision']===0){
  $sql="INSERT INTO user_progress(user_id,state,revision) VALUES(:u,CAST(:s AS jsonb),1) ON CONFLICT (user_id) DO NOTHING RETURNING revision";
  $st=$pdo->prepare($sql);$st->execute(['u'=>$userId,'s'=>$json]);
 } else {
  $sql="UPDATE user_progress SET state=CAST(:s AS jsonb),revision=revision+1,updated_at=NOW() WHERE user_id=:u AND revision=:r RETURNING revision";
  $st=$pdo->prepare($sql);$st->execute(['u'=>$userId,'s'=>$json,'r'=>$input['revision']]);
 }
 $newRev=$st->fetchColumn();$pdo->commit();if(!$newRev)json_out(['error'=>'Conflito de versão. Recarregue antes de salvar.'],409);
 json_out(['ok'=>true,'revision'=>(int)$newRev]);
} catch(Throwable $e){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();error_log($e->getMessage());json_out(['error'=>'Não foi possível salvar'],503);}
