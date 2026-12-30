<?php
declare(strict_types=1);

/**
 * Deterministic PDO database connection factory.
 *
 * Resolution priority:
 * 1. PARKWISE_DB_DSN env var (used by isolated automated tests, e.g., sqlite:/tmp/... or mysql:...)
 * 2. DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASS environment variables
 * 3. Optional gitignored backend/config/db.local.php returning an associative array
 * 4. Standard XAMPP Control Panel defaults (127.0.0.1:3306, parkwise_bcp, root, "")
 */
function getDbConnection(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    $overrideDsn = getenv('PARKWISE_DB_DSN');
    if (is_string($overrideDsn) && $overrideDsn !== '') {
        $user = getenv('PARKWISE_DB_USER');
        $pass = getenv('PARKWISE_DB_PASS');
        $pdo = new PDO(
            $overrideDsn,
            $user !== false ? $user : null,
            $pass !== false ? $pass : null,
            $options
        );
        if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') {
            $pdo->exec('PRAGMA foreign_keys = ON;');
        }
        return $pdo;
    }

    $localConfigPath = __DIR__ . '/db.local.php';
    $localConfig = is_file($localConfigPath) ? (array) require $localConfigPath : [];

    $host = getenv('DB_HOST') !== false ? (string) getenv('DB_HOST') : (string) ($localConfig['host'] ?? '127.0.0.1');
    $port = getenv('DB_PORT') !== false ? (string) getenv('DB_PORT') : (string) ($localConfig['port'] ?? '3306');
    $dbname = getenv('DB_NAME') !== false ? (string) getenv('DB_NAME') : (string) ($localConfig['dbname'] ?? 'parkwise_bcp');
    $username = getenv('DB_USER') !== false ? (string) getenv('DB_USER') : (string) ($localConfig['username'] ?? 'root');
    $password = getenv('DB_PASS') !== false ? (string) getenv('DB_PASS') : (string) ($localConfig['password'] ?? '');

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $dbname);
    $pdo = new PDO($dsn, $username, $password, $options);

    return $pdo;
}
