<?php
declare(strict_types=1);

/**
 * Router script for PHP built-in server (`php -S`), Laravel Herd, and Sail dev servers.
 * Blocks direct HTTP access to internal config/, lib/, and tests/ directories while
 * allowing /api/*.php endpoints to execute cleanly.
 */

$uriPath = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

if (preg_match('#^/(config|lib|tests)(/|$)#', $uriPath) === 1) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Forbidden', 'code' => 'FORBIDDEN']);
    return true;
}

$target = __DIR__ . $uriPath;
if ($uriPath !== '/' && is_file($target)) {
    return false;
}

http_response_code(404);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['error' => 'Endpoint not found.', 'code' => 'NOT_FOUND']);
return true;
