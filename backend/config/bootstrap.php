<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/../lib/db_session_handler.php';

// Enforce Philippine Standard Time (Asia/Manila) across all PHP timestamps, tickets, and daily rollovers
date_default_timezone_set(getenv('APP_TIMEZONE') ?: 'Asia/Manila');

/**
 * Validates whether an HTTP Origin belongs to a permitted local development runtime
 * (localhost, 127.0.0.1, *.test for Herd/Laragon, *.ddev.site for DDEV, *.local for LAMP/WAMP,
 * or explicit PARKWISE_CORS_ORIGIN).
 */
function isAllowedCorsOrigin(string $origin): bool
{
    if ($origin === '') {
        return false;
    }

    $configured = trim((string) (getenv('PARKWISE_CORS_ORIGIN') ?: ''));
    if ($configured !== '') {
        foreach (explode(',', $configured) as $allowed) {
            if (trim($allowed) === $origin) {
                return true;
            }
        }
    }

    $parts = parse_url($origin);
    if (!is_array($parts)) {
        return false;
    }

    $scheme = strtolower((string) ($parts['scheme'] ?? ''));
    $host = strtolower((string) ($parts['host'] ?? ''));
    if (!in_array($scheme, ['http', 'https'], true) || $host === '') {
        return false;
    }

    if ($host === 'localhost' || $host === '127.0.0.1') {
        return true;
    }

    return str_ends_with($host, '.test')
        || str_ends_with($host, '.ddev.site')
        || str_ends_with($host, '.local');
}

/**
 * Initializes JSON API response headers, strict local CORS, and secure PHP session.
 */
function bootstrapApi(array $allowedMethods = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']): void
{
    error_reporting(E_ALL);
    ini_set('display_errors', '0');

    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Cache-Control: no-store, private');

    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if (isAllowedCorsOrigin($origin)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }

    header('Access-Control-Allow-Methods: ' . implode(', ', $allowedMethods));
    header('Access-Control-Allow-Headers: Content-Type, Accept');

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }

    if (session_status() === PHP_SESSION_NONE) {
        $forceSecure = strtolower((string) (getenv('PARKWISE_COOKIE_SECURE') ?: '')) === 'true';
        $isHttps = $forceSecure
            || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

        // Use DB-backed sessions on cloud PaaS (Render/TiDB) so logins survive ephemeral container restarts
        $dbSessionsEnv = strtolower((string) (getenv('DB_SESSIONS') ?: ''));
        $useDbSessions = $dbSessionsEnv === 'true'
            || ($dbSessionsEnv !== 'false' && $forceSecure);
        if ($useDbSessions) {
            try {
                $sessionPdo = getDbConnection();
                session_set_save_handler(new DbSessionHandler($sessionPdo, 86400), true);
            } catch (Throwable $e) {
                // Fall back to default PHP file sessions if DB unreachable (e.g. health check)
            }
        }

        session_set_cookie_params([
            'lifetime' => $useDbSessions ? 86400 : 0,
            'path' => '/',
            'secure' => $isHttps,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_name('PARKWISE_SESSID');
        session_start();
    }
}

function jsonResponse(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonError(string $message, int $status = 400, string $code = 'BAD_REQUEST', array $details = []): never
{
    $payload = [
        'error' => $message,
        'code' => $code,
    ];
    if ($details !== []) {
        $payload['details'] = $details;
    }
    jsonResponse($payload, $status);
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonError('Request body must be valid JSON.', 400, 'INVALID_JSON');
    }
    return $decoded;
}

function getCurrentUser(): ?array
{
    $user = $_SESSION['user'] ?? null;
    return is_array($user) ? $user : null;
}

function requireAuth(): array
{
    $user = getCurrentUser();
    if ($user === null) {
        jsonError('Authentication required. Please sign in first.', 401, 'UNAUTHORIZED');
    }
    return $user;
}

function requireRole(array $allowedRoles): array
{
    $user = requireAuth();
    $role = (string) ($user['role'] ?? '');
    if (!in_array($role, $allowedRoles, true)) {
        jsonError('You do not have permission to perform this action.', 403, 'FORBIDDEN');
    }
    return $user;
}

function formatUserPayload(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'fullName' => (string) $row['full_name'],
        'username' => (string) $row['username'],
        'email' => (string) $row['email'],
        'role' => (string) $row['role'],
        'phone' => (string) ($row['phone'] ?? ''),
        'departmentOrCourse' => (string) ($row['department_or_course'] ?? ''),
        'address' => (string) ($row['address'] ?? ''),
        'avatarUrl' => isset($row['avatar_url']) && $row['avatar_url'] !== '' ? (string) $row['avatar_url'] : null,
    ];
}

function nowTimestamp(): string
{
    return date('Y-m-d H:i:s');
}
