<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/reservations_helper.php';

bootstrapApi(['GET', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

try {
    $pdo = getDbConnection();
    expireStaleReservations($pdo);

    $rows = $pdo->query(
        'SELECT zone, status, COUNT(*) AS cnt
         FROM parking_slots
         GROUP BY zone, status
         ORDER BY zone ASC'
    )->fetchAll();

    $zoneOrder = ['motorcycle', 'car_suv', 'bicycle_ebike', 'tricycle_etrike', 'van_service', 'vip', 'pwd'];
    $zoneMap = [];
    foreach ($zoneOrder as $z) {
        $zoneMap[$z] = [
            'zone' => $z,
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
            $zoneMap[$z] = ['zone' => $z, 'available' => 0, 'occupied' => 0, 'reserved' => 0, 'maintenance' => 0, 'total' => 0];
        }
        if (isset($zoneMap[$z][$status])) {
            $zoneMap[$z][$status] += $cnt;
            $totals[$status] += $cnt;
        }
        $zoneMap[$z]['total'] += $cnt;
        $totals['total'] += $cnt;
    }

    jsonResponse([
        'campus' => "Bestlink College of the Philippines — Millionaire's Village Campus",
        'timestamp' => nowTimestamp(),
        'timezone' => 'Asia/Manila (PHT)',
        'totals' => $totals,
        'zones' => array_values($zoneMap),
    ]);
} catch (PDOException $e) {
    jsonError('Unable to load live campus occupancy.', 500, 'INTERNAL_ERROR');
}
