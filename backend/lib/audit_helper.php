<?php
declare(strict_types=1);

/**
 * Shared helpers for immutable Security & Operations Audit Logs and Plate Watchlist checks.
 */

function recordAuditLog(PDO $pdo, array $actor, string $action, string $target, string $details = ''): void
{
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO audit_logs (actor_user_id, actor_name, action, target, details, created_at)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            isset($actor['id']) ? (int) $actor['id'] : null,
            mb_substr((string) ($actor['fullName'] ?? 'System'), 0, 120),
            mb_substr($action, 0, 64),
            mb_substr($target, 0, 120),
            mb_substr($details, 0, 255),
            nowTimestamp(),
        ]);
    } catch (Throwable $e) {
        // Never block primary transaction if audit table is unavailable on older installs
    }
}

function findActiveWatchlistEntry(PDO $pdo, string $plateNumber): ?array
{
    try {
        $stmt = $pdo->prepare(
            'SELECT id, plate_number, severity, reason, created_at
             FROM plate_watchlist
             WHERE UPPER(plate_number) = UPPER(?) AND active = 1
             LIMIT 1'
        );
        $stmt->execute([$plateNumber]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        return [
            'id' => (int) $row['id'],
            'plateNumber' => (string) $row['plate_number'],
            'severity' => (string) $row['severity'],
            'reason' => (string) $row['reason'],
            'createdAt' => (string) ($row['created_at'] ?? ''),
        ];
    } catch (Throwable $e) {
        return null;
    }
}
