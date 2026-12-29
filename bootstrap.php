<?php
declare(strict_types=1);
ini_set('display_errors','0');
ini_set('log_errors','1');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('X-Frame-Options: DENY');
if (PHP_SAPI !== 'cli') {
    if (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off') {
        // TLS terminates at the EasyPanel reverse proxy; HTTPS is required publicly.
        if (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') !== 'https') {http_response_code(400);exit('HTTPS obrigatório.');}
    }
    session_name('turco_v4_sess');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
    ini_set('session.use_strict_mode','1');
    session_start();
    if (!isset($_SESSION['csrf'])) $_SESSION['csrf']=bin2hex(random_bytes(32));
}
function db(): PDO {
    static $pdo=null;
    if ($pdo !== null) return $pdo;
    $host=getenv('DB_HOST');$port=getenv('DB_PORT')?:'5432';
    $name=getenv('DB_NAME');$user=getenv('DB_USER');$pass=getenv('DB_PASSWORD');
    if (!$host||!$name||!$user||$pass===false||$pass==='') throw new RuntimeException('Banco não configurado.');
    $pdo=new PDO("pgsql:host={$host};port={$port};dbname={$name};sslmode=prefer",$user,$pass,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
    return $pdo;
}
function auth(): int {
    if (!isset($_SESSION['uid']) || !is_int($_SESSION['uid'])) {http_response_code(401);exit('Faça login.');}
    return $_SESSION['uid'];
}
function csrf(): void {
    $token=$_SERVER['HTTP_X_CSRF_TOKEN']??$_POST['csrf']??'';
    if (!is_string($token)||!hash_equals($_SESSION['csrf']??'', $token)) {http_response_code(403);exit('Token inválido.');}
}
function json_out(array $obj,int $status=200): never {
    http_response_code($status);header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');echo json_encode($obj,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);exit;
}
