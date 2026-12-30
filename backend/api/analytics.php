<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

bootstrapApi(['GET', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

requireRole(['admin', 'attendant']);

try {
    $pdo = getDbConnection();

    // 1. Slot occupancy counts
    $slotRows = $pdo->query('SELECT status FROM parking_slots')->fetchAll();
    $totalSlots = count($slotRows);
    $occupiedSlots = 0;
    $availableSlots = 0;
    foreach ($slotRows as $row) {
        if ($row['status'] === 'occupied') {
            $occupiedSlots++;
        } elseif ($row['status'] === 'available') {
            $availableSlots++;
        }
    }
    $occupancyRate = $totalSlots > 0 ? round(($occupiedSlots / $totalSlots) * 100, 1) : 0.0;

    // 2. Session aggregations in PHP for 100% parity between MySQL, MariaDB, and SQLite
    $sessions = $pdo->query(
        'SELECT pass_category, entry_time, exit_time, duration_minutes, amount_due, status
         FROM parking_sessions'
    )->fetchAll();

    $todayStr = date('Y-m-d');
    $todayRevenue = 0.0;
    $totalCompletedDuration = 0;
    $completedCount = 0;
    $activeVehicles = 0;

    // Prepare last 7 days buckets
    $weeklyMap = [];
    for ($i = 6; $i >= 0; $i--) {
        $ts = strtotime("-{$i} days");
        $dateKey = date('Y-m-d', $ts);
        $weeklyMap[$dateKey] = [
            'date' => date('D', $ts),
            'fullDate' => $dateKey,
            'revenue' => 0.0,
            'sessions' => 0,
        ];
    }

    // Prepare 4-hour buckets for campus operating hours
    $hourBuckets = [
        '06:00' => 0,
        '09:00' => 0,
        '12:00' => 0,
        '15:00' => 0,
        '18:00' => 0,
        '21:00' => 0,
    ];

    $passCounts = [
        'guest' => 0,
        'sticker' => 0,
        'vip' => 0,
    ];

    foreach ($sessions as $s) {
        $cat = (string) $s['pass_category'];
        if (isset($passCounts[$cat])) {
            $passCounts[$cat]++;
        }

        if ($s['status'] === 'parked') {
            $activeVehicles++;
        } else {
            $completedCount++;
            $totalCompletedDuration += (int) ($s['duration_minutes'] ?? 0);
        }

        $entryTs = strtotime((string) $s['entry_time']);
        if ($entryTs !== false) {
            $entryDate = date('Y-m-d', $entryTs);
            if (isset($weeklyMap[$entryDate])) {
                $weeklyMap[$entryDate]['sessions']++;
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
                if (isset($weeklyMap[$exitDate])) {
                    $weeklyMap[$exitDate]['revenue'] = round($weeklyMap[$exitDate]['revenue'] + $amt, 2);
                }
            }
        }
    }

    $avgDurationHours = $completedCount > 0 ? round(($totalCompletedDuration / $completedCount) / 60, 1) : 0.0;

    $hourlyUsage = [];
    foreach ($hourBuckets as $label => $count) {
        $hourlyUsage[] = ['hour' => $label, 'usage' => $count];
    }

    $passDistribution = [
        ['name' => 'Guest (No Sticker)', 'key' => 'guest', 'value' => $passCounts['guest']],
        ['name' => 'With BCP Sticker', 'key' => 'sticker', 'value' => $passCounts['sticker']],
        ['name' => 'VIP Pass', 'key' => 'vip', 'value' => $passCounts['vip']],
    ];

    jsonResponse([
        'kpis' => [
            'activeVehicles' => $activeVehicles,
            'availableSlots' => $availableSlots,
            'occupiedSlots' => $occupiedSlots,
            'totalSlots' => $totalSlots,
            'occupancyRate' => $occupancyRate,
            'todayRevenue' => round($todayRevenue, 2),
            'avgDurationHours' => $avgDurationHours,
            'totalSessions' => count($sessions),
        ],
        'weeklyRevenue' => array_values($weeklyMap),
        'hourlyUsage' => $hourlyUsage,
        'passDistribution' => $passDistribution,
    ]);
} catch (PDOException $e) {
    jsonError('Failed to compute campus analytics.', 500, 'INTERNAL_ERROR');
}
