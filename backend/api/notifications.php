<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/fee_calculator.php';
require_once __DIR__ . '/../lib/reservations_helper.php';

bootstrapApi(['GET', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

$user = requireAuth();
$isStaff = in_array($user['role'], ['admin', 'attendant'], true);

try {
    $pdo = getDbConnection();
    expireStaleReservations($pdo);
    $alerts = [];

    // 1. Overstay alerts for active parked sessions exceeding vehicle_type overstay threshold
    $activeSql = 'SELECT ps.id, ps.reference_number, ps.plate_number, ps.entry_time, ps.driver_name,
                         s.slot_code, s.zone, vt.name AS vehicle_type_name, vt.overstay_threshold_minutes
                  FROM parking_sessions ps
                  JOIN parking_slots s ON s.id = ps.slot_id
                  JOIN vehicle_types vt ON vt.id = ps.vehicle_type_id
                  WHERE ps.status = \'parked\'';
    $activeParams = [];
    if (!$isStaff) {
        $activeSql .= ' AND ps.vehicle_id IN (SELECT id FROM vehicles WHERE user_id = ?)';
        $activeParams[] = (int) $user['id'];
    }
    $activeStmt = $pdo->prepare($activeSql);
    $activeStmt->execute($activeParams);

    foreach ($activeStmt->fetchAll() as $row) {
        $elapsed = calculateDurationMinutes((string) $row['entry_time']);
        $threshold = (int) ($row['overstay_threshold_minutes'] ?? 240);
        if ($elapsed > $threshold) {
            $alerts[] = [
                'id' => 'overstay-' . $row['id'],
                'type' => 'overstay',
                'severity' => 'high',
                'title' => sprintf('Overstay Alert: %s at Bay %s', $row['plate_number'], $row['slot_code']),
                'message' => sprintf(
                    'Parked %d mins (exceeds %d-min threshold). Ref %s.',
                    $elapsed,
                    $threshold,
                    $row['reference_number']
                ),
                'timestamp' => (string) $row['entry_time'],
                'referenceNumber' => (string) $row['reference_number'],
            ];
        }
    }

    // 2. Near-full zone capacity alerts (>= 85% occupied) for staff
    if ($isStaff) {
        $zoneRows = $pdo->query('SELECT zone, status FROM parking_slots')->fetchAll();
        $zoneTotals = [];
        $zoneOcc = [];
        foreach ($zoneRows as $z) {
            $zone = (string) $z['zone'];
            $zoneTotals[$zone] = ($zoneTotals[$zone] ?? 0) + 1;
            if ($z['status'] === 'occupied') {
                $zoneOcc[$zone] = ($zoneOcc[$zone] ?? 0) + 1;
            }
        }
        $zoneLabels = [
            'bicycle_ebike' => 'Bicycle / E-Bike',
            'motorcycle' => 'Motorcycle (2W)',
            'tricycle_etrike' => 'Tricycle / E-Trike',
            'car_suv' => 'Car / SUV (4W)',
            'van_service' => 'Service Van',
            'vip' => 'VIP Bay',
            'pwd' => 'PWD Accessible',
        ];
        foreach ($zoneTotals as $zone => $total) {
            $occ = $zoneOcc[$zone] ?? 0;
            $pct = $total > 0 ? ($occ / $total) * 100 : 0;
            if ($pct >= 85.0) {
                $label = $zoneLabels[$zone] ?? $zone;
                $alerts[] = [
                    'id' => 'capacity-' . $zone,
                    'type' => 'capacity',
                    'severity' => 'medium',
                    'title' => sprintf('Zone Near Capacity: %s', $label),
                    'message' => sprintf('%d of %d bays occupied (%.0f%%).', $occ, $total, $pct),
                    'timestamp' => nowTimestamp(),
                    'referenceNumber' => null,
                ];
            }
        }
    }

    // 3. Recent gate activity feed (last 6 events)
    $feedSql = 'SELECT ps.id, ps.reference_number, ps.plate_number, ps.status, ps.entry_time, ps.exit_time,
                       ps.amount_due, s.slot_code
                FROM parking_sessions ps
                JOIN parking_slots s ON s.id = ps.slot_id';
    $feedParams = [];
    if (!$isStaff) {
        $feedSql .= ' WHERE ps.vehicle_id IN (SELECT id FROM vehicles WHERE user_id = ?)';
        $feedParams[] = (int) $user['id'];
    }
    $feedSql .= ' ORDER BY COALESCE(ps.exit_time, ps.entry_time) DESC LIMIT 6';
    $feedStmt = $pdo->prepare($feedSql);
    $feedStmt->execute($feedParams);

    $recentActivity = [];
    foreach ($feedStmt->fetchAll() as $row) {
        $isCompleted = $row['status'] === 'completed';
        $recentActivity[] = [
            'id' => 'activity-' . $row['id'],
            'type' => $isCompleted ? 'exit' : 'entry',
            'severity' => 'info',
            'title' => sprintf(
                '%s %s (Bay %s)',
                $row['plate_number'],
                $isCompleted ? 'checked out' : 'checked in',
                $row['slot_code']
            ),
            'message' => $isCompleted
                ? sprintf('Ref %s • Settled ₱%.2f', $row['reference_number'], (float) $row['amount_due'])
                : sprintf('Ref %s • Currently parked', $row['reference_number']),
            'timestamp' => (string) ($row['exit_time'] ?? $row['entry_time']),
            'referenceNumber' => (string) $row['reference_number'],
        ];
    }

    jsonResponse([
        'unreadCount' => count($alerts),
        'alerts' => $alerts,
        'recentActivity' => $recentActivity,
    ]);
} catch (PDOException $e) {
    jsonError('Failed to load notifications.', 500, 'INTERNAL_ERROR');
}
