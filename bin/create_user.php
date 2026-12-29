<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit("Somente CLI\n");
require dirname(__DIR__).'/bootstrap.php';
$username=$argv[1]??'';
if(!preg_match('/^[a-zA-Z0-9._@-]{3,120}$/',$username))exit("Uso: php bin/create_user.php nome_usuario\n");
echo "Senha (não será exibida): ";
if(function_exists('shell_exec')) shell_exec('stty -echo');
$password=rtrim((string)fgets(STDIN),"\r\n");
if(function_exists('shell_exec')) shell_exec('stty echo');echo "\n";
if(strlen($password)<12)exit("Use senha com pelo menos 12 caracteres.\n");
$stmt=db()->prepare('INSERT INTO users(username,password_hash) VALUES(:u,:p) ON CONFLICT (username) DO NOTHING RETURNING id');
$stmt->execute(['u'=>$username,'p'=>password_hash($password,PASSWORD_DEFAULT)]);
$id=$stmt->fetchColumn();echo $id?"Conta criada. ID: $id\n":"Usuário já existe; nenhuma senha alterada.\n";
