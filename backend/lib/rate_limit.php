<?php
declare(strict_types=1);

/**
 * Lightweight zero-dependency DB-backed auth rate limiter (MySQL/MariaDB/TiDB & SQLite).
 */
function buildRateLimitKey(string $scope, string $identifier): string
{
    $forwarded = (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? '');
    $ip = trim(explode(',', $forwarded)[0] ?: (string) ($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'));
    return hash('sha256', strtolower($scope . '|' . $ip . '|' . trim($identifier)));
}

function enforceRateLimit(PDO $pdo, string $scope, string $identifier, int $maxAttempts = 5, int $windowSec = 600): void
{
    if (getenv('PARKWISE_DISABLE_RATE_LIMIT') === 'true') {
        return;
    }
    try {
        $key = buildRateLimitKey($scope, $identifier);
        $stmt = $pdo->prepare('SELECT attempts, window_started_at FROM auth_rate_limits WHERE rate_key = ? LIMIT 1');
        $stmt->execute([$key]);
        $row = $stmt->fetch();
        if (!$row) {
            return;
        }
        $now = time();
        $started = (int) $row['window_started_at'];
        $attempts = (int) $row['attempts'];
        if (($now - $started) >= $windowSec) {
            $pdo->prepare('DELETE FROM auth_rate_limits WHERE rate_key = ?')->execute([$key]);
            return;
        }
        if ($attempts >= $maxAttempts) {
            $retryAfter = max(1, $windowSec - ($now - $started));
            header('Retry-After: ' . $retryAfter);
            jsonError(
                "Too many attempts. Please wait {$retryAfter} seconds before trying again.",
                429,
                'RATE_LIMITED',
                ['retryAfterSeconds' => $retryAfter]
            );
        }
    } catch (Throwable $e) {
        // Never block legitimate users if auth_rate_limits table has not been migrated yet
    }
}

function recordRateLimitFailure(PDO $pdo, string $scope, string $identifier, int $windowSec = 600): void
{
    if (getenv('PARKWISE_DISABLE_RATE_LIMIT') === 'true') {
        return;
    }
    try {
        $key = buildRateLimitKey($scope, $identifier);
        $now = time();
        $stmt = $pdo->prepare('SELECT attempts, window_started_at FROM auth_rate_limits WHERE rate_key = ? LIMIT 1');
        $stmt->execute([$key]);
        $row = $stmt->fetch();
        if (!$row || ($now - (int) $row['window_started_at']) >= $windowSec) {
            $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
            $sql = $driver === 'sqlite'
                ? 'INSERT INTO auth_rate_limits (rate_key, attempts, window_started_at) VALUES (?, 1, ?)
                   ON CONFLICT(rate_key) DO UPDATE SET attempts = 1, window_started_at = excluded.window_started_at'
                : 'INSERT INTO auth_rate_limits (rate_key, attempts, window_started_at) VALUES (?, 1, ?)
                   ON DUPLICATE KEY UPDATE attempts = 1, window_started_at = VALUES(window_started_at)';
            $pdo->prepare($sql)->execute([$key, $now]);
            return;
        }
        $pdo->prepare('UPDATE auth_rate_limits SET attempts = attempts + 1 WHERE rate_key = ?')->execute([$key]);
    } catch (Throwable $e) {
        // Ignore gracefully if table missing
    }
}

function clearRateLimit(PDO $pdo, string $scope, string $identifier): void
{
    try {
        $key = buildRateLimitKey($scope, $identifier);
        $pdo->prepare('DELETE FROM auth_rate_limits WHERE rate_key = ?')->execute([$key]);
    } catch (Throwable $e) {
        // Ignore gracefully
    }
}
