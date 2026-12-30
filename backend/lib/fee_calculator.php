<?php
declare(strict_types=1);

/**
 * Pure BCP campus parking fee calculation, grace-period handling, and ticket/receipt generators.
 */

function calculateDurationMinutes(string $entryTime, ?string $exitTime = null): int
{
    $entryTs = strtotime($entryTime);
    $exitTs = $exitTime !== null ? strtotime($exitTime) : time();
    if ($entryTs === false || $exitTs === false) {
        return 1;
    }
    $diffSeconds = max(60, $exitTs - $entryTs);
    return (int) ceil($diffSeconds / 60);
}

/**
 * Computes parking fee in Philippine Pesos (PHP) for BCP Millionaire's Village Campus.
 *
 * Rules (ADR-004 & ADR-006):
 * - VIP pass: exempt (0.00 PHP).
 * - Grace period: durations <= graceMinutes incur 0.00 PHP (free drop-off / grace window).
 * - Guest pass: baseRate + max(0, ceil(durationMinutes / 60) - 1) * hourlyRate,
 *   multiplied by parkingMultiplier, capped at maxDaily.
 * - Sticker pass: standard fee reduced by stickerDiscountPct (0..100%).
 * - Manual adjustment: admin discount (negative) or surcharge (positive), clamped >= 0.00.
 */
function computeParkingFee(
    int $durationMinutes,
    string $passCategory,
    float $baseRate,
    float $hourlyRate,
    float $maxDaily,
    int $stickerDiscountPct = 50,
    float $parkingMultiplier = 1.0,
    int $graceMinutes = 0,
    float $manualAdjustment = 0.0
): float {
    if ($passCategory === 'vip') {
        return round(max(0.0, $manualAdjustment), 2);
    }

    $safeMinutes = max(1, $durationMinutes);
    if ($graceMinutes > 0 && $safeMinutes <= $graceMinutes) {
        return round(max(0.0, $manualAdjustment), 2);
    }

    $billedHours = (int) ceil($safeMinutes / 60);
    $extraHours = max(0, $billedHours - 1);

    $rawFee = ($baseRate + ($extraHours * $hourlyRate)) * max(0.1, $parkingMultiplier);
    $cappedFee = $maxDaily > 0 ? min($rawFee, $maxDaily) : $rawFee;

    if ($passCategory === 'sticker') {
        $discount = max(0, min(100, $stickerDiscountPct));
        $cappedFee = $cappedFee * (1.0 - ($discount / 100.0));
    }

    return round(max(0.0, $cappedFee + $manualAdjustment), 2);
}

function generateReferenceNumber(): string
{
    $datePart = date('Ymd');
    $randPart = strtoupper(bin2hex(random_bytes(2)));
    return sprintf('BCP-%s-%s', $datePart, $randPart);
}

function generateReceiptNumber(): string
{
    $datePart = date('Ymd');
    $randPart = strtoupper(bin2hex(random_bytes(2)));
    return sprintf('OR-%s-%s', $datePart, $randPart);
}
