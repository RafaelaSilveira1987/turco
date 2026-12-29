<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';
header('Cache-Control: no-store, private');
if (!isset($_SESSION['uid'])) {
    $message='';
    if ($_SERVER['REQUEST_METHOD']==='POST') {
        csrf();
        $username=trim((string)($_POST['username']??''));
        $password=(string)($_POST['password']??'');
        if (strlen($username)>120 || strlen($password)>1024 || !$username || !$password) $message='Credenciais inválidas.';
        else {
            try {
                $pdo=db();$ip=hash('sha256',(string)($_SERVER['REMOTE_ADDR']??'unknown'));
                $stmt=$pdo->prepare("SELECT COUNT(*) FROM login_attempts WHERE username=:u AND ip_hash=:i AND attempted_at>NOW()-INTERVAL '15 minutes'");
                $stmt->execute(['u'=>$username,'i'=>$ip]);
                $blocked=(int)$stmt->fetchColumn()>=5;
                $stmt=$pdo->prepare('SELECT id,password_hash FROM users WHERE username=:u AND active=TRUE');$stmt->execute(['u'=>$username]);$row=$stmt->fetch(PDO::FETCH_ASSOC);
                $dummy='$2y$12$qxig8dsK4rOHlCO5oNdbOe.eR1bnJWhh8f0mYXIfT2zOnPl5DJ1eK';
                $ok=password_verify($password,$row['password_hash']??$dummy);
                if (!$blocked && $row && $ok) {
                    session_regenerate_id(true);$_SESSION['uid']=(int)$row['id'];$_SESSION['csrf']=bin2hex(random_bytes(32));
                    $pdo->prepare('DELETE FROM login_attempts WHERE username=:u AND ip_hash=:i')->execute(['u'=>$username,'i'=>$ip]);
                    header('Location: ./',true,303);exit;
                }
                $pdo->prepare('INSERT INTO login_attempts(username,ip_hash) VALUES(:u,:i)')->execute(['u'=>$username,'i'=>$ip]);
                $message='Usuário ou senha inválidos. Após várias tentativas, tente novamente mais tarde.';
            } catch(Throwable $e){error_log($e->getMessage());$message='Não foi possível autenticar. Confira a configuração do servidor.';}
        }
    }
    $msg=htmlspecialchars($message,ENT_QUOTES,'UTF-8');$token=htmlspecialchars($_SESSION['csrf'],ENT_QUOTES,'UTF-8');
    echo '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#115e57"><title>Entrar · Turco Rafa & Emre</title><style>body{margin:0;background:#f7f6f2;color:#193a36;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100dvh}main{max-width:390px;width:calc(100% - 54px);background:white;border-radius:22px;padding:28px;box-shadow:0 6px 28px #10231f18}h1{font-size:26px;margin-bottom:8px}p{color:#546660}label{display:block;margin:18px 0 7px;font-weight:600}input{width:100%;box-sizing:border-box;border:1px solid #cbd7d3;border-radius:12px;padding:13px;font-size:16px}button{background:#115e57;color:white;border:0;border-radius:12px;width:100%;padding:15px;font-size:16px;font-weight:700;margin-top:23px;cursor:pointer}.err{color:#a13232;font-size:14px}</style></head><body><main><h1>🇹🇷 Rafa & Emre</h1><p>Seu espaço privado de estudos de turco.</p><form method="post" action="./"><input type="hidden" name="csrf" value="'.$token.'"><label for="user">Usuário</label><input id="user" name="username" autocomplete="username" required maxlength="120"><label for="pass">Senha</label><input id="pass" name="password" type="password" autocomplete="current-password" required><button type="submit">Entrar no meu caderno</button></form><p class="err" role="alert">'.$msg.'</p><p><small>Seus estudos são salvos na VPS após o login.</small></p></main></body></html>';exit;
}
try {
 $stmt=db()->prepare('SELECT state,revision FROM user_progress WHERE user_id=:u');$stmt->execute(['u'=>$_SESSION['uid']]);$row=$stmt->fetch(PDO::FETCH_ASSOC);
 $state=$row?json_decode($row['state'],true,512,JSON_THROW_ON_ERROR):[];
 $init=['state'=>$state,'revision'=>$row?(int)$row['revision']:0,'csrf'=>$_SESSION['csrf']];
 $json=json_encode($init,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_INVALID_UTF8_SUBSTITUTE);
 $shell=file_get_contents(__DIR__.'/app-shell.html');
 header('Content-Type: text/html; charset=utf-8');echo str_replace('/*SERVER_BOOT*/','window.__INIT__='.$json.';', $shell);
} catch(Throwable $e){error_log($e->getMessage());http_response_code(503);echo 'Serviço de dados indisponível. Nenhum dado local foi sobrescrito.';}
