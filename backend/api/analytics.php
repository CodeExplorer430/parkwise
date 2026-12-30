<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/reservations_helper.php';

bootstrapApi(['GET', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

requireRole(['admin', 'attendant']);

$period = (string) ($_GET['period'] ?? 'weekly');
if (!in_array($period, ['daily', 'weekly', 'monthly'], true)) {
    $period = 'weekly';
}
$daysBack = match ($period) {
    'daily' => 1,
    'monthly' => 30,
    default => 7,
};

try {
    $pdo = getDbConnection();
    expireStaleReservations($pdo);

    // 1. Slot & zone occupancy counts
    $slotRows = $pdo->query('SELECT id, slot_code, zone, status FROM parking_slots')->fetchAll();
    $totalSlots = count($slotRows);
    $occupiedSlots = 0;
    $availableSlots = 0;
    $zoneMap = [];
    foreach ($slotRows as $row) {
        $zone = (string) $row['zone'];
        if (!isset($zoneMap[$zone])) {
            $zoneMap[$zone] = ['zone' => $zone, 'total' => 0, 'occupied' => 0, 'available' => 0, 'occupancyRate' => 0.0];
        }
        $zoneMap[$zone]['total']++;
        if ($row['status'] === 'occupied') {
            $occupiedSlots++;
            $zoneMap[$zone]['occupied']++;
        } elseif ($row['status'] === 'available') {
            $availableSlots++;
            $zoneMap[$zone]['available']++;
        }
    }
    foreach ($zoneMap as &$z) {
        $z['occupancyRate'] = $z['total'] > 0 ? round(($z['occupied'] / $z['total']) * 100, 1) : 0.0;
    }
    unset($z);
    $occupancyRate = $totalSlots > 0 ? round(($occupiedSlots / $totalSlots) * 100, 1) : 0.0;

    // 2. Bounded SQL aggregates & period-scoped session scan (prevents full-table memory growth)
    $todayStr = date('Y-m-d');
    $startDateStr = date('Y-m-d', strtotime('-' . ($daysBack - 1) . ' days'));
    $cutoffStr = $startDateStr . ' 00:00:00';
    $cutoffTs = strtotime($cutoffStr);

    $kpiRow = $pdo->query(
        'SELECT COUNT(*) AS total_sessions,
                SUM(CASE WHEN status = \'parked\' THEN 1 ELSE 0 END) AS active_vehicles,
                AVG(CASE WHEN status = \'completed\' THEN duration_minutes ELSE NULL END) AS avg_mins
         FROM parking_sessions'
    )->fetch() ?: [];
    $totalSessionsAll = (int) ($kpiRow['total_sessions'] ?? 0);
    $activeVehicles = (int) ($kpiRow['active_vehicles'] ?? 0);
    $avgDurationHours = $kpiRow['avg_mins'] !== null ? round(((float) $kpiRow['avg_mins']) / 60, 1) : 0.0;

    $passCounts = ['guest' => 0, 'sticker' => 0, 'vip' => 0];
    foreach ($pdo->query('SELECT pass_category, COUNT(*) AS cnt FROM parking_sessions GROUP BY pass_category')->fetchAll() as $pc) {
        $cat = (string) $pc['pass_category'];
        if (isset($passCounts[$cat])) {
            $passCounts[$cat] = (int) $pc['cnt'];
        }
    }

    $topBays = array_map(
        static fn (array $r): array => ['slotCode' => (string) $r['slot_code'], 'sessions' => (int) $r['cnt']],
        $pdo->query(
            'SELECT s.slot_code, COUNT(*) AS cnt
             FROM parking_sessions ps
             JOIN parking_slots s ON s.id = ps.slot_id
             GROUP BY s.slot_code
             ORDER BY cnt DESC
             LIMIT 8'
        )->fetchAll()
    );

    $sessionStmt = $pdo->prepare(
        'SELECT ps.entry_time, ps.exit_time, ps.amount_due, ps.manual_adjustment,
                ps.status, ps.payment_method, ps.payment_status
         FROM parking_sessions ps
         WHERE ps.status = \'parked\' OR ps.entry_time >= ? OR ps.exit_time >= ?'
    );
    $sessionStmt->execute([$cutoffStr, $cutoffStr]);
    $sessions = $sessionStmt->fetchAll();

    $todayRevenue = 0.0;
    $periodRevenue = 0.0;
    $paymentBreakdown = [
        'cash' => 0.0,
        'gcash' => 0.0,
        'maya' => 0.0,
        'exemptCount' => 0,
        'adjustmentsTotal' => 0.0,
        'completedCount' => 0,
    ];

    $seriesMap = [];
    for ($i = $daysBack - 1; $i >= 0; $i--) {
        $ts = strtotime("-{$i} days");
        $dateKey = date('Y-m-d', $ts);
        $seriesMap[$dateKey] = [
            'date' => $daysBack <= 7 ? date('D', $ts) : date('M j', $ts),
            'fullDate' => $dateKey,
            'revenue' => 0.0,
            'sessions' => 0,
        ];
    }

    $hourBuckets = [
        '06:00' => 0, '09:00' => 0, '12:00' => 0,
        '15:00' => 0, '18:00' => 0, '21:00' => 0,
    ];

    foreach ($sessions as $s) {
        $entryTs = strtotime((string) $s['entry_time']);
        if ($entryTs !== false && $entryTs >= $cutoffTs) {
            $entryDate = date('Y-m-d', $entryTs);
            if (isset($seriesMap[$entryDate])) {
                $seriesMap[$entryDate]['sessions']++;
            }
            $hour = (int) date('G', $entryTs);
            if ($hour < 9) {
                $hourBuckets['06:00']++;
            } elseif ($hour < 12) {
                $hourBuckets['09:00']++;
            } elseif ($hour < 15) {
                $hourBuckets['12:00']++;
            } elseif ($hour < 18) {
                $hourBuckets['15:00']++;
            } elseif ($hour < 21) {
                $hourBuckets['18:00']++;
            } else {
                $hourBuckets['21:00']++;
            }
        }

        if ($s['status'] === 'completed' && $s['exit_time'] !== null) {
            $exitTs = strtotime((string) $s['exit_time']);
            if ($exitTs !== false) {
                $exitDate = date('Y-m-d', $exitTs);
                $amt = (float) $s['amount_due'];
                if ($exitDate === $todayStr) {
                    $todayRevenue += $amt;
                }
                if ($exitTs >= $cutoffTs) {
                    $periodRevenue += $amt;
                    $paymentBreakdown['completedCount']++;
                    $paymentBreakdown['adjustmentsTotal'] = round(
                        $paymentBreakdown['adjustmentsTotal'] + (float) ($s['manual_adjustment'] ?? 0.0),
                        2
                    );
                    $pm = (string) ($s['payment_method'] ?? 'cash');
                    if ($pm === 'exempt' || (string) ($s['payment_status'] ?? '') === 'exempt') {
                        $paymentBreakdown['exemptCount']++;
                    } elseif (isset($paymentBreakdown[$pm])) {
                        $paymentBreakdown[$pm] = round($paymentBreakdown[$pm] + $amt, 2);
                    }
                }
                if (isset($seriesMap[$exitDate])) {
                    $seriesMap[$exitDate]['revenue'] = round($seriesMap[$exitDate]['revenue'] + $amt, 2);
                }
            }
        }
    }

    $hourlyUsage = [];
    foreach ($hourBuckets as $label => $count) {
        $hourlyUsage[] = ['hour' => $label, 'usage' => $count];
    }

    jsonResponse([
        'period' => $period,
        'kpis' => [
            'activeVehicles' => $activeVehicles,
            'availableSlots' => $availableSlots,
            'occupiedSlots' => $occupiedSlots,
            'totalSlots' => $totalSlots,
            'occupancyRate' => $occupancyRate,
            'todayRevenue' => round($todayRevenue, 2),
            'periodRevenue' => round($periodRevenue, 2),
            'avgDurationHours' => $avgDurationHours,
            'totalSessions' => $totalSessionsAll,
        ],
        'weeklyRevenue' => array_values($seriesMap),
        'hourlyUsage' => $hourlyUsage,
        'passDistribution' => [
            ['name' => 'Guest (No Sticker)', 'key' => 'guest', 'value' => $passCounts['guest']],
            ['name' => 'With BCP Sticker', 'key' => 'sticker', 'value' => $passCounts['sticker']],
            ['name' => 'VIP Pass', 'key' => 'vip', 'value' => $passCounts['vip']],
        ],
        'zoneOccupancy' => array_values($zoneMap),
        'topBays' => $topBays,
        'paymentBreakdown' => $paymentBreakdown,
    ]);
} catch (PDOException $e) {
    jsonError('Failed to compute campus analytics.', 500, 'INTERNAL_ERROR');
}
