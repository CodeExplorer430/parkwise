#!/usr/bin/env php
<?php
declare(strict_types=1);

/**
 * Pure PHP PDO idempotent schema & seed importer for TiDB Cloud Serverless / remote MySQL.
 *
 * Reads connection settings from process environment variables:
 *   DB_HOST, DB_PORT (default 4000), DB_NAME (default parkwise_bcp),
 *   DB_USER, DB_PASS, DB_SSL (default true), DB_SSL_CA.
 *
 * Never logs or persists passwords.
 */

$host = getenv('DB_HOST') ?: '';
$port = getenv('DB_PORT') ?: '4000';
$dbName = getenv('DB_NAME') ?: 'parkwise_bcp';
$user = getenv('DB_USER') ?: '';
$pass = getenv('DB_PASS') ?: '';
$sslEnv = strtolower(getenv('DB_SSL') ?: 'true');
$sslCa = getenv('DB_SSL_CA') ?: '';

if ($host === '' || $user === '') {
    fwrite(STDERR, "Missing required DB_HOST or DB_USER environment variables.\n");
    exit(2);
}

$schemaPath = dirname(__DIR__) . '/database/schema.sql';
if (!is_file($schemaPath)) {
    fwrite(STDERR, "Schema file not found: {$schemaPath}\n");
    exit(2);
}

$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

if (in_array($sslEnv, ['1', 'true', 'yes', 'required'], true)) {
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

try {
    // Connect without selecting database first so CREATE DATABASE IF NOT EXISTS succeeds cleanly
    $dsn = sprintf('mysql:host=%s;port=%s;charset=utf8mb4', $host, $port);
    $pdo = new PDO($dsn, $user, $pass, $options);

    $rawSql = file_get_contents($schemaPath);
    if ($rawSql === false) {
        throw new RuntimeException('Unable to read database/schema.sql');
    }

    // Replace default DB name if caller chose a custom DB_NAME
    if ($dbName !== 'parkwise_bcp') {
        $rawSql = str_replace('`parkwise_bcp`', '`' . str_replace('`', '', $dbName) . '`', $rawSql);
    }

    // Split SQL safely on semicolons outside string literals and comments
    $statements = [];
    $current = '';
    $inSingle = false;
    $inDouble = false;
    $len = strlen($rawSql);

    for ($i = 0; $i < $len; $i++) {
        $ch = $rawSql[$i];
        $next = $i + 1 < $len ? $rawSql[$i + 1] : '';

        if (!$inSingle && !$inDouble && $ch === '-' && $next === '-') {
            while ($i < $len && $rawSql[$i] !== "\n") {
                $i++;
            }
            continue;
        }
        if ($ch === "'" && !$inDouble) {
            $escaped = ($i > 0 && $rawSql[$i - 1] === '\\');
            if (!$escaped) {
                $inSingle = !$inSingle;
            }
        } elseif ($ch === '"' && !$inSingle) {
            $escaped = ($i > 0 && $rawSql[$i - 1] === '\\');
            if (!$escaped) {
                $inDouble = !$inDouble;
            }
        }

        if ($ch === ';' && !$inSingle && !$inDouble) {
            $trimmed = trim($current);
            if ($trimmed !== '') {
                $statements[] = $trimmed;
            }
            $current = '';
        } else {
            $current .= $ch;
        }
    }
    if (trim($current) !== '') {
        $statements[] = trim($current);
    }

    $executed = 0;
    foreach ($statements as $stmt) {
        $pdo->exec($stmt);
        $executed++;
    }

    $pdo->exec('USE `' . str_replace('`', '', $dbName) . '`');

    // Idempotent additive column migrations for existing databases
    $colCheck = $pdo->prepare(
        'SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = \'users\' AND COLUMN_NAME = \'avatar_url\''
    );
    $colCheck->execute([$dbName]);
    if ((int) $colCheck->fetchColumn() === 0) {
        $pdo->exec('ALTER TABLE `users` ADD COLUMN `avatar_url` MEDIUMTEXT NULL AFTER `address`');
        $executed++;
    }

    $counts = [
        'users' => (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
        'vehicle_types' => (int) $pdo->query('SELECT COUNT(*) FROM vehicle_types')->fetchColumn(),
        'parking_slots' => (int) $pdo->query('SELECT COUNT(*) FROM parking_slots')->fetchColumn(),
        'vehicles' => (int) $pdo->query('SELECT COUNT(*) FROM vehicles')->fetchColumn(),
        'parking_sessions' => (int) $pdo->query('SELECT COUNT(*) FROM parking_sessions')->fetchColumn(),
        'plate_watchlist' => (int) $pdo->query('SELECT COUNT(*) FROM plate_watchlist')->fetchColumn(),
        'audit_logs' => (int) $pdo->query('SELECT COUNT(*) FROM audit_logs')->fetchColumn(),
    ];

    echo "Seeded remote database '{$dbName}' cleanly ({$executed} statements executed).\n";
    echo json_encode($counts, JSON_PRETTY_PRINT) . "\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Remote DB seed failed: ' . $e->getMessage() . "\n");
    exit(1);
}
