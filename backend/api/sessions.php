<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/fee_calculator.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/reservations_helper.php';
require_once __DIR__ . '/../lib/session_helpers.php';
require_once __DIR__ . '/../lib/settings_helper.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['GET', 'POST', 'PUT', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = requireAuth();
$isStaff = in_array($user['role'], ['admin', 'attendant'], true);
$isAdmin = $user['role'] === 'admin';

try {
    $pdo = getDbConnection();
    $forUpdate = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';

    if ($method === 'GET') {
        $lookup = trim((string) ($_GET['lookup'] ?? ''));
        $statusFilter = trim((string) ($_GET['status'] ?? ''));
        $vehicleIdFilter = (int) ($_GET['vehicleId'] ?? 0);
        $plateFilter = trim((string) ($_GET['plate'] ?? ''));
        $where = [];
        $params = [];

        if (!$isStaff) {
            $where[] = 'ps.vehicle_id IN (SELECT id FROM vehicles WHERE user_id = ?)';
            $params[] = (int) $user['id'];
        }
        if ($vehicleIdFilter > 0) {
            $where[] = 'ps.vehicle_id = ?';
            $params[] = $vehicleIdFilter;
        }
        if ($plateFilter !== '') {
            $where[] = 'UPPER(ps.plate_number) = UPPER(?)';
            $params[] = normalizePlateNumber($plateFilter);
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
        $sql .= ' ORDER BY ps.entry_time DESC, ps.id DESC LIMIT 120';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        jsonResponse(['sessions' => array_map('formatSessionRow', $stmt->fetchAll())]);
    }

    if ($method === 'POST') {
        requireRole(['admin', 'attendant']);
        $data = readJsonBody();

        $clientRequestId = optionalString($data, 'clientRequestId', 64);
        if ($clientRequestId !== '') {
            $idemp = $pdo->prepare(sessionSelectBase() . ' WHERE ps.client_request_id = ? LIMIT 1');
            $idemp->execute([$clientRequestId]);
            $existingIdemp = $idemp->fetch();
            if ($existingIdemp) {
                jsonResponse([
                    'message' => 'Offline request already synced.',
                    'session' => formatSessionRow($existingIdemp),
                ], 200);
            }
        }

        $autoAssign = (bool) ($data['autoAssign'] ?? false);
        $slotId = (int) ($data['slotId'] ?? 0);
        $plate = normalizePlateNumber((string) ($data['plateNumber'] ?? ''));
        $vehicleTypeId = requiredString($data, 'vehicleTypeId', 'Vehicle type', 2, 32);
        $passCategory = (string) ($data['passCategory'] ?? 'guest');
        $stickerNumber = optionalString($data, 'stickerNumber', 40);
        $vipName = optionalString($data, 'vipName', 120);
        $driverName = optionalString($data, 'driverName', 120);
        $notes = optionalString($data, 'notes', 255);

        if (!$autoAssign && $slotId <= 0) {
            jsonError('Select a parking bay or enable Auto-Assign.', 400, 'VALIDATION_ERROR', ['field' => 'slotId']);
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
            expireStaleReservations($pdo);

            // Check if this plate holds an active 30-min bay reservation and auto-claim that reserved bay
            $matchedResId = null;
            $matchedResSlotId = null;
            try {
                $resStmt = $pdo->prepare(
                    "SELECT id, slot_id FROM bay_reservations WHERE UPPER(plate_number) = UPPER(?) AND status = 'active' ORDER BY id DESC LIMIT 1{$forUpdate}"
                );
                $resStmt->execute([$plate]);
                $resRow = $resStmt->fetch();
                if ($resRow) {
                    $matchedResId = (int) $resRow['id'];
                    $matchedResSlotId = (int) $resRow['slot_id'];
                    if ($autoAssign || $slotId <= 0) {
                        $slotId = $matchedResSlotId;
                        $autoAssign = false;
                    }
                }
            } catch (Throwable $e) {
                // Ignore if bay_reservations table not migrated
            }

            if ($autoAssign) {
                $zones = preferredZonesForVehicle($vehicleTypeId, $passCategory, $pdo);
                $placeholders = implode(',', array_fill(0, count($zones), '?'));
                $findSlot = $pdo->prepare(
                    "SELECT id FROM parking_slots WHERE status = 'available' AND current_session_id IS NULL AND zone IN ({$placeholders}) ORDER BY sort_order ASC, id ASC LIMIT 1{$forUpdate}"
                );
                $findSlot->execute($zones);
                $picked = $findSlot->fetch();
                if (!$picked) {
                    $pdo->rollBack();
                    jsonError(
                        'No compatible parking bays are currently available for this vehicle class. Disable Auto-Assign to manually choose a safe alternate bay.',
                        409,
                        'NO_COMPATIBLE_SLOTS'
                    );
                }
                $slotId = (int) $picked['id'];
            } else {
                $slotStmt = $pdo->prepare("SELECT id, status, current_session_id FROM parking_slots WHERE id = ? LIMIT 1{$forUpdate}");
                $slotStmt->execute([$slotId]);
                $slot = $slotStmt->fetch();
                if (!$slot) {
                    $pdo->rollBack();
                    jsonError('Selected parking bay does not exist.', 404, 'SLOT_NOT_FOUND');
                }
                $allowedReservedClaim = ($matchedResId !== null && $matchedResSlotId === $slotId && $slot['status'] === 'reserved');
                if (($slot['status'] !== 'available' && !$allowedReservedClaim) || $slot['current_session_id'] !== null) {
                    $pdo->rollBack();
                    jsonError('Selected parking bay is no longer available.', 409, 'SLOT_UNAVAILABLE');
                }
            }

            $activePlateStmt = $pdo->prepare(
                'SELECT id FROM parking_sessions WHERE UPPER(plate_number) = UPPER(?) AND status = \'parked\' LIMIT 1'
            );
            $activePlateStmt->execute([$plate]);
            if ($activePlateStmt->fetch()) {
                $pdo->rollBack();
                jsonError('This plate number already has an active parked session.', 409, 'DUPLICATE_ACTIVE_PLATE');
            }

            $watchlistEntry = findActiveWatchlistEntry($pdo, $plate);
            $overrideWatchlist = (bool) ($data['overrideWatchlist'] ?? false);
            if ($watchlistEntry !== null && $watchlistEntry['severity'] === 'blocked' && !($isAdmin && $overrideWatchlist)) {
                $pdo->rollBack();
                jsonError(
                    'Entry blocked by campus security watchlist: ' . $watchlistEntry['reason'],
                    403,
                    'WATCHLIST_BLOCKED',
                    ['watchlist' => $watchlistEntry]
                );
            }

            $vehStmt = $pdo->prepare('SELECT id FROM vehicles WHERE UPPER(plate_number) = UPPER(?) LIMIT 1');
            $vehStmt->execute([$plate]);
            $vehRow = $vehStmt->fetch();
            $vehicleId = $vehRow ? (int) $vehRow['id'] : null;

            $refNumber = generateReferenceNumber();
            $entryTime = nowTimestamp();
            $paymentStatus = $passCategory === 'vip' ? 'exempt' : 'unpaid';
            $paymentMethod = $passCategory === 'vip' ? 'exempt' : 'cash';

            $ins = $pdo->prepare(
                'INSERT INTO parking_sessions
                 (reference_number, client_request_id, slot_id, vehicle_id, plate_number, vehicle_type_id, pass_category, sticker_number, vip_name, driver_name, attendant_id, entry_time, amount_due, payment_method, payment_status, status, notes)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?, ?, \'parked\', ?)'
            );
            $ins->execute([
                $refNumber,
                $clientRequestId !== '' ? $clientRequestId : null,
                $slotId, $vehicleId, $plate, $vehicleTypeId, $passCategory,
                $stickerNumber !== '' ? $stickerNumber : null,
                $vipName !== '' ? $vipName : null,
                $driverName, (int) $user['id'], $entryTime, $paymentMethod, $paymentStatus, $notes,
            ]);
            $sessionId = (int) $pdo->lastInsertId();

            $pdo->prepare('UPDATE parking_slots SET status = \'occupied\', current_session_id = ?, updated_at = ? WHERE id = ?')
                ->execute([$sessionId, $entryTime, $slotId]);
            if ($matchedResId !== null) {
                if ($matchedResSlotId === $slotId) {
                    $pdo->prepare('UPDATE bay_reservations SET status = \'fulfilled\' WHERE id = ?')
                        ->execute([$matchedResId]);
                } else {
                    $pdo->prepare('UPDATE bay_reservations SET status = \'cancelled\' WHERE id = ?')
                        ->execute([$matchedResId]);
                    if ($matchedResSlotId !== null) {
                        $pdo->prepare(
                            'UPDATE parking_slots SET status = \'available\', updated_at = ? WHERE id = ? AND status = \'reserved\' AND current_session_id IS NULL'
                        )->execute([$entryTime, $matchedResSlotId]);
                    }
                }
            }

            $pdo->commit();

            if ($watchlistEntry !== null) {
                $act = $watchlistEntry['severity'] === 'blocked' ? 'WATCHLIST_ADMIN_OVERRIDE' : 'WATCHLIST_ALERT_CHECKIN';
                recordAuditLog($pdo, $user, $act, $plate, "Ref {$refNumber} — {$watchlistEntry['reason']}");
            }

            $fetch = $pdo->prepare(sessionSelectBase() . ' WHERE ps.id = ? LIMIT 1');
            $fetch->execute([$sessionId]);
            $sessionOut = formatSessionRow($fetch->fetch());
            fireBarrierWebhook($pdo, 'gate.entry', [
                'referenceNumber' => $sessionOut['referenceNumber'],
                'plateNumber' => $sessionOut['plateNumber'],
                'slotCode' => $sessionOut['slotCode'],
            ]);
            jsonResponse([
                'message' => 'Vehicle checked in successfully.',
                'session' => $sessionOut,
                'watchlistAlert' => $watchlistEntry,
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
        $paymentMethod = (string) ($data['paymentMethod'] ?? 'cash');
        $lostTicket = (bool) ($data['lostTicket'] ?? false);
        $manualAdjustment = isset($data['manualAdjustment']) ? (float) $data['manualAdjustment'] : 0.0;
        $adjustmentReason = optionalString($data, 'adjustmentReason', 255);

        if (!isValidPaymentMethod($paymentMethod)) {
            jsonError('Invalid payment method.', 400, 'VALIDATION_ERROR');
        }
        if ($manualAdjustment !== 0.0) {
            if (!$isAdmin) {
                jsonError('Only administrators can apply manual fee adjustments or waivers.', 403, 'FORBIDDEN');
            }
            if ($adjustmentReason === '') {
                jsonError('An audit reason is required for manual fee adjustments.', 400, 'VALIDATION_ERROR', ['field' => 'adjustmentReason']);
            }
        }
        if ($lostTicket) {
            $campusSettings = getCampusSettings($pdo);
            $lostFee = (float) ($campusSettings['lostTicketFee'] ?? 50.0);
            $manualAdjustment = round($manualAdjustment + $lostFee, 2);
            $lostNote = sprintf('Lost entry claim stub penalty (+₱%.0f)', $lostFee);
            $adjustmentReason = $adjustmentReason !== '' ? "{$adjustmentReason}; {$lostNote}" : $lostNote;
        }

        if ($sessionId <= 0 && $slotId <= 0 && $lookup === '') {
            jsonError('Provide sessionId, slotId, or a reference/sticker/plate/VIP lookup value.', 400, 'VALIDATION_ERROR');
        }

        $pdo->beginTransaction();
        try {
            if ($sessionId > 0) {
                $find = $pdo->prepare(sessionSelectBase() . " WHERE ps.id = ? LIMIT 1{$forUpdate}");
                $find->execute([$sessionId]);
            } elseif ($slotId > 0) {
                $find = $pdo->prepare(sessionSelectBase() . " WHERE ps.slot_id = ? AND ps.status = 'parked' ORDER BY ps.id DESC LIMIT 1{$forUpdate}");
                $find->execute([$slotId]);
            } else {
                $find = $pdo->prepare(
                    sessionSelectBase() .
                    " WHERE ps.status = 'parked' AND (UPPER(ps.reference_number) = UPPER(?) OR UPPER(ps.plate_number) = UPPER(?) OR UPPER(COALESCE(ps.sticker_number, '')) = UPPER(?) OR LOWER(COALESCE(ps.vip_name, '')) LIKE LOWER(?))
                      ORDER BY ps.id DESC LIMIT 1{$forUpdate}"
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
                (float) $row['multiplier'],
                (int) ($row['grace_minutes'] ?? 0),
                $manualAdjustment
            );
            $isExempt = ($row['pass_category'] === 'vip' && $amountDue <= 0.0) || $amountDue <= 0.0;
            $paymentStatus = $isExempt ? 'exempt' : 'paid';
            $finalMethod = $isExempt ? 'exempt' : $paymentMethod;
            $receiptNumber = generateReceiptNumber();

            $pdo->prepare(
                'UPDATE parking_sessions
                 SET exit_time = ?, duration_minutes = ?, amount_due = ?, manual_adjustment = ?,
                     adjustment_reason = ?, payment_method = ?, payment_status = ?,
                     receipt_number = ?, status = \'completed\'
                 WHERE id = ?'
            )->execute([
                $exitTime, $durationMinutes, $amountDue, $manualAdjustment,
                $adjustmentReason, $finalMethod, $paymentStatus, $receiptNumber, (int) $row['id'],
            ]);

            $pdo->prepare('UPDATE parking_slots SET status = \'available\', current_session_id = NULL, updated_at = ? WHERE id = ?')
                ->execute([$exitTime, (int) $row['slot_id']]);

            $pdo->commit();

            if ($manualAdjustment !== 0.0 || $lostTicket) {
                $act = $lostTicket ? 'LOST_TICKET_SETTLED' : 'FEE_ADJUSTMENT';
                recordAuditLog($pdo, $user, $act, (string) $row['reference_number'], sprintf('Adj %.2f (%s)', $manualAdjustment, $adjustmentReason));
            }

            $completed = $pdo->prepare(sessionSelectBase() . ' WHERE ps.id = ? LIMIT 1');
            $completed->execute([(int) $row['id']]);
            $completedOut = formatSessionRow($completed->fetch());
            fireBarrierWebhook($pdo, 'gate.exit', [
                'referenceNumber' => $completedOut['referenceNumber'],
                'plateNumber' => $completedOut['plateNumber'],
                'slotCode' => $completedOut['slotCode'],
                'receiptNumber' => $completedOut['receiptNumber'],
            ]);
            jsonResponse([
                'message' => 'Vehicle timed out successfully.',
                'session' => $completedOut,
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
