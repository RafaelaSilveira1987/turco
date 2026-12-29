<?php
declare(strict_types=1);
require __DIR__.'/bootstrap.php';
auth();
$path=rawurldecode(parse_url($_SERVER['REQUEST_URI']??'',PHP_URL_PATH));
$valid=in_array($path,['/app.js','/data.js','/styles.css','/apostila.pdf'],true)||preg_match('~^/(?:imagens/[a-z0-9-]+\\.svg|icons/icon-(?:192|512)\\.png)$~D',$path);
if(!$valid){http_response_code(404);exit;}
$root=realpath(__DIR__);$file=realpath(__DIR__. $path);
if(!$file||!str_starts_with($file,$root.DIRECTORY_SEPARATOR)||!is_file($file)){http_response_code(404);exit;}
$ext=strtolower(pathinfo($file,PATHINFO_EXTENSION));
$mime=['js'=>'application/javascript; charset=utf-8','css'=>'text/css; charset=utf-8','pdf'=>'application/pdf','svg'=>'image/svg+xml','png'=>'image/png'][$ext]??'application/octet-stream';
header('Content-Type: '.$mime);header('Cache-Control: no-store, private');readfile($file);
