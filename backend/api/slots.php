<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/fee_calculator.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/reservations_helper.php';
require_once __DIR__ . '/../lib/settings_helper.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = requireAuth();
$isStaff = in_array($user['role'], ['admin', 'attendant'], true);
$isAdmin = $user['role'] === 'admin';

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

        $zonesById = [];
        foreach (getDynamicZones($pdo) as $z) {
            $zonesById[$z['id']] = $z;
        }

        $zoneFilter = trim((string) ($_GET['zone'] ?? ''));
        $sql = 'SELECT s.id, s.slot_code, s.zone, s.parking_type_id, s.floor_level, s.notes, s.sort_order,
                       s.status, s.current_session_id,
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
        if ($zoneFilter !== '' && isset($zonesById[$zoneFilter])) {
            $sql .= ' WHERE s.zone = ?';
            $params[] = $zoneFilter;
        }
        $sql .= ' ORDER BY s.sort_order ASC, s.id ASC';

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

            $zId = (string) $row['zone'];
            $zMeta = $zonesById[$zId] ?? null;
            $slots[] = [
                'id' => (int) $row['id'],
                'slotCode' => (string) $row['slot_code'],
                'zone' => $zId,
                'zoneName' => $zMeta ? $zMeta['name'] : $zId,
                'zoneVipOnly' => $zMeta ? (bool) $zMeta['vipOnly'] : ($zId === 'vip'),
                'parkingTypeId' => (string) $row['parking_type_id'],
                'parkingTypeName' => (string) $row['parking_type_name'],
                'multiplier' => (float) $row['multiplier'],
                'floorLevel' => (string) ($row['floor_level'] ?? 'Ground Lot'),
                'notes' => (string) ($row['notes'] ?? ''),
                'sortOrder' => (int) ($row['sort_order'] ?? 100),
                'status' => (string) $row['status'],
                'activeSession' => $activeSession,
                'activeReservation' => $activeResMap[(int) $row['id']] ?? null,
            ];
        }

        usort($slots, static function (array $a, array $b) use ($zonesById): int {
            $za = $zonesById[$a['zone']]['sortOrder'] ?? 999;
            $zb = $zonesById[$b['zone']]['sortOrder'] ?? 999;
            return [$za, $a['sortOrder'], $a['id']] <=> [$zb, $b['sortOrder'], $b['id']];
        });

        jsonResponse(['slots' => $slots]);
    }

    if ($method === 'PUT') {
        $actor = requireRole(['admin', 'attendant']);
        $data = readJsonBody();
        $slotId = (int) ($data['id'] ?? 0);
        if ($slotId <= 0) {
            jsonError('Valid slot id is required.', 400, 'VALIDATION_ERROR');
        }

        $stmt = $pdo->prepare('SELECT * FROM parking_slots WHERE id = ? LIMIT 1');
        $stmt->execute([$slotId]);
        $slot = $stmt->fetch();
        if (!$slot) {
            jsonError('Parking slot not found.', 404, 'NOT_FOUND');
        }
        if ($slot['status'] === 'occupied' || $slot['current_session_id'] !== null) {
            jsonError('Cannot edit or change status of an occupied bay. Perform Time-Out first.', 409, 'SLOT_OCCUPIED');
        }

        $wantsConfigEdit = array_key_exists('slotCode', $data)
            || array_key_exists('zone', $data)
            || array_key_exists('parkingTypeId', $data)
            || array_key_exists('floorLevel', $data)
            || array_key_exists('notes', $data)
            || array_key_exists('sortOrder', $data);

        if ($wantsConfigEdit && !$isAdmin) {
            jsonError('Only administrators can reconfigure parking bay attributes.', 403, 'FORBIDDEN');
        }

        $status = array_key_exists('status', $data) ? (string) $data['status'] : (string) $slot['status'];
        if (!in_array($status, ['available', 'reserved', 'maintenance'], true)) {
            jsonError('Valid status (available, reserved, maintenance) is required.', 400, 'VALIDATION_ERROR');
        }

        $slotCode = array_key_exists('slotCode', $data)
            ? strtoupper(requiredString($data, 'slotCode', 'Slot code', 2, 20))
            : (string) $slot['slot_code'];
        $zone = array_key_exists('zone', $data) ? trim((string) $data['zone']) : (string) $slot['zone'];
        $parkingTypeId = array_key_exists('parkingTypeId', $data)
            ? requiredString($data, 'parkingTypeId', 'Parking type', 2, 32)
            : (string) $slot['parking_type_id'];
        $floorLevel = array_key_exists('floorLevel', $data)
            ? optionalString($data, 'floorLevel', 40)
            : (string) ($slot['floor_level'] ?? 'Ground Lot');
        if ($floorLevel === '') {
            $floorLevel = 'Ground Lot';
        }
        $notes = array_key_exists('notes', $data)
            ? optionalString($data, 'notes', 160)
            : (string) ($slot['notes'] ?? '');
        $sortOrder = array_key_exists('sortOrder', $data)
            ? max(1, min(9999, (int) $data['sortOrder']))
            : (int) ($slot['sort_order'] ?? 100);

        if ($wantsConfigEdit) {
            if (findZoneById($pdo, $zone) === null) {
                jsonError('Invalid parking zone.', 400, 'VALIDATION_ERROR', ['field' => 'zone']);
            }
            $ptCheck = $pdo->prepare('SELECT id FROM parking_types WHERE id = ? LIMIT 1');
            $ptCheck->execute([$parkingTypeId]);
            if (!$ptCheck->fetch()) {
                jsonError('Invalid parking type.', 400, 'VALIDATION_ERROR', ['field' => 'parkingTypeId']);
            }
            $dup = $pdo->prepare('SELECT id FROM parking_slots WHERE UPPER(slot_code) = UPPER(?) AND id != ? LIMIT 1');
            $dup->execute([$slotCode, $slotId]);
            if ($dup->fetch()) {
                jsonError("Slot code '{$slotCode}' already exists.", 409, 'DUPLICATE_SLOT');
            }
        }

        $pdo->prepare(
            'UPDATE parking_slots
             SET slot_code = ?, zone = ?, parking_type_id = ?, floor_level = ?, notes = ?, sort_order = ?, status = ?, updated_at = ?
             WHERE id = ?'
        )->execute([$slotCode, $zone, $parkingTypeId, $floorLevel, $notes, $sortOrder, $status, nowTimestamp(), $slotId]);

        if ($slot['status'] === 'reserved' && $status !== 'reserved') {
            try {
                $pdo->prepare('UPDATE bay_reservations SET status = \'cancelled\' WHERE slot_id = ? AND status = \'active\'')
                    ->execute([$slotId]);
            } catch (Throwable $e) {
                // Ignore if bay_reservations table not migrated
            }
        }
        if ($wantsConfigEdit) {
            recordAuditLog($pdo, $actor, 'SLOT_CONFIG_UPDATED', $slotCode, "Zone {$zone}, Type {$parkingTypeId}, Floor {$floorLevel}");
        } elseif ($status === 'maintenance' || $slot['status'] === 'maintenance') {
            recordAuditLog($pdo, $actor, 'SLOT_STATUS_CHANGED', $slotCode, "Status {$slot['status']} -> {$status}");
        }
        jsonResponse(['message' => $wantsConfigEdit ? "Bay {$slotCode} configuration updated." : 'Slot status updated successfully.']);
    }

    if ($method === 'POST') {
        $actor = requireRole(['admin']);
        $data = readJsonBody();
        $zone = trim((string) ($data['zone'] ?? ''));
        $parkingTypeId = requiredString($data, 'parkingTypeId', 'Parking type', 2, 32);
        $floorLevel = optionalString($data, 'floorLevel', 40);
        if ($floorLevel === '') {
            $floorLevel = 'Ground Lot';
        }
        $notes = optionalString($data, 'notes', 160);
        $sortOrder = max(1, min(9999, (int) ($data['sortOrder'] ?? 100)));

        if (findZoneById($pdo, $zone) === null) {
            jsonError('Invalid parking zone.', 400, 'VALIDATION_ERROR', ['field' => 'zone']);
        }
        $ptCheck = $pdo->prepare('SELECT id FROM parking_types WHERE id = ? LIMIT 1');
        $ptCheck->execute([$parkingTypeId]);
        if (!$ptCheck->fetch()) {
            jsonError('Invalid parking type.', 400, 'VALIDATION_ERROR', ['field' => 'parkingTypeId']);
        }

        // Bulk bay generator (e.g., prefix "EV-", startNumber 1, count 6, padWidth 2 -> EV-01..EV-06)
        if (!empty($data['bulk'])) {
            $prefix = strtoupper(requiredString($data, 'prefix', 'Code prefix', 1, 12));
            if (!preg_match('/^[A-Z0-9-]{1,12}$/', $prefix)) {
                jsonError('Prefix may only contain letters, digits, and hyphens.', 400, 'VALIDATION_ERROR', ['field' => 'prefix']);
            }
            $startNumber = max(1, min(999, (int) ($data['startNumber'] ?? 1)));
            $count = max(1, min(50, (int) ($data['count'] ?? 1)));
            $padWidth = max(1, min(4, (int) ($data['padWidth'] ?? 2)));

            $codes = [];
            for ($i = 0; $i < $count; $i++) {
                $num = $startNumber + $i;
                $codes[] = $prefix . str_pad((string) $num, $padWidth, '0', STR_PAD_LEFT);
            }

            $pdo->beginTransaction();
            try {
                $dupStmt = $pdo->prepare('SELECT slot_code FROM parking_slots WHERE UPPER(slot_code) = UPPER(?) LIMIT 1');
                $insStmt = $pdo->prepare(
                    'INSERT INTO parking_slots (slot_code, zone, parking_type_id, floor_level, notes, sort_order, status)
                     VALUES (?, ?, ?, ?, ?, ?, \'available\')'
                );
                $createdIds = [];
                foreach ($codes as $idx => $code) {
                    if (strlen($code) > 20) {
                        $pdo->rollBack();
                        jsonError("Generated slot code '{$code}' exceeds 20 characters.", 400, 'VALIDATION_ERROR');
                    }
                    $dupStmt->execute([$code]);
                    if ($dupStmt->fetch()) {
                        $pdo->rollBack();
                        jsonError("Bulk creation cancelled: bay code '{$code}' already exists.", 409, 'DUPLICATE_SLOT');
                    }
                    $insStmt->execute([$code, $zone, $parkingTypeId, $floorLevel, $notes, $sortOrder + $idx]);
                    $createdIds[] = (int) $pdo->lastInsertId();
                }
                $pdo->commit();
                recordAuditLog($pdo, $actor, 'SLOTS_BULK_CREATED', $zone, sprintf('%d bays (%s..%s)', $count, $codes[0], end($codes)));
                jsonResponse([
                    'message' => sprintf('Created %d parking bays (%s to %s).', $count, $codes[0], end($codes)),
                    'createdCount' => $count,
                    'codes' => $codes,
                    'ids' => $createdIds,
                ], 201);
            } catch (Throwable $txErr) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                throw $txErr;
            }
        }

        $slotCode = strtoupper(requiredString($data, 'slotCode', 'Slot code', 2, 20));
        $dup = $pdo->prepare('SELECT id FROM parking_slots WHERE UPPER(slot_code) = UPPER(?) LIMIT 1');
        $dup->execute([$slotCode]);
        if ($dup->fetch()) {
            jsonError('Slot code already exists.', 409, 'DUPLICATE_SLOT');
        }

        $pdo->prepare(
            'INSERT INTO parking_slots (slot_code, zone, parking_type_id, floor_level, notes, sort_order, status)
             VALUES (?, ?, ?, ?, ?, ?, \'available\')'
        )->execute([$slotCode, $zone, $parkingTypeId, $floorLevel, $notes, $sortOrder]);
        $newId = (int) $pdo->lastInsertId();
        recordAuditLog($pdo, $actor, 'SLOT_CREATED', $slotCode, "Zone {$zone}, Type {$parkingTypeId}");
        jsonResponse(['message' => 'Parking bay created.', 'id' => $newId], 201);
    }

    if ($method === 'DELETE') {
        $actor = requireRole(['admin']);
        $slotId = (int) ($_GET['id'] ?? 0);
        if ($slotId <= 0) {
            jsonError('Valid slot id query parameter is required.', 400, 'VALIDATION_ERROR');
        }
        $stmt = $pdo->prepare('SELECT id, slot_code, status, current_session_id FROM parking_slots WHERE id = ? LIMIT 1');
        $stmt->execute([$slotId]);
        $slot = $stmt->fetch();
        if (!$slot) {
            jsonError('Parking bay not found.', 404, 'NOT_FOUND');
        }
        if ($slot['status'] === 'occupied' || $slot['current_session_id'] !== null) {
            jsonError('Cannot delete an occupied bay. Time-Out the vehicle first.', 409, 'SLOT_OCCUPIED');
        }
        if ($slot['status'] === 'reserved') {
            jsonError('Cannot delete a reserved bay. Cancel its reservation first.', 409, 'SLOT_RESERVED');
        }
        $hist = $pdo->prepare('SELECT COUNT(*) AS cnt FROM parking_sessions WHERE slot_id = ?');
        $hist->execute([$slotId]);
        if ((int) ($hist->fetch()['cnt'] ?? 0) > 0) {
            jsonError(
                'Cannot delete a bay that has historical parking receipts. Mark it as Maintenance instead to preserve audit history.',
                409,
                'SLOT_HAS_HISTORY'
            );
        }
        $pdo->prepare('DELETE FROM bay_reservations WHERE slot_id = ? AND status != \'active\'')->execute([$slotId]);
        $pdo->prepare('DELETE FROM parking_slots WHERE id = ?')->execute([$slotId]);
        recordAuditLog($pdo, $actor, 'SLOT_DELETED', (string) $slot['slot_code'], 'Removed unused parking bay');
        jsonResponse(['message' => "Parking bay {$slot['slot_code']} deleted."]);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        jsonError('Cannot delete or modify a parking bay referenced by existing records.', 409, 'CONFLICT');
    }
    jsonError('Parking slot request failed.', 500, 'INTERNAL_ERROR');
}
