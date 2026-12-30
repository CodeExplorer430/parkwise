<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/fee_calculator.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/reservations_helper.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['GET', 'POST', 'PUT', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = requireAuth();
$isStaff = in_array($user['role'], ['admin', 'attendant'], true);

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        expireStaleReservations($pdo);

        $myVehicleIds = [];
        if (!$isStaff) {
            $mvStmt = $pdo->prepare('SELECT id FROM vehicles WHERE user_id = ?');
            $mvStmt->execute([(int) $user['id']]);
            $myVehicleIds = array_map('intval', array_column($mvStmt->fetchAll(), 'id'));
        }

        $activeResMap = [];
        try {
            $resRows = $pdo->query(
                'SELECT r.id, r.reservation_code, r.user_id, r.slot_id, r.plate_number, r.expires_at, u.full_name AS user_name
                 FROM bay_reservations r
                 JOIN users u ON u.id = r.user_id
                 WHERE r.status = \'active\''
            )->fetchAll();
            foreach ($resRows as $rr) {
                if (!$isStaff && (int) $rr['user_id'] !== (int) $user['id']) {
                    continue;
                }
                $expTs = strtotime((string) $rr['expires_at']);
                $activeResMap[(int) $rr['slot_id']] = [
                    'id' => (int) $rr['id'],
                    'reservationCode' => (string) $rr['reservation_code'],
                    'userId' => (int) $rr['user_id'],
                    'userName' => (string) $rr['user_name'],
                    'plateNumber' => (string) $rr['plate_number'],
                    'expiresAt' => (string) $rr['expires_at'],
                    'remainingMinutes' => $expTs !== false ? max(0, (int) ceil(($expTs - time()) / 60)) : 0,
                ];
            }
        } catch (Throwable $e) {
            // Gracefully handle DBs without bay_reservations yet
        }

        $zoneFilter = trim((string) ($_GET['zone'] ?? ''));
        $sql = 'SELECT s.id, s.slot_code, s.zone, s.parking_type_id, s.status, s.current_session_id,
                       pt.name AS parking_type_name, pt.multiplier,
                       ps.reference_number, ps.vehicle_id, ps.plate_number, ps.vehicle_type_id, ps.pass_category,
                       ps.sticker_number, ps.vip_name, ps.driver_name, ps.entry_time,
                       vt.name AS vehicle_type_name, vt.base_rate, vt.hourly_rate, vt.max_daily,
                       vt.sticker_discount_pct, vt.grace_minutes, vt.overstay_threshold_minutes
                FROM parking_slots s
                JOIN parking_types pt ON pt.id = s.parking_type_id
                LEFT JOIN parking_sessions ps ON ps.id = s.current_session_id AND ps.status = \'parked\'
                LEFT JOIN vehicle_types vt ON vt.id = ps.vehicle_type_id';
        $params = [];
        if ($zoneFilter !== '' && isValidZone($zoneFilter)) {
            $sql .= ' WHERE s.zone = ?';
            $params[] = $zoneFilter;
        }
        $sql .= ' ORDER BY s.id ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        $slots = [];
        foreach ($stmt->fetchAll() as $row) {
            $activeSession = null;
            $sessionVehId = $row['vehicle_id'] !== null ? (int) $row['vehicle_id'] : 0;
            $canViewSession = $isStaff || ($sessionVehId > 0 && in_array($sessionVehId, $myVehicleIds, true));
            if ($canViewSession && $row['current_session_id'] !== null && $row['reference_number'] !== null) {
                $durationMinutes = calculateDurationMinutes((string) $row['entry_time']);
                $graceMinutes = (int) ($row['grace_minutes'] ?? 0);
                $overstayThreshold = (int) ($row['overstay_threshold_minutes'] ?? 240);
                $estimatedFee = computeParkingFee(
                    $durationMinutes,
                    (string) $row['pass_category'],
                    (float) $row['base_rate'],
                    (float) $row['hourly_rate'],
                    (float) $row['max_daily'],
                    (int) $row['sticker_discount_pct'],
                    (float) $row['multiplier'],
                    $graceMinutes
                );
                $activeSession = [
                    'id' => (int) $row['current_session_id'],
                    'referenceNumber' => (string) $row['reference_number'],
                    'plateNumber' => (string) $row['plate_number'],
                    'vehicleTypeId' => (string) $row['vehicle_type_id'],
                    'vehicleTypeName' => (string) $row['vehicle_type_name'],
                    'passCategory' => (string) $row['pass_category'],
                    'stickerNumber' => $row['sticker_number'] !== null ? (string) $row['sticker_number'] : null,
                    'vipName' => $row['vip_name'] !== null ? (string) $row['vip_name'] : null,
                    'driverName' => (string) ($row['driver_name'] ?? ''),
                    'entryTime' => (string) $row['entry_time'],
                    'durationMinutes' => $durationMinutes,
                    'estimatedFee' => $estimatedFee,
                    'isOverstay' => $durationMinutes > $overstayThreshold,
                    'overstayThresholdMinutes' => $overstayThreshold,
                ];
            }

            $slots[] = [
                'id' => (int) $row['id'],
                'slotCode' => (string) $row['slot_code'],
                'zone' => (string) $row['zone'],
                'parkingTypeId' => (string) $row['parking_type_id'],
                'parkingTypeName' => (string) $row['parking_type_name'],
                'multiplier' => (float) $row['multiplier'],
                'status' => (string) $row['status'],
                'activeSession' => $activeSession,
                'activeReservation' => $activeResMap[(int) $row['id']] ?? null,
            ];
        }

        jsonResponse(['slots' => $slots]);
    }

    if ($method === 'PUT') {
        $actor = requireRole(['admin', 'attendant']);
        $data = readJsonBody();
        $slotId = (int) ($data['id'] ?? 0);
        $status = (string) ($data['status'] ?? '');

        if ($slotId <= 0 || !in_array($status, ['available', 'reserved', 'maintenance'], true)) {
            jsonError('Valid slot id and status (available, reserved, maintenance) are required.', 400, 'VALIDATION_ERROR');
        }

        $stmt = $pdo->prepare('SELECT id, slot_code, status, current_session_id FROM parking_slots WHERE id = ? LIMIT 1');
        $stmt->execute([$slotId]);
        $slot = $stmt->fetch();
        if (!$slot) {
            jsonError('Parking slot not found.', 404, 'NOT_FOUND');
        }
        if ($slot['status'] === 'occupied' || $slot['current_session_id'] !== null) {
            jsonError('Cannot change status of an occupied slot. Perform Time-Out first.', 409, 'SLOT_OCCUPIED');
        }

        $pdo->prepare('UPDATE parking_slots SET status = ?, updated_at = ? WHERE id = ?')
            ->execute([$status, nowTimestamp(), $slotId]);
        if ($slot['status'] === 'reserved' && $status !== 'reserved') {
            try {
                $pdo->prepare('UPDATE bay_reservations SET status = \'cancelled\' WHERE slot_id = ? AND status = \'active\'')
                    ->execute([$slotId]);
            } catch (Throwable $e) {
                // Ignore if bay_reservations table not migrated
            }
        }
        if ($status === 'maintenance' || $slot['status'] === 'maintenance') {
            recordAuditLog($pdo, $actor, 'SLOT_STATUS_CHANGED', (string) $slot['slot_code'], "Status {$slot['status']} -> {$status}");
        }
        jsonResponse(['message' => 'Slot status updated successfully.']);
    }

    if ($method === 'POST') {
        requireRole(['admin']);
        $data = readJsonBody();
        $slotCode = strtoupper(requiredString($data, 'slotCode', 'Slot code', 2, 20));
        $zone = (string) ($data['zone'] ?? '');
        $parkingTypeId = requiredString($data, 'parkingTypeId', 'Parking type', 2, 32);

        if (!isValidZone($zone)) {
            jsonError('Invalid parking zone.', 400, 'VALIDATION_ERROR', ['field' => 'zone']);
        }

        $ptCheck = $pdo->prepare('SELECT id FROM parking_types WHERE id = ? LIMIT 1');
        $ptCheck->execute([$parkingTypeId]);
        if (!$ptCheck->fetch()) {
            jsonError('Invalid parking type.', 400, 'VALIDATION_ERROR', ['field' => 'parkingTypeId']);
        }

        $dup = $pdo->prepare('SELECT id FROM parking_slots WHERE UPPER(slot_code) = UPPER(?) LIMIT 1');
        $dup->execute([$slotCode]);
        if ($dup->fetch()) {
            jsonError('Slot code already exists.', 409, 'DUPLICATE_SLOT');
        }

        $pdo->prepare('INSERT INTO parking_slots (slot_code, zone, parking_type_id, status) VALUES (?, ?, ?, ?)')
            ->execute([$slotCode, $zone, $parkingTypeId, 'available']);
        jsonResponse(['message' => 'Parking bay created.', 'id' => (int) $pdo->lastInsertId()], 201);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    jsonError('Parking slot request failed.', 500, 'INTERNAL_ERROR');
}
