<?php
declare(strict_types=1);

/**
 * Lightweight zero-dependency .env file loader (never overrides explicit process env vars).
 * Supports LAMP, WAMP, XAMPP, Laragon, Laravel Herd, Laravel Sail, DDEV, and Docker.
 */
function loadDotEnvOnce(): array
{
    static $parsed = null;
    if ($parsed !== null) {
        return $parsed;
    }

    $parsed = [];
    $envPath = dirname(__DIR__, 2) . '/.env';
    if (!is_file($envPath) || !is_readable($envPath)) {
        return $parsed;
    }

    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return $parsed;
    }

    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        $pos = strpos($trimmed, '=');
        if ($pos === false) {
            continue;
        }
        $key = trim(substr($trimmed, 0, $pos));
        $val = trim(substr($trimmed, $pos + 1));
        if ($key === '') {
            continue;
        }
        if (
            (str_starts_with($val, '"') && str_ends_with($val, '"'))
            || (str_starts_with($val, "'") && str_ends_with($val, "'"))
        ) {
            $val = substr($val, 1, -1);
        }
        $parsed[$key] = $val;
    }

    return $parsed;
}

/**
 * Resolves a config value across process env -> .env file -> local config -> fallback.
 */
function resolveDbSetting(array $envKeys, array $localConfig, string $localKey, string $default): string
{
    foreach ($envKeys as $key) {
        $envVal = getenv($key);
        if ($envVal !== false && $envVal !== '') {
            return (string) $envVal;
        }
    }

    $dotEnv = loadDotEnvOnce();
    foreach ($envKeys as $key) {
        if (array_key_exists($key, $dotEnv) && $dotEnv[$key] !== '') {
            return (string) $dotEnv[$key];
        }
    }

    if (array_key_exists($localKey, $localConfig)) {
        return (string) $localConfig[$localKey];
    }

    return $default;
}

/**
 * Deterministic PDO database connection factory.
 *
 * Resolution priority:
 * 1. PARKWISE_DB_DSN env var (isolated automated tests)
 * 2. Process env vars (DB_HOST / DB_PORT / DB_NAME|DB_DATABASE / DB_USER|DB_USERNAME / DB_PASS|DB_PASSWORD)
 * 3. Root .env file (shared across frontend & backend)
 * 4. DDEV runtime defaults (when IS_DDEV_PROJECT=true -> host=db, db=db, user=db, pass=db)
 * 5. Optional gitignored backend/config/db.local.php
 * 6. Standard XAMPP / WAMP / Laragon / Herd defaults (127.0.0.1:3306, parkwise_bcp, root, "")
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

    $isDdev = getenv('IS_DDEV_PROJECT') === 'true';
    $localConfigPath = __DIR__ . '/db.local.php';
    $localConfig = is_file($localConfigPath) ? (array) require $localConfigPath : [];

    $host = resolveDbSetting(['DB_HOST'], $localConfig, 'host', $isDdev ? 'db' : '127.0.0.1');
    $port = resolveDbSetting(['DB_PORT'], $localConfig, 'port', '3306');
    $dbname = resolveDbSetting(['DB_NAME', 'DB_DATABASE'], $localConfig, 'dbname', $isDdev ? 'db' : 'parkwise_bcp');
    $username = resolveDbSetting(['DB_USER', 'DB_USERNAME'], $localConfig, 'username', $isDdev ? 'db' : 'root');
    $password = resolveDbSetting(['DB_PASS', 'DB_PASSWORD'], $localConfig, 'password', $isDdev ? 'db' : '');

    // Optional TLS for managed cloud MySQL / TiDB Cloud Serverless (zero effect locally)
    $sslMode = strtolower(resolveDbSetting(['DB_SSL', 'DB_SSL_MODE'], $localConfig, 'ssl', ''));
    $sslCa = resolveDbSetting(['DB_SSL_CA'], $localConfig, 'ssl_ca', '');
    $enableSsl = in_array($sslMode, ['1', 'true', 'yes', 'required', 'verify_identity', 'verify_ca'], true)
        || $sslCa !== '';
    if ($enableSsl) {
        $sslCaAttr = defined('Pdo\\Mysql::ATTR_SSL_CA')
            ? constant('Pdo\\Mysql::ATTR_SSL_CA')
            : PDO::MYSQL_ATTR_SSL_CA;
        $sslVerifyAttr = defined('Pdo\\Mysql::ATTR_SSL_VERIFY_SERVER_CERT')
            ? constant('Pdo\\Mysql::ATTR_SSL_VERIFY_SERVER_CERT')
            : (defined('PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT') ? PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT : null);

        $caCandidates = array_filter([
            $sslCa,
            '/etc/ssl/certs/ca-certificates.crt',
            '/etc/pki/tls/certs/ca-bundle.crt',
            '/etc/ssl/cert.pem',
        ]);
        foreach ($caCandidates as $candidate) {
            if (is_file($candidate)) {
                $options[$sslCaAttr] = $candidate;
                break;
            }
        }
        if ($sslVerifyAttr !== null) {
            $options[$sslVerifyAttr] = true;
        }
    }

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $dbname);
    $pdo = new PDO($dsn, $username, $password, $options);

    // Align MySQL/MariaDB/TiDB session timezone with Philippine Standard Time (Asia/Manila +08:00)
    $tzOffset = resolveDbSetting(['APP_DB_TZ_OFFSET'], $localConfig, 'tz_offset', '+08:00');
    if (preg_match('/^[+-]\d{2}:\d{2}$/', $tzOffset) === 1) {
        $pdo->exec("SET time_zone = '{$tzOffset}'");
    }

    return $pdo;
}
