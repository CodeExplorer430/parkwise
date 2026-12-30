<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = requireRole(['admin', 'attendant']);

function formatWatchlistRow(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'plateNumber' => (string) $row['plate_number'],
        'severity' => (string) $row['severity'],
        'reason' => (string) $row['reason'],
        'active' => (bool) ((int) ($row['active'] ?? 1)),
        'createdBy' => $row['created_by'] !== null ? (int) $row['created_by'] : null,
        'createdByName' => (string) ($row['created_by_name'] ?? 'Campus Security'),
        'createdAt' => (string) ($row['created_at'] ?? ''),
    ];
}

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $plate = trim((string) ($_GET['plate'] ?? ''));
        if ($plate !== '') {
            $entry = findActiveWatchlistEntry($pdo, normalizePlateNumber($plate));
            jsonResponse(['match' => $entry]);
        }
        $rows = $pdo->query(
            'SELECT w.*, u.full_name AS created_by_name
             FROM plate_watchlist w
             LEFT JOIN users u ON u.id = w.created_by
             ORDER BY w.active DESC, w.id DESC'
        )->fetchAll();
        jsonResponse(['entries' => array_map('formatWatchlistRow', $rows)]);
    }

    requireRole(['admin']);

    if ($method === 'POST') {
        $data = readJsonBody();
        $plate = normalizePlateNumber((string) ($data['plateNumber'] ?? ''));
        if (!isValidPlateNumber($plate)) {
            jsonError('Valid plate number (3-20 alphanumeric/hyphen) is required.', 400, 'VALIDATION_ERROR');
        }
        $severity = (string) ($data['severity'] ?? 'warning');
        if (!in_array($severity, VALID_WATCHLIST_SEVERITIES, true)) {
            jsonError('Severity must be notice, warning, or blocked.', 400, 'VALIDATION_ERROR');
        }
        $reason = requiredString($data, 'reason', 'Reason', 3, 255);

        $dup = $pdo->prepare('SELECT id FROM plate_watchlist WHERE UPPER(plate_number) = UPPER(?) LIMIT 1');
        $dup->execute([$plate]);
        if ($dup->fetch()) {
            jsonError('This plate number is already on the watchlist.', 409, 'DUPLICATE_WATCHLIST');
        }

        $now = nowTimestamp();
        $pdo->prepare(
            'INSERT INTO plate_watchlist (plate_number, severity, reason, active, created_by, created_at, updated_at)
             VALUES (?, ?, ?, 1, ?, ?, ?)'
        )->execute([$plate, $severity, $reason, (int) $user['id'], $now, $now]);
        $id = (int) $pdo->lastInsertId();

        recordAuditLog($pdo, $user, 'WATCHLIST_ADDED', $plate, "Severity: {$severity} — {$reason}");
        jsonResponse(['message' => 'Plate added to security watchlist.', 'id' => $id], 201);
    }

    if ($method === 'PUT') {
        $data = readJsonBody();
        $id = (int) ($data['id'] ?? 0);
        if ($id <= 0) {
            jsonError('Valid watchlist entry id is required.', 400, 'VALIDATION_ERROR');
        }
        $existing = $pdo->prepare('SELECT * FROM plate_watchlist WHERE id = ? LIMIT 1');
        $existing->execute([$id]);
        $row = $existing->fetch();
        if (!$row) {
            jsonError('Watchlist entry not found.', 404, 'NOT_FOUND');
        }

        $severity = isset($data['severity']) ? (string) $data['severity'] : (string) $row['severity'];
        if (!in_array($severity, VALID_WATCHLIST_SEVERITIES, true)) {
            jsonError('Severity must be notice, warning, or blocked.', 400, 'VALIDATION_ERROR');
        }
        $reason = isset($data['reason']) ? requiredString($data, 'reason', 'Reason', 3, 255) : (string) $row['reason'];
        $active = array_key_exists('active', $data) ? ((bool) $data['active'] ? 1 : 0) : (int) $row['active'];

        $pdo->prepare('UPDATE plate_watchlist SET severity = ?, reason = ?, active = ?, updated_at = ? WHERE id = ?')
            ->execute([$severity, $reason, $active, nowTimestamp(), $id]);

        recordAuditLog($pdo, $user, $active ? 'WATCHLIST_UPDATED' : 'WATCHLIST_CLEARED', (string) $row['plate_number'], "Severity: {$severity} — {$reason}");
        jsonResponse(['message' => $active ? 'Watchlist entry updated.' : 'Watchlist entry cleared.']);
    }

    if ($method === 'DELETE') {
        $id = (int) ($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonError('Valid watchlist entry id is required.', 400, 'VALIDATION_ERROR');
        }
        $existing = $pdo->prepare('SELECT plate_number FROM plate_watchlist WHERE id = ? LIMIT 1');
        $existing->execute([$id]);
        $row = $existing->fetch();
        if (!$row) {
            jsonError('Watchlist entry not found.', 404, 'NOT_FOUND');
        }
        $pdo->prepare('DELETE FROM plate_watchlist WHERE id = ?')->execute([$id]);
        recordAuditLog($pdo, $user, 'WATCHLIST_DELETED', (string) $row['plate_number'], 'Removed from campus watchlist.');
        jsonResponse(['message' => 'Watchlist entry removed.']);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    jsonError('Watchlist request failed.', 500, 'INTERNAL_ERROR');
}
