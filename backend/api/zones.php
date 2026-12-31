<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/settings_helper.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

function normalizeZoneId(string $raw): string
{
    $clean = strtolower(trim($raw));
    $clean = preg_replace('/[^a-z0-9_]+/', '_', $clean) ?? '';
    return trim($clean, '_');
}

function parseAllowedVehicleTypes(PDO $pdo, mixed $input): string
{
    $validIds = array_column(
        $pdo->query('SELECT id FROM vehicle_types')->fetchAll(),
        'id'
    );
    $rawList = is_array($input)
        ? array_map('strval', $input)
        : array_map('trim', explode(',', (string) $input));
    $filtered = array_values(array_unique(array_filter(
        $rawList,
        static fn (string $v): bool => $v !== '' && in_array($v, $validIds, true)
    )));
    if ($filtered === []) {
        jsonError('Select at least one valid allowed vehicle class for this zone.', 400, 'VALIDATION_ERROR', ['field' => 'allowedVehicleTypes']);
    }
    return implode(',', $filtered);
}

try {
    $pdo = getDbConnection();

    // Public-safe GET so Landing, Kiosk, Gate Desk, and Live Bays share live dynamic zones
    if ($method === 'GET') {
        $zones = getDynamicZones($pdo);
        $countRows = $pdo->query(
            'SELECT zone,
                    COUNT(*) AS total_bays,
                    SUM(CASE WHEN status = \'available\' THEN 1 ELSE 0 END) AS available_bays,
                    SUM(CASE WHEN status = \'occupied\' THEN 1 ELSE 0 END) AS occupied_bays
             FROM parking_slots
             GROUP BY zone'
        )->fetchAll();
        $counts = [];
        foreach ($countRows as $cr) {
            $counts[(string) $cr['zone']] = [
                'totalBays' => (int) $cr['total_bays'],
                'availableBays' => (int) $cr['available_bays'],
                'occupiedBays' => (int) $cr['occupied_bays'],
            ];
        }

        $enriched = array_map(static function (array $z) use ($counts): array {
            $c = $counts[$z['id']] ?? ['totalBays' => 0, 'availableBays' => 0, 'occupiedBays' => 0];
            return array_merge($z, $c);
        }, $zones);

        jsonResponse(['zones' => $enriched]);
    }

    $actor = requireRole(['admin']);

    if ($method === 'POST' || $method === 'PUT') {
        $data = readJsonBody();
        $id = normalizeZoneId(requiredString($data, 'id', 'Zone ID', 2, 32));
        if (strlen($id) < 2 || strlen($id) > 32) {
            jsonError('Zone ID must be 2–32 lowercase letters, numbers, or underscores.', 400, 'VALIDATION_ERROR', ['field' => 'id']);
        }
        $name = requiredString($data, 'name', 'Zone name', 2, 80);
        $description = optionalString($data, 'description', 255);
        $colorHex = trim((string) ($data['colorHex'] ?? '#0B2A5B'));
        if (!preg_match('/^#[0-9A-Fa-f]{6}$/', $colorHex)) {
            $colorHex = '#0B2A5B';
        }
        $allowedCsv = parseAllowedVehicleTypes($pdo, $data['allowedVehicleTypes'] ?? []);
        $vipOnly = !empty($data['vipOnly']) ? 1 : 0;
        $sortOrder = max(1, min(999, (int) ($data['sortOrder'] ?? 50)));

        if ($method === 'POST') {
            $dup = $pdo->prepare('SELECT id FROM parking_zones WHERE id = ? LIMIT 1');
            $dup->execute([$id]);
            if ($dup->fetch()) {
                jsonError("Zone ID '{$id}' already exists.", 409, 'DUPLICATE_ZONE');
            }
            $pdo->prepare(
                'INSERT INTO parking_zones (id, name, description, color_hex, allowed_vehicle_types, vip_only, sort_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            )->execute([$id, $name, $description, $colorHex, $allowedCsv, $vipOnly, $sortOrder]);
            recordAuditLog($pdo, $actor, 'ZONE_CREATED', $id, "{$name} ({$allowedCsv})");
            jsonResponse(['message' => "Campus zone '{$name}' created.", 'id' => $id], 201);
        }

        $exists = $pdo->prepare('SELECT id FROM parking_zones WHERE id = ? LIMIT 1');
        $exists->execute([$id]);
        if (!$exists->fetch()) {
            jsonError('Parking zone not found.', 404, 'NOT_FOUND');
        }
        $pdo->prepare(
            'UPDATE parking_zones
             SET name = ?, description = ?, color_hex = ?, allowed_vehicle_types = ?, vip_only = ?, sort_order = ?
             WHERE id = ?'
        )->execute([$name, $description, $colorHex, $allowedCsv, $vipOnly, $sortOrder, $id]);
        recordAuditLog($pdo, $actor, 'ZONE_UPDATED', $id, "{$name} ({$allowedCsv})");
        jsonResponse(['message' => "Campus zone '{$name}' updated."]);
    }

    if ($method === 'DELETE') {
        $id = normalizeZoneId((string) ($_GET['id'] ?? ''));
        if ($id === '') {
            jsonError('Valid zone id query parameter is required.', 400, 'VALIDATION_ERROR');
        }
        $inUse = $pdo->prepare('SELECT COUNT(*) AS cnt FROM parking_slots WHERE zone = ?');
        $inUse->execute([$id]);
        if ((int) ($inUse->fetch()['cnt'] ?? 0) > 0) {
            jsonError('Cannot delete a zone that still contains parking bays. Reassign or remove its bays first.', 409, 'ZONE_IN_USE');
        }
        $del = $pdo->prepare('DELETE FROM parking_zones WHERE id = ?');
        $del->execute([$id]);
        if ($del->rowCount() === 0) {
            jsonError('Parking zone not found.', 404, 'NOT_FOUND');
        }
        recordAuditLog($pdo, $actor, 'ZONE_DELETED', $id, 'Removed empty parking zone');
        jsonResponse(['message' => 'Parking zone deleted successfully.']);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        jsonError('Cannot create duplicate or delete a zone currently in use.', 409, 'CONFLICT');
    }
    jsonError('Zones request failed.', 500, 'INTERNAL_ERROR');
}
