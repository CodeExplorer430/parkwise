<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/fee_calculator.php';
require_once __DIR__ . '/../lib/validators.php';

bootstrapApi(['GET', 'POST', 'PUT', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = requireAuth();
$isStaff = in_array($user['role'], ['admin', 'attendant'], true);

function formatSessionRow(array $row): array
{
    $isParked = $row['status'] === 'parked';
    $durationMinutes = $isParked
        ? calculateDurationMinutes((string) $row['entry_time'])
        : (int) ($row['duration_minutes'] ?? 0);

    $amountDue = $isParked
        ? computeParkingFee(
            $durationMinutes,
            (string) $row['pass_category'],
            (float) $row['base_rate'],
            (float) $row['hourly_rate'],
            (float) $row['max_daily'],
            (int) $row['sticker_discount_pct'],
            (float) $row['multiplier']
        )
        : (float) $row['amount_due'];

    return [
        'id' => (int) $row['id'],
        'referenceNumber' => (string) $row['reference_number'],
        'slotId' => (int) $row['slot_id'],
        'slotCode' => (string) $row['slot_code'],
        'zone' => (string) $row['zone'],
        'vehicleId' => $row['vehicle_id'] !== null ? (int) $row['vehicle_id'] : null,
        'plateNumber' => (string) $row['plate_number'],
        'vehicleTypeId' => (string) $row['vehicle_type_id'],
        'vehicleTypeName' => (string) $row['vehicle_type_name'],
        'passCategory' => (string) $row['pass_category'],
        'stickerNumber' => $row['sticker_number'] !== null ? (string) $row['sticker_number'] : null,
        'vipName' => $row['vip_name'] !== null ? (string) $row['vip_name'] : null,
        'driverName' => (string) ($row['driver_name'] ?? ''),
        'entryTime' => (string) $row['entry_time'],
        'exitTime' => $row['exit_time'] !== null ? (string) $row['exit_time'] : null,
        'durationMinutes' => $durationMinutes,
        'amountDue' => $amountDue,
        'paymentStatus' => (string) $row['payment_status'],
        'status' => (string) $row['status'],
        'notes' => (string) ($row['notes'] ?? ''),
    ];
}

function sessionSelectBase(): string
{
    return 'SELECT ps.*, s.slot_code, s.zone, pt.multiplier,
                   vt.name AS vehicle_type_name, vt.base_rate, vt.hourly_rate, vt.max_daily, vt.sticker_discount_pct
            FROM parking_sessions ps
            JOIN parking_slots s ON s.id = ps.slot_id
            JOIN parking_types pt ON pt.id = s.parking_type_id
            JOIN vehicle_types vt ON vt.id = ps.vehicle_type_id';
}

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $lookup = trim((string) ($_GET['lookup'] ?? ''));
        $statusFilter = trim((string) ($_GET['status'] ?? ''));
        $where = [];
        $params = [];

        if (!$isStaff) {
            $where[] = 'ps.vehicle_id IN (SELECT id FROM vehicles WHERE user_id = ?)';
            $params[] = (int) $user['id'];
        }

        if ($lookup !== '') {
            $where[] = 'ps.status = \'parked\'';
            $where[] = '(UPPER(ps.reference_number) = UPPER(?) OR UPPER(ps.plate_number) = UPPER(?) OR UPPER(COALESCE(ps.sticker_number, \'\')) = UPPER(?) OR LOWER(COALESCE(ps.vip_name, \'\')) LIKE LOWER(?))';
            $params[] = $lookup;
            $params[] = normalizePlateNumber($lookup);
            $params[] = $lookup;
            $params[] = '%' . $lookup . '%';
        } elseif (in_array($statusFilter, ['parked', 'completed'], true)) {
            $where[] = 'ps.status = ?';
            $params[] = $statusFilter;
        }

        $sql = sessionSelectBase();
        if ($where !== []) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY ps.entry_time DESC, ps.id DESC LIMIT 100';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        jsonResponse(['sessions' => array_map('formatSessionRow', $rows)]);
    }

    if ($method === 'POST') {
        requireRole(['admin', 'attendant']);
        $data = readJsonBody();

        $slotId = (int) ($data['slotId'] ?? 0);
        $plate = normalizePlateNumber((string) ($data['plateNumber'] ?? ''));
        $vehicleTypeId = requiredString($data, 'vehicleTypeId', 'Vehicle type', 2, 32);
        $passCategory = (string) ($data['passCategory'] ?? 'guest');
        $stickerNumber = optionalString($data, 'stickerNumber', 40);
        $vipName = optionalString($data, 'vipName', 120);
        $driverName = optionalString($data, 'driverName', 120);
        $notes = optionalString($data, 'notes', 255);

        if ($slotId <= 0) {
            jsonError('A valid parking slot must be selected.', 400, 'VALIDATION_ERROR', ['field' => 'slotId']);
        }
        if (!isValidPlateNumber($plate)) {
            jsonError('Plate number must be 3-20 alphanumeric/hyphen characters.', 400, 'VALIDATION_ERROR', ['field' => 'plateNumber']);
        }
        if (!isValidPassCategory($passCategory)) {
            jsonError('Pass category must be guest, sticker, or vip.', 400, 'VALIDATION_ERROR', ['field' => 'passCategory']);
        }
        if ($passCategory === 'sticker' && $stickerNumber === '') {
            jsonError('BCP Sticker number is required for With Sticker entries.', 400, 'VALIDATION_ERROR', ['field' => 'stickerNumber']);
        }
        if ($passCategory === 'vip' && $vipName === '') {
            jsonError('VIP guest/official name is required for VIP entries.', 400, 'VALIDATION_ERROR', ['field' => 'vipName']);
        }

        $vtStmt = $pdo->prepare('SELECT id FROM vehicle_types WHERE id = ? LIMIT 1');
        $vtStmt->execute([$vehicleTypeId]);
        if (!$vtStmt->fetch()) {
            jsonError('Invalid vehicle type selected.', 400, 'INVALID_VEHICLE_TYPE');
        }

        $pdo->beginTransaction();
        try {
            $slotStmt = $pdo->prepare('SELECT id, status, current_session_id FROM parking_slots WHERE id = ? LIMIT 1');
            $slotStmt->execute([$slotId]);
            $slot = $slotStmt->fetch();
            if (!$slot) {
                $pdo->rollBack();
                jsonError('Selected parking slot does not exist.', 404, 'SLOT_NOT_FOUND');
            }
            if ($slot['status'] !== 'available' || $slot['current_session_id'] !== null) {
                $pdo->rollBack();
                jsonError('Selected parking slot is no longer available.', 409, 'SLOT_UNAVAILABLE');
            }

            $activePlateStmt = $pdo->prepare(
                'SELECT id, reference_number FROM parking_sessions WHERE UPPER(plate_number) = UPPER(?) AND status = \'parked\' LIMIT 1'
            );
            $activePlateStmt->execute([$plate]);
            if ($activePlateStmt->fetch()) {
                $pdo->rollBack();
                jsonError('This plate number already has an active parked session.', 409, 'DUPLICATE_ACTIVE_PLATE');
            }

            $vehStmt = $pdo->prepare('SELECT id FROM vehicles WHERE UPPER(plate_number) = UPPER(?) LIMIT 1');
            $vehStmt->execute([$plate]);
            $vehRow = $vehStmt->fetch();
            $vehicleId = $vehRow ? (int) $vehRow['id'] : null;

            $refNumber = generateReferenceNumber();
            $entryTime = nowTimestamp();
            $paymentStatus = $passCategory === 'vip' ? 'exempt' : 'unpaid';

            $ins = $pdo->prepare(
                'INSERT INTO parking_sessions
                 (reference_number, slot_id, vehicle_id, plate_number, vehicle_type_id, pass_category, sticker_number, vip_name, driver_name, attendant_id, entry_time, amount_due, payment_status, status, notes)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?, \'parked\', ?)'
            );
            $ins->execute([
                $refNumber,
                $slotId,
                $vehicleId,
                $plate,
                $vehicleTypeId,
                $passCategory,
                $stickerNumber !== '' ? $stickerNumber : null,
                $vipName !== '' ? $vipName : null,
                $driverName,
                (int) $user['id'],
                $entryTime,
                $paymentStatus,
                $notes,
            ]);
            $sessionId = (int) $pdo->lastInsertId();

            $updSlot = $pdo->prepare(
                'UPDATE parking_slots SET status = \'occupied\', current_session_id = ?, updated_at = ? WHERE id = ?'
            );
            $updSlot->execute([$sessionId, $entryTime, $slotId]);

            $pdo->commit();

            $fetch = $pdo->prepare(sessionSelectBase() . ' WHERE ps.id = ? LIMIT 1');
            $fetch->execute([$sessionId]);
            jsonResponse([
                'message' => 'Vehicle checked in successfully.',
                'session' => formatSessionRow($fetch->fetch()),
            ], 201);
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $txErr;
        }
    }

    if ($method === 'PUT') {
        requireRole(['admin', 'attendant']);
        $data = readJsonBody();

        $sessionId = (int) ($data['sessionId'] ?? 0);
        $slotId = (int) ($data['slotId'] ?? 0);
        $lookup = trim((string) ($data['lookup'] ?? $data['referenceNumber'] ?? $data['stickerNumber'] ?? $data['plateNumber'] ?? $data['vipName'] ?? ''));

        if ($sessionId <= 0 && $slotId <= 0 && $lookup === '') {
            jsonError('Provide sessionId, slotId, or a reference/sticker/plate/VIP lookup value.', 400, 'VALIDATION_ERROR');
        }

        $pdo->beginTransaction();
        try {
            if ($sessionId > 0) {
                $find = $pdo->prepare(sessionSelectBase() . ' WHERE ps.id = ? LIMIT 1');
                $find->execute([$sessionId]);
            } elseif ($slotId > 0) {
                $find = $pdo->prepare(sessionSelectBase() . ' WHERE ps.slot_id = ? AND ps.status = \'parked\' ORDER BY ps.id DESC LIMIT 1');
                $find->execute([$slotId]);
            } else {
                $find = $pdo->prepare(
                    sessionSelectBase() .
                    ' WHERE ps.status = \'parked\' AND (UPPER(ps.reference_number) = UPPER(?) OR UPPER(ps.plate_number) = UPPER(?) OR UPPER(COALESCE(ps.sticker_number, \'\')) = UPPER(?) OR LOWER(COALESCE(ps.vip_name, \'\')) LIKE LOWER(?))
                      ORDER BY ps.id DESC LIMIT 1'
                );
                $find->execute([$lookup, normalizePlateNumber($lookup), $lookup, '%' . $lookup . '%']);
            }

            $row = $find->fetch();
            if (!$row) {
                $pdo->rollBack();
                jsonError('No matching active parking session found.', 404, 'SESSION_NOT_FOUND');
            }
            if ($row['status'] !== 'parked') {
                $pdo->rollBack();
                jsonError('This parking session has already been timed out.', 409, 'ALREADY_COMPLETED');
            }

            $exitTime = nowTimestamp();
            $durationMinutes = calculateDurationMinutes((string) $row['entry_time'], $exitTime);
            $amountDue = computeParkingFee(
                $durationMinutes,
                (string) $row['pass_category'],
                (float) $row['base_rate'],
                (float) $row['hourly_rate'],
                (float) $row['max_daily'],
                (int) $row['sticker_discount_pct'],
                (float) $row['multiplier']
            );
            $paymentStatus = $row['pass_category'] === 'vip' || $amountDue <= 0.0 ? 'exempt' : 'paid';

            $updSession = $pdo->prepare(
                'UPDATE parking_sessions
                 SET exit_time = ?, duration_minutes = ?, amount_due = ?, payment_status = ?, status = \'completed\'
                 WHERE id = ?'
            );
            $updSession->execute([$exitTime, $durationMinutes, $amountDue, $paymentStatus, (int) $row['id']]);

            $updSlot = $pdo->prepare(
                'UPDATE parking_slots SET status = \'available\', current_session_id = NULL, updated_at = ? WHERE id = ?'
            );
            $updSlot->execute([$exitTime, (int) $row['slot_id']]);

            $pdo->commit();

            $completed = $pdo->prepare(sessionSelectBase() . ' WHERE ps.id = ? LIMIT 1');
            $completed->execute([(int) $row['id']]);

            jsonResponse([
                'message' => 'Vehicle timed out successfully.',
                'session' => formatSessionRow($completed->fetch()),
            ]);
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $txErr;
        }
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    jsonError('Parking session request failed.', 500, 'INTERNAL_ERROR');
}
