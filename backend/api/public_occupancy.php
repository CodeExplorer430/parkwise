<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/reservations_helper.php';
require_once __DIR__ . '/../lib/settings_helper.php';

bootstrapApi(['GET', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

try {
    $pdo = getDbConnection();
    expireStaleReservations($pdo);

    $settings = getCampusSettings($pdo);
    $dynamicZones = getDynamicZones($pdo);

    $rows = $pdo->query(
        'SELECT zone, status, COUNT(*) AS cnt
         FROM parking_slots
         GROUP BY zone, status
         ORDER BY zone ASC'
    )->fetchAll();

    $zoneMap = [];
    foreach ($dynamicZones as $dz) {
        $zoneMap[$dz['id']] = [
            'zone' => $dz['id'],
            'zoneName' => $dz['name'],
            'colorHex' => $dz['colorHex'],
            'vipOnly' => $dz['vipOnly'],
            'available' => 0,
            'occupied' => 0,
            'reserved' => 0,
            'maintenance' => 0,
            'total' => 0,
        ];
    }

    $totals = ['available' => 0, 'occupied' => 0, 'reserved' => 0, 'maintenance' => 0, 'total' => 0];
    foreach ($rows as $row) {
        $z = (string) $row['zone'];
        $status = (string) $row['status'];
        $cnt = (int) $row['cnt'];
        if (!isset($zoneMap[$z])) {
            $zoneMap[$z] = [
                'zone' => $z,
                'zoneName' => $z,
                'colorHex' => '#0B2A5B',
                'vipOnly' => false,
                'available' => 0,
                'occupied' => 0,
                'reserved' => 0,
                'maintenance' => 0,
                'total' => 0,
            ];
        }
        if (isset($zoneMap[$z][$status])) {
            $zoneMap[$z][$status] += $cnt;
            $totals[$status] += $cnt;
        }
        $zoneMap[$z]['total'] += $cnt;
        $totals['total'] += $cnt;
    }

    jsonResponse([
        'campus' => $settings['campusName'],
        'campusAddress' => $settings['campusAddress'],
        'kioskLowThreshold' => $settings['kioskLowThreshold'],
        'timestamp' => nowTimestamp(),
        'timezone' => 'Asia/Manila (PHT)',
        'totals' => $totals,
        'zones' => array_values($zoneMap),
    ]);
} catch (PDOException $e) {
    jsonError('Unable to load live campus occupancy.', 500, 'INTERNAL_ERROR');
}
