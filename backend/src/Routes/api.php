<?php
declare(strict_types=1);

require_once __DIR__ . '/../Controllers/HealthController.php';
require_once __DIR__ . '/../Controllers/AuthController.php';
require_once __DIR__ . '/../Controllers/ContactController.php';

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