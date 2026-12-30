<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/validators.php';

bootstrapApi(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = requireAuth();
$isStaff = in_array($user['role'], ['admin', 'attendant'], true);

function formatVehicleRow(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'userId' => $row['user_id'] !== null ? (int) $row['user_id'] : null,
        'plateNumber' => (string) $row['plate_number'],
        'vehicleTypeId' => (string) $row['vehicle_type_id'],
        'vehicleTypeName' => (string) ($row['vehicle_type_name'] ?? $row['vehicle_type_id']),
        'brand' => (string) ($row['brand'] ?? ''),
        'model' => (string) ($row['model'] ?? ''),
        'color' => (string) ($row['color'] ?? ''),
        'passCategory' => (string) $row['pass_category'],
        'stickerNumber' => $row['sticker_number'] !== null ? (string) $row['sticker_number'] : null,
        'vipCode' => $row['vip_code'] !== null ? (string) $row['vip_code'] : null,
        'ownerName' => (string) ($row['owner_name'] ?? ''),
        'ownerAvatarUrl' => isset($row['owner_avatar_url']) && $row['owner_avatar_url'] !== '' ? (string) $row['owner_avatar_url'] : null,
        'createdAt' => (string) ($row['created_at'] ?? ''),
    ];
}

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $sql = 'SELECT v.*, vt.name AS vehicle_type_name, u.avatar_url AS owner_avatar_url
                FROM vehicles v
                JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
                LEFT JOIN users u ON u.id = v.user_id';
        $params = [];
        $userIdFilter = (int) ($_GET['userId'] ?? 0);
        if (!$isStaff) {
            $sql .= ' WHERE v.user_id = ?';
            $params[] = (int) $user['id'];
        } elseif ($userIdFilter > 0) {
            $sql .= ' WHERE v.user_id = ?';
            $params[] = $userIdFilter;
        }
        $sql .= ' ORDER BY v.created_at DESC, v.id DESC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        jsonResponse(['vehicles' => array_map('formatVehicleRow', $stmt->fetchAll())]);
    }

    if ($method === 'POST' || $method === 'PUT') {
        $data = readJsonBody();
        $plate = normalizePlateNumber((string) ($data['plateNumber'] ?? ''));
        if (!isValidPlateNumber($plate)) {
            jsonError('Plate number must be 3-20 alphanumeric/hyphen characters.', 400, 'VALIDATION_ERROR', ['field' => 'plateNumber']);
        }

        $vehicleTypeId = requiredString($data, 'vehicleTypeId', 'Vehicle type', 2, 32);
        $typeStmt = $pdo->prepare('SELECT id FROM vehicle_types WHERE id = ? LIMIT 1');
        $typeStmt->execute([$vehicleTypeId]);
        if (!$typeStmt->fetch()) {
            jsonError('Invalid vehicle type selected.', 400, 'INVALID_VEHICLE_TYPE', ['field' => 'vehicleTypeId']);
        }

        $brand = optionalString($data, 'brand', 60);
        $model = requiredString($data, 'model', 'Vehicle model', 1, 80);
        $color = optionalString($data, 'color', 40);
        $passCategory = (string) ($data['passCategory'] ?? 'guest');
        if (!isValidPassCategory($passCategory)) {
            jsonError('Invalid pass category.', 400, 'VALIDATION_ERROR', ['field' => 'passCategory']);
        }
        if (!$isStaff && $method === 'POST' && $passCategory !== 'guest') {
            jsonError('BCP Sticker and VIP pass discounts must be verified and activated by Campus Security staff.', 403, 'FORBIDDEN');
        }

        $stickerNumber = optionalString($data, 'stickerNumber', 40);
        $vipCode = optionalString($data, 'vipCode', 40);
        if ($passCategory === 'sticker' && $stickerNumber === '') {
            jsonError('Sticker number is required for BCP Sticker vehicles.', 400, 'VALIDATION_ERROR', ['field' => 'stickerNumber']);
        }
        $ownerName = optionalString($data, 'ownerName', 120);
        if ($ownerName === '') {
            $ownerName = (string) $user['fullName'];
        }

        if ($method === 'POST') {
            $ownerUserId = $isStaff && array_key_exists('userId', $data) && $data['userId'] !== null
                ? (int) $data['userId']
                : (int) $user['id'];

            $dupStmt = $pdo->prepare('SELECT id FROM vehicles WHERE UPPER(plate_number) = UPPER(?) LIMIT 1');
            $dupStmt->execute([$plate]);
            if ($dupStmt->fetch()) {
                jsonError('A vehicle with this plate number is already registered.', 409, 'DUPLICATE_PLATE');
            }

            $insert = $pdo->prepare(
                'INSERT INTO vehicles (user_id, plate_number, vehicle_type_id, brand, model, color, pass_category, sticker_number, vip_code, owner_name)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $insert->execute([
                $ownerUserId, $plate, $vehicleTypeId, $brand, $model, $color, $passCategory,
                $stickerNumber !== '' ? $stickerNumber : null,
                $vipCode !== '' ? $vipCode : null,
                $ownerName,
            ]);
            $id = (int) $pdo->lastInsertId();
            $pdo->prepare(
                'UPDATE parking_sessions SET vehicle_id = ? WHERE UPPER(plate_number) = UPPER(?) AND vehicle_id IS NULL'
            )->execute([$id, $plate]);
            $status = 201;
            $msg = 'Vehicle registered successfully.';
        } else {
            $id = (int) ($data['id'] ?? 0);
            if ($id <= 0) {
                jsonError('Valid vehicle id is required.', 400, 'VALIDATION_ERROR');
            }
            $check = $pdo->prepare('SELECT id, user_id, pass_category, sticker_number, vip_code FROM vehicles WHERE id = ? LIMIT 1');
            $check->execute([$id]);
            $existing = $check->fetch();
            if (!$existing) {
                jsonError('Vehicle not found.', 404, 'NOT_FOUND');
            }
            if (!$isStaff && (int) $existing['user_id'] !== (int) $user['id']) {
                jsonError('You can only edit your own registered vehicles.', 403, 'FORBIDDEN');
            }
            if (!$isStaff) {
                if ($passCategory !== (string) $existing['pass_category'] && $passCategory !== 'guest') {
                    jsonError('BCP Sticker and VIP pass discounts must be verified by Campus Security staff.', 403, 'FORBIDDEN');
                }
                // Preserve staff-verified sticker/VIP values when driver edits vehicle model/color
                $passCategory = (string) $existing['pass_category'];
                $stickerNumber = (string) ($existing['sticker_number'] ?? '');
                $vipCode = (string) ($existing['vip_code'] ?? '');
            }
            $dupStmt = $pdo->prepare('SELECT id FROM vehicles WHERE UPPER(plate_number) = UPPER(?) AND id <> ? LIMIT 1');
            $dupStmt->execute([$plate, $id]);
            if ($dupStmt->fetch()) {
                jsonError('Another vehicle already uses this plate number.', 409, 'DUPLICATE_PLATE');
            }

            $upd = $pdo->prepare(
                'UPDATE vehicles
                 SET plate_number = ?, vehicle_type_id = ?, brand = ?, model = ?, color = ?,
                     pass_category = ?, sticker_number = ?, vip_code = ?, owner_name = ?
                 WHERE id = ?'
            );
            $upd->execute([
                $plate, $vehicleTypeId, $brand, $model, $color, $passCategory,
                $stickerNumber !== '' ? $stickerNumber : null,
                $vipCode !== '' ? $vipCode : null,
                $ownerName, $id,
            ]);
            $status = 200;
            $msg = 'Vehicle updated successfully.';
        }

        $fetch = $pdo->prepare(
            'SELECT v.*, vt.name AS vehicle_type_name, u.avatar_url AS owner_avatar_url
             FROM vehicles v
             JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
             LEFT JOIN users u ON u.id = v.user_id
             WHERE v.id = ? LIMIT 1'
        );
        $fetch->execute([$id]);
        jsonResponse(['message' => $msg, 'vehicle' => formatVehicleRow($fetch->fetch())], $status);
    }

    if ($method === 'DELETE') {
        $id = (int) ($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonError('Valid vehicle id is required.', 400, 'VALIDATION_ERROR');
        }
        $check = $pdo->prepare('SELECT id, user_id, plate_number FROM vehicles WHERE id = ? LIMIT 1');
        $check->execute([$id]);
        $existing = $check->fetch();
        if (!$existing) {
            jsonError('Vehicle not found.', 404, 'NOT_FOUND');
        }
        $isAdmin = $user['role'] === 'admin';
        if (!$isAdmin && (int) $existing['user_id'] !== (int) $user['id']) {
            jsonError('Only campus administrators or the vehicle owner may delete a registered vehicle.', 403, 'FORBIDDEN');
        }
        $parkedCheck = $pdo->prepare(
            'SELECT COUNT(*) FROM parking_sessions WHERE (vehicle_id = ? OR UPPER(plate_number) = UPPER(?)) AND status = \'parked\''
        );
        $parkedCheck->execute([$id, (string) $existing['plate_number']]);
        if ((int) $parkedCheck->fetchColumn() > 0) {
            jsonError('Cannot remove a vehicle while it is currently parked on campus.', 409, 'ACTIVE_SESSION_BLOCK');
        }
        try {
            $resCheck = $pdo->prepare(
                'SELECT COUNT(*) FROM bay_reservations WHERE (vehicle_id = ? OR UPPER(plate_number) = UPPER(?)) AND status = \'active\''
            );
            $resCheck->execute([$id, (string) $existing['plate_number']]);
            if ((int) $resCheck->fetchColumn() > 0) {
                jsonError('Cancel the active bay reservation for this vehicle before removing it.', 409, 'ACTIVE_RESERVATION_BLOCK');
            }
        } catch (Throwable $e) {
            // Ignore if table not present
        }
        $pdo->prepare('DELETE FROM vehicles WHERE id = ?')->execute([$id]);
        jsonResponse(['message' => 'Vehicle removed successfully.']);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        jsonError('Conflict with existing vehicle record.', 409, 'CONFLICT');
    }
    jsonError('Vehicle request failed.', 500, 'INTERNAL_ERROR');
}
