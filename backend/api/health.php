<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

bootstrapApi(['GET', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

try {
    $pdo = getDbConnection();
    $driver = (string) $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    $pdo->query('SELECT 1');

    jsonResponse([
        'status' => 'ok',
        'service' => 'parkwise-bcp-api',
        'campus' => "Bestlink College of the Philippines - Millionaire's Village Campus",
        'driver' => $driver,
        'timestamp' => nowTimestamp(),
    ]);
} catch (Throwable $e) {
    jsonError('Database connection unavailable.', 503, 'DB_UNAVAILABLE');
}
