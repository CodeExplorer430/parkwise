<?php
declare(strict_types=1);

/**
 * Dynamic campus zones, operational settings, and optional hardware webhook helpers.
 */

function defaultCampusSettings(): array
{
    return [
        'campusName' => "Bestlink College of the Philippines — Millionaire's Village Campus",
        'campusAddress' => "Lot 762, cor. Topaz St. & Sapphire St., Millionaire's Village, Brgy. San Agustin, Novaliches, QC",
        'defaultHoldMinutes' => 30,
        'lostTicketFee' => 50.0,
        'kioskLowThreshold' => 5,
        'barrierWebhookUrl' => '',
    ];
}

function getCampusSettings(PDO $pdo): array
{
    $settings = defaultCampusSettings();
    try {
        $rows = $pdo->query('SELECT setting_key, setting_value FROM system_settings')->fetchAll();
        foreach ($rows as $row) {
            $k = (string) $row['setting_key'];
            $v = (string) $row['setting_value'];
            match ($k) {
                'campus_name' => $settings['campusName'] = $v !== '' ? $v : $settings['campusName'],
                'campus_address' => $settings['campusAddress'] = $v !== '' ? $v : $settings['campusAddress'],
                'default_hold_minutes' => $settings['defaultHoldMinutes'] = max(10, min(120, (int) $v)),
                'lost_ticket_fee' => $settings['lostTicketFee'] = round(max(0.0, min(2000.0, (float) $v)), 2),
                'kiosk_low_threshold' => $settings['kioskLowThreshold'] = max(1, min(50, (int) $v)),
                'barrier_webhook_url' => $settings['barrierWebhookUrl'] = trim($v),
                default => null,
            };
        }
    } catch (Throwable $e) {
        // Gracefully fall back to defaults if system_settings table is not yet migrated
    }
    return $settings;
}

function fallbackZoneCatalog(): array
{
    return [
        ['id' => 'bicycle_ebike', 'name' => 'Bicycle / E-Bike', 'description' => '', 'colorHex' => '#0F766E', 'allowedVehicleTypes' => ['bicycle_ebike'], 'vipOnly' => false, 'sortOrder' => 10],
        ['id' => 'motorcycle', 'name' => 'Motorcycle (2W)', 'description' => '', 'colorHex' => '#0B2A5B', 'allowedVehicleTypes' => ['motorcycle'], 'vipOnly' => false, 'sortOrder' => 20],
        ['id' => 'tricycle_etrike', 'name' => 'Tricycle / E-Trike', 'description' => '', 'colorHex' => '#B45309', 'allowedVehicleTypes' => ['tricycle_etrike'], 'vipOnly' => false, 'sortOrder' => 30],
        ['id' => 'car_suv', 'name' => 'Car / SUV (4W)', 'description' => '', 'colorHex' => '#1D4ED8', 'allowedVehicleTypes' => ['car_suv', 'van_service'], 'vipOnly' => false, 'sortOrder' => 40],
        ['id' => 'van_service', 'name' => 'Service Van', 'description' => '', 'colorHex' => '#4338CA', 'allowedVehicleTypes' => ['van_service'], 'vipOnly' => false, 'sortOrder' => 50],
        ['id' => 'vip', 'name' => 'VIP Bay', 'description' => '', 'colorHex' => '#A16207', 'allowedVehicleTypes' => ['car_suv', 'van_service'], 'vipOnly' => true, 'sortOrder' => 60],
        ['id' => 'pwd', 'name' => 'PWD Accessible', 'description' => '', 'colorHex' => '#0369A1', 'allowedVehicleTypes' => ['car_suv', 'tricycle_etrike'], 'vipOnly' => false, 'sortOrder' => 70],
    ];
}

function getDynamicZones(PDO $pdo): array
{
    try {
        $rows = $pdo->query(
            'SELECT id, name, description, color_hex, allowed_vehicle_types, vip_only, sort_order
             FROM parking_zones
             ORDER BY sort_order ASC, id ASC'
        )->fetchAll();
        if ($rows === []) {
            return fallbackZoneCatalog();
        }
        return array_map(static function (array $row): array {
            $allowedRaw = trim((string) ($row['allowed_vehicle_types'] ?? ''));
            $allowed = $allowedRaw !== ''
                ? array_values(array_filter(array_map('trim', explode(',', $allowedRaw))))
                : [];
            return [
                'id' => (string) $row['id'],
                'name' => (string) $row['name'],
                'description' => (string) ($row['description'] ?? ''),
                'colorHex' => (string) ($row['color_hex'] ?? '#0B2A5B'),
                'allowedVehicleTypes' => $allowed,
                'vipOnly' => (bool) ((int) ($row['vip_only'] ?? 0)),
                'sortOrder' => (int) ($row['sort_order'] ?? 10),
            ];
        }, $rows);
    } catch (Throwable $e) {
        return fallbackZoneCatalog();
    }
}

function findZoneById(PDO $pdo, string $zoneId): ?array
{
    foreach (getDynamicZones($pdo) as $z) {
        if ($z['id'] === $zoneId) {
            return $z;
        }
    }
    return null;
}

function isSafeWebhookUrl(string $url): bool
{
    if ($url === '') {
        return true;
    }
    $parts = parse_url($url);
    if (!is_array($parts)) {
        return false;
    }
    $scheme = strtolower((string) ($parts['scheme'] ?? ''));
    $host = strtolower((string) ($parts['host'] ?? ''));
    if (!in_array($scheme, ['http', 'https'], true) || $host === '') {
        return false;
    }
    // Block cloud metadata endpoints (AWS/GCP/Azure/Alibaba IMDS)
    if (in_array($host, ['169.254.169.254', 'metadata.google.internal', '100.100.100.200'], true)) {
        return false;
    }
    return true;
}

/**
 * Optional non-blocking gate boom-barrier relay trigger (no-op unless Admin configures barrierWebhookUrl).
 */
function fireBarrierWebhook(PDO $pdo, string $event, array $payload): void
{
    $settings = getCampusSettings($pdo);
    $url = trim((string) ($settings['barrierWebhookUrl'] ?? ''));
    if ($url === '' || !isSafeWebhookUrl($url) || !function_exists('curl_init')) {
        return;
    }
    $body = json_encode([
        'event' => $event,
        'timestamp' => nowTimestamp(),
        'payload' => $payload,
    ], JSON_UNESCAPED_SLASHES);
    if ($body === false) {
        return;
    }
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT_MS, 600);
    curl_setopt($ch, CURLOPT_TIMEOUT_MS, 1000);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json', 'User-Agent: ParkWise-BCP-Gate/1.0']);
    @curl_exec($ch);
    $ch = null;
}
