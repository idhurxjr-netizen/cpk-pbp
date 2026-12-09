<?php
declare(strict_types=1);

require_once __DIR__ . '/../Controllers/HealthController.php';
require_once __DIR__ . '/../Controllers/AuthController.php';
require_once __DIR__ . '/../Controllers/ContactController.php';
require_once __DIR__ . '/../Controllers/ChatController.php';
require_once __DIR__ . '/../Controllers/AvatarController.php';

$router->get('/api/health', [new HealthController($config), 'index']);

$auth = new AuthController($config);

$router->post('/api/auth/register', [$auth, 'register']);
$router->post('/api/auth/login', [$auth, 'login']);
$router->get('/api/me', [$auth, 'me']);
$router->delete('/api/me', [$auth, 'deleteMe']);

$contacts = new ContactController($config);

$router->get('/api/contacts', [$contacts, 'index']);
$router->post('/api/contacts', [$contacts, 'store']);
$router->put('/api/contacts/{id}', [$contacts, 'update']);
$router->delete('/api/contacts/{id}', [$contacts, 'destroy']);

$chat = new ChatController($config);

$router->get('/api/conversations', [$chat, 'index']);
$router->post('/api/conversations', [$chat, 'start']);
$router->get('/api/conversations/{id}/messages', [$chat, 'messages']);
$router->post('/api/conversations/{id}/messages', [$chat, 'send']);

$router->post('/api/me/avatar', [$auth, 'uploadAvatar']);
$router->get('/api/avatars/{file}', [new AvatarController(), 'show']);