<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/validators.php';

bootstrapApi(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

function formatVehicleType(array $row): array
{
    return [
        'id' => (string) $row['id'],
        'name' => (string) $row['name'],
        'description' => (string) ($row['description'] ?? ''),
        'maxHeight' => (float) $row['max_height'],
        'maxLength' => (float) $row['max_length'],
        'graceMinutes' => (int) ($row['grace_minutes'] ?? 15),
        'overstayThresholdMinutes' => (int) ($row['overstay_threshold_minutes'] ?? 240),
        'baseRate' => (float) $row['base_rate'],
        'hourlyRate' => (float) $row['hourly_rate'],
        'maxDaily' => (float) $row['max_daily'],
        'stickerDiscountPct' => (int) $row['sticker_discount_pct'],
    ];
}

function formatParkingType(array $row): array
{
    $availableRaw = trim((string) ($row['available_for'] ?? ''));
    $available = $availableRaw !== '' ? array_values(array_filter(array_map('trim', explode(',', $availableRaw)))) : [];
    return [
        'id' => (string) $row['id'],
        'name' => (string) $row['name'],
        'multiplier' => (float) $row['multiplier'],
        'description' => (string) ($row['description'] ?? ''),
        'availableFor' => $available,
    ];
}

try {
    $pdo = getDbConnection();

    // GET is public-safe read-only catalog so Landing Page & authenticated portals share live BCP rates
    if ($method === 'GET') {
        $vt = $pdo->query('SELECT * FROM vehicle_types ORDER BY base_rate ASC, id ASC')->fetchAll();
        $pt = $pdo->query('SELECT * FROM parking_types ORDER BY id ASC')->fetchAll();
        jsonResponse([
            'vehicleTypes' => array_map('formatVehicleType', $vt),
            'parkingTypes' => array_map('formatParkingType', $pt),
        ]);
    }

    requireRole(['admin']);

    if ($method === 'POST' || $method === 'PUT') {
        $data = readJsonBody();
        $entity = (string) ($data['entity'] ?? '');
        $id = strtolower(preg_replace('/[^a-z0-9_]/', '_', requiredString($data, 'id', 'ID', 2, 32)) ?? '');

        if ($entity === 'vehicleType') {
            $name = requiredString($data, 'name', 'Vehicle type name', 2, 80);
            $description = optionalString($data, 'description', 255);
            $maxHeight = positiveFloat($data['maxHeight'] ?? 2.0, 'maxHeight');
            $maxLength = positiveFloat($data['maxLength'] ?? 4.8, 'maxLength');
            $graceMinutes = max(0, min(180, (int) ($data['graceMinutes'] ?? 15)));
            $overstay = max(30, min(1440, (int) ($data['overstayThresholdMinutes'] ?? 240)));
            $baseRate = positiveFloat($data['baseRate'] ?? 20, 'baseRate', true);
            $hourlyRate = positiveFloat($data['hourlyRate'] ?? 10, 'hourlyRate', true);
            $maxDaily = positiveFloat($data['maxDaily'] ?? 120, 'maxDaily', true);
            $discount = max(0, min(100, (int) ($data['stickerDiscountPct'] ?? 50)));

            if ($method === 'POST') {
                $stmt = $pdo->prepare(
                    'INSERT INTO vehicle_types (id, name, description, max_height, max_length, grace_minutes, overstay_threshold_minutes, base_rate, hourly_rate, max_daily, sticker_discount_pct)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
                );
                $stmt->execute([$id, $name, $description, $maxHeight, $maxLength, $graceMinutes, $overstay, $baseRate, $hourlyRate, $maxDaily, $discount]);
                jsonResponse(['message' => 'Vehicle type created.'], 201);
            }

            $stmt = $pdo->prepare(
                'UPDATE vehicle_types
                 SET name = ?, description = ?, max_height = ?, max_length = ?, grace_minutes = ?,
                     overstay_threshold_minutes = ?, base_rate = ?, hourly_rate = ?, max_daily = ?, sticker_discount_pct = ?
                 WHERE id = ?'
            );
            $stmt->execute([$name, $description, $maxHeight, $maxLength, $graceMinutes, $overstay, $baseRate, $hourlyRate, $maxDaily, $discount, $id]);
            jsonResponse(['message' => 'Vehicle type updated.']);
        }

        if ($entity === 'parkingType') {
            $name = requiredString($data, 'name', 'Parking type name', 2, 80);
            $multiplier = positiveFloat($data['multiplier'] ?? 1.0, 'multiplier');
            $description = optionalString($data, 'description', 255);
            $availableFor = is_array($data['availableFor'] ?? null)
                ? implode(',', array_map('strval', $data['availableFor']))
                : trim((string) ($data['availableFor'] ?? 'bicycle_ebike,motorcycle,car_suv'));

            if ($method === 'POST') {
                $pdo->prepare('INSERT INTO parking_types (id, name, multiplier, description, available_for) VALUES (?, ?, ?, ?, ?)')
                    ->execute([$id, $name, $multiplier, $description, $availableFor]);
                jsonResponse(['message' => 'Parking type created.'], 201);
            }

            $pdo->prepare('UPDATE parking_types SET name = ?, multiplier = ?, description = ?, available_for = ? WHERE id = ?')
                ->execute([$name, $multiplier, $description, $availableFor, $id]);
            jsonResponse(['message' => 'Parking type updated.']);
        }

        jsonError('Entity must be vehicleType or parkingType.', 400, 'VALIDATION_ERROR');
    }

    if ($method === 'DELETE') {
        $entity = (string) ($_GET['entity'] ?? '');
        $id = trim((string) ($_GET['id'] ?? ''));
        if ($id === '' || !in_array($entity, ['vehicleType', 'parkingType'], true)) {
            jsonError('Valid entity and id query parameters are required.', 400, 'VALIDATION_ERROR');
        }
        $table = $entity === 'vehicleType' ? 'vehicle_types' : 'parking_types';
        $stmt = $pdo->prepare("DELETE FROM {$table} WHERE id = ?");
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            jsonError('Record not found.', 404, 'NOT_FOUND');
        }
        jsonResponse(['message' => 'Type deleted successfully.']);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        jsonError('Cannot create duplicate or delete a type currently in use.', 409, 'CONFLICT');
    }
    jsonError('Types request failed.', 500, 'INTERNAL_ERROR');
}
