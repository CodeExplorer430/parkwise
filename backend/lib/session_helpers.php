<?php
declare(strict_types=1);

require_once __DIR__ . '/settings_helper.php';

/**
 * Shared formatting and DB-driven zone-routing helpers for parking_sessions & reservations endpoints.
 */
function preferredZonesForVehicle(string $vehicleTypeId, string $passCategory, ?PDO $pdo = null): array
{
    if ($pdo !== null) {
        $zones = getDynamicZones($pdo);
        $vipMatches = [];
        $primaryMatches = [];
        $secondaryMatches = [];

        foreach ($zones as $z) {
            $allowed = $z['allowedVehicleTypes'] ?? [];
            $isVipZone = (bool) ($z['vipOnly'] ?? false);
            if ($passCategory === 'vip') {
                if ($isVipZone && ($allowed === [] || in_array($vehicleTypeId, $allowed, true))) {
                    $vipMatches[] = $z['id'];
                } elseif (!$isVipZone && in_array($vehicleTypeId, $allowed, true)) {
                    $secondaryMatches[] = $z['id'];
                }
            } else {
                if ($isVipZone) {
                    continue;
                }
                if (in_array($vehicleTypeId, $allowed, true)) {
                    if ($z['id'] === $vehicleTypeId) {
                        $primaryMatches[] = $z['id'];
                    } else {
                        $secondaryMatches[] = $z['id'];
                    }
                }
            }
        }

        $ordered = array_values(array_unique(array_merge($vipMatches, $primaryMatches, $secondaryMatches)));
        if ($ordered !== []) {
            return $ordered;
        }
    }

    if ($passCategory === 'vip') {
        return ['vip', 'car_suv'];
    }
    return match ($vehicleTypeId) {
        'bicycle_ebike' => ['bicycle_ebike'],
        'motorcycle' => ['motorcycle'],
        'tricycle_etrike' => ['tricycle_etrike', 'pwd'],
        'van_service' => ['van_service', 'car_suv'],
        default => ['car_suv', 'pwd'],
    };
}

function formatSessionRow(array $row): array
{
    $isParked = $row['status'] === 'parked';
    $durationMinutes = $isParked
        ? calculateDurationMinutes((string) $row['entry_time'])
        : (int) ($row['duration_minutes'] ?? 0);
    $graceMinutes = (int) ($row['grace_minutes'] ?? 0);
    $overstayThreshold = (int) ($row['overstay_threshold_minutes'] ?? 240);

    $amountDue = $isParked
        ? computeParkingFee(
            $durationMinutes,
            (string) $row['pass_category'],
            (float) $row['base_rate'],
            (float) $row['hourly_rate'],
            (float) $row['max_daily'],
            (int) $row['sticker_discount_pct'],
            (float) $row['multiplier'],
            $graceMinutes
        )
        : (float) $row['amount_due'];

    return [
        'id' => (int) $row['id'],
        'referenceNumber' => (string) $row['reference_number'],
        'receiptNumber' => $row['receipt_number'] !== null ? (string) $row['receipt_number'] : null,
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
        'graceMinutes' => $graceMinutes,
        'isOverstay' => $isParked && $durationMinutes > $overstayThreshold,
        'amountDue' => $amountDue,
        'manualAdjustment' => (float) ($row['manual_adjustment'] ?? 0.0),
        'adjustmentReason' => (string) ($row['adjustment_reason'] ?? ''),
        'paymentMethod' => (string) ($row['payment_method'] ?? 'cash'),
        'paymentStatus' => (string) $row['payment_status'],
        'status' => (string) $row['status'],
        'notes' => (string) ($row['notes'] ?? ''),
    ];
}

function sessionSelectBase(): string
{
    return 'SELECT ps.*, s.slot_code, s.zone, pt.multiplier,
                   vt.name AS vehicle_type_name, vt.base_rate, vt.hourly_rate, vt.max_daily,
                   vt.sticker_discount_pct, vt.grace_minutes, vt.overstay_threshold_minutes
            FROM parking_sessions ps
            JOIN parking_slots s ON s.id = ps.slot_id
            JOIN parking_types pt ON pt.id = s.parking_type_id
            JOIN vehicle_types vt ON vt.id = ps.vehicle_type_id';
}
