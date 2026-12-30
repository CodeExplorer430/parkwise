<?php
declare(strict_types=1);

/**
 * Shared bay pre-reservation helpers (lazy auto-expiration without background cron).
 */
function generateReservationCode(): string
{
    return 'RES-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(2)));
}

function expireStaleReservations(PDO $pdo): void
{
    try {
        $now = nowTimestamp();
        $stale = $pdo->prepare(
            'SELECT id, slot_id FROM bay_reservations WHERE status = \'active\' AND expires_at < ?'
        );
        $stale->execute([$now]);
        $rows = $stale->fetchAll();
        if ($rows === []) {
            return;
        }

        $markExpired = $pdo->prepare('UPDATE bay_reservations SET status = \'expired\' WHERE id = ?');
        $releaseSlot = $pdo->prepare(
            'UPDATE parking_slots SET status = \'available\', updated_at = ?
             WHERE id = ? AND status = \'reserved\' AND current_session_id IS NULL'
        );

        foreach ($rows as $row) {
            $markExpired->execute([(int) $row['id']]);
            $releaseSlot->execute([$now, (int) $row['slot_id']]);
        }
    } catch (Throwable $e) {
        // Gracefully ignore if table not yet migrated on an older local DB
    }
}
