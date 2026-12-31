<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/reservations_helper.php';
require_once __DIR__ . '/../lib/session_helpers.php';
require_once __DIR__ . '/../lib/settings_helper.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['GET', 'POST', 'DELETE', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = requireAuth();
$isStaff = in_array($user['role'], ['admin', 'attendant'], true);

function formatReservationRow(array $row): array
{
    $expTs = strtotime((string) $row['expires_at']);
    $remainingMinutes = $expTs !== false ? max(0, (int) ceil(($expTs - time()) / 60)) : 0;
    return [
        'id' => (int) $row['id'],
        'reservationCode' => (string) $row['reservation_code'],
        'userId' => (int) $row['user_id'],
        'userName' => (string) ($row['user_name'] ?? ''),
        'slotId' => (int) $row['slot_id'],
        'slotCode' => (string) $row['slot_code'],
        'zone' => (string) $row['zone'],
        'vehicleId' => $row['vehicle_id'] !== null ? (int) $row['vehicle_id'] : null,
        'plateNumber' => (string) $row['plate_number'],
        'status' => (string) $row['status'],
        'expiresAt' => (string) $row['expires_at'],
        'remainingMinutes' => $row['status'] === 'active' ? $remainingMinutes : 0,
        'createdAt' => (string) ($row['created_at'] ?? ''),
    ];
}

try {
    $pdo = getDbConnection();
    expireStaleReservations($pdo);

    if ($method === 'GET') {
        $sql = 'SELECT r.*, s.slot_code, s.zone, u.full_name AS user_name
                FROM bay_reservations r
                JOIN parking_slots s ON s.id = r.slot_id
                JOIN users u ON u.id = r.user_id';
        $params = [];
        if (!$isStaff) {
            $sql .= ' WHERE r.user_id = ?';
            $params[] = (int) $user['id'];
        }
        $sql .= ' ORDER BY r.id DESC LIMIT 50';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        jsonResponse(['reservations' => array_map('formatReservationRow', $stmt->fetchAll())]);
    }

    if ($method === 'POST') {
        $data = readJsonBody();
        $slotId = (int) ($data['slotId'] ?? 0);
        $rawPlate = requiredString($data, 'plateNumber', 'Plate number', 3, 24);
        $plate = normalizePlateNumber($rawPlate);
        $settings = getCampusSettings($pdo);
        $defaultHold = (int) ($settings['defaultHoldMinutes'] ?? 30);
        $holdMinutes = max(10, min(120, (int) ($data['holdMinutes'] ?? $defaultHold)));

        if ($slotId <= 0 || !isValidPlateNumber($plate)) {
            jsonError('Valid slotId and plate number are required.', 400, 'VALIDATION_ERROR');
        }

        $pdo->beginTransaction();
        try {
            $isMysql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
            $lock = $isMysql ? ' FOR UPDATE' : '';

            if (!$isStaff) {
                $existingUserRes = $pdo->prepare(
                    'SELECT id FROM bay_reservations WHERE user_id = ? AND status = \'active\' LIMIT 1'
                );
                $existingUserRes->execute([(int) $user['id']]);
                if ($existingUserRes->fetch()) {
                    $pdo->rollBack();
                    jsonError('You already have an active bay reservation. Cancel it first to reserve another bay.', 409, 'RESERVATION_LIMIT');
                }
            }

            $parkedDup = $pdo->prepare(
                'SELECT id FROM parking_sessions WHERE UPPER(plate_number) = UPPER(?) AND status = \'parked\' LIMIT 1'
            );
            $parkedDup->execute([$plate]);
            if ($parkedDup->fetch()) {
                $pdo->rollBack();
                jsonError("Vehicle {$plate} is already parked on campus.", 409, 'ALREADY_PARKED');
            }

            $slotStmt = $pdo->prepare("SELECT id, slot_code, zone, status FROM parking_slots WHERE id = ? LIMIT 1{$lock}");
            $slotStmt->execute([$slotId]);
            $slot = $slotStmt->fetch();
            if (!$slot) {
                $pdo->rollBack();
                jsonError('Parking bay not found.', 404, 'NOT_FOUND');
            }
            if ($slot['status'] !== 'available') {
                $pdo->rollBack();
                jsonError("Bay {$slot['slot_code']} is currently {$slot['status']}.", 409, 'SLOT_UNAVAILABLE');
            }
            $slotZoneMeta = findZoneById($pdo, (string) $slot['zone']);
            $isVipZone = $slotZoneMeta ? (bool) $slotZoneMeta['vipOnly'] : ($slot['zone'] === 'vip');
            if ($isVipZone && !$isStaff) {
                $pdo->rollBack();
                jsonError('VIP bays can only be reserved by campus security staff.', 403, 'FORBIDDEN');
            }

            $watchlistEntry = findActiveWatchlistEntry($pdo, $plate);
            if ($watchlistEntry !== null && $watchlistEntry['severity'] === 'blocked' && !$isStaff) {
                $pdo->rollBack();
                jsonError('Reservation blocked by campus security watchlist: ' . $watchlistEntry['reason'], 403, 'WATCHLIST_BLOCKED');
            }

            $vehStmt = $pdo->prepare('SELECT id, user_id, vehicle_type_id, pass_category FROM vehicles WHERE UPPER(plate_number) = UPPER(?) LIMIT 1');
            $vehStmt->execute([$plate]);
            $veh = $vehStmt->fetch();
            if ($veh && !$isStaff) {
                if ($veh['user_id'] !== null && (int) $veh['user_id'] !== (int) $user['id']) {
                    $pdo->rollBack();
                    jsonError('This plate number is registered to another campus account.', 403, 'FORBIDDEN');
                }
                $allowedZones = preferredZonesForVehicle((string) $veh['vehicle_type_id'], (string) $veh['pass_category'], $pdo);
                if (!in_array((string) $slot['zone'], $allowedZones, true)) {
                    $pdo->rollBack();
                    $zLabel = $slotZoneMeta ? $slotZoneMeta['name'] : (string) $slot['zone'];
                    jsonError(
                        "Bay {$slot['slot_code']} ({$zLabel}) is not compatible with vehicle {$plate}.",
                        409,
                        'INCOMPATIBLE_BAY_ZONE'
                    );
                }
            }

            $code = generateReservationCode();
            $expiresAt = date('Y-m-d H:i:s', time() + ($holdMinutes * 60));

            $ins = $pdo->prepare(
                'INSERT INTO bay_reservations (reservation_code, user_id, slot_id, vehicle_id, plate_number, status, expires_at)
                 VALUES (?, ?, ?, ?, ?, \'active\', ?)'
            );
            $ins->execute([
                $code, (int) $user['id'], $slotId, $veh ? (int) $veh['id'] : null, $plate, $expiresAt,
            ]);
            $resId = (int) $pdo->lastInsertId();

            $pdo->prepare('UPDATE parking_slots SET status = \'reserved\', updated_at = ? WHERE id = ?')
                ->execute([nowTimestamp(), $slotId]);

            $pdo->commit();

            $fetch = $pdo->prepare(
                'SELECT r.*, s.slot_code, s.zone, u.full_name AS user_name
                 FROM bay_reservations r
                 JOIN parking_slots s ON s.id = r.slot_id
                 JOIN users u ON u.id = r.user_id
                 WHERE r.id = ? LIMIT 1'
            );
            $fetch->execute([$resId]);
            jsonResponse([
                'message' => "Bay {$slot['slot_code']} reserved for {$holdMinutes} minutes.",
                'reservation' => formatReservationRow($fetch->fetch()),
            ], 201);
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $txErr;
        }
    }

    if ($method === 'DELETE') {
        $id = (int) ($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonError('Valid reservation id is required.', 400, 'VALIDATION_ERROR');
        }

        $stmt = $pdo->prepare('SELECT id, user_id, slot_id, status FROM bay_reservations WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            jsonError('Reservation not found.', 404, 'NOT_FOUND');
        }
        if (!$isStaff && (int) $row['user_id'] !== (int) $user['id']) {
            jsonError('You can only cancel your own reservation.', 403, 'FORBIDDEN');
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare('UPDATE bay_reservations SET status = \'cancelled\' WHERE id = ?')->execute([$id]);
            if ($row['status'] === 'active') {
                $pdo->prepare(
                    'UPDATE parking_slots SET status = \'available\', updated_at = ?
                     WHERE id = ? AND status = \'reserved\' AND current_session_id IS NULL'
                )->execute([nowTimestamp(), (int) $row['slot_id']]);
            }
            $pdo->commit();
            jsonResponse(['message' => 'Bay reservation cancelled and slot released.']);
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $txErr;
        }
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    jsonError('Bay reservation request failed.', 500, 'INTERNAL_ERROR');
}
