<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/fee_calculator.php';
require_once __DIR__ . '/../lib/validators.php';

$passed = 0;
$failed = 0;

function assertEqual(mixed $actual, mixed $expected, string $label): void
{
    global $passed, $failed;
    if ($actual === $expected) {
        $passed++;
        return;
    }
    $failed++;
    fwrite(STDERR, sprintf("[FAIL] %s: expected %s, got %s\n", $label, var_export($expected, true), var_export($actual, true)));
}

// 1. Guest fee calculations + grace period + daily cap + multiplier
assertEqual(computeParkingFee(10, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15), 0.0, 'Guest within 15m grace pays 0.00');
assertEqual(computeParkingFee(15, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15), 0.0, 'Guest at exact 15m grace pays 0.00');
assertEqual(computeParkingFee(16, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15), 40.0, 'Guest 16m past grace pays base rate');
assertEqual(computeParkingFee(60, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15), 40.0, 'Guest exact 60 min pays base rate');
assertEqual(computeParkingFee(61, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15), 60.0, 'Guest 61 min bills 1 extra hour');
assertEqual(computeParkingFee(150, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15), 80.0, 'Guest 150 min bills 3 hours');
assertEqual(computeParkingFee(1440, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15), 220.0, 'Guest 24h capped at maxDaily');
assertEqual(computeParkingFee(120, 'guest', 40.0, 20.0, 220.0, 50, 1.5, 15), 90.0, 'Guest with 1.5x multiplier');

// 2. Manual adjustment & clamping
assertEqual(computeParkingFee(150, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15, -20.0), 60.0, 'Admin -20 PHP discount applied');
assertEqual(computeParkingFee(150, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15, -500.0), 0.0, 'Excess discount clamps at 0.00');
assertEqual(computeParkingFee(150, 'guest', 40.0, 20.0, 220.0, 50, 1.0, 15, 25.0), 105.0, 'Admin +25 PHP surcharge applied');

// 3. BCP Sticker discounts & VIP exemption
assertEqual(computeParkingFee(150, 'sticker', 40.0, 20.0, 220.0, 50, 1.0, 15), 40.0, 'Sticker 50% discount applied');
assertEqual(computeParkingFee(150, 'sticker', 5.0, 5.0, 20.0, 100, 1.0, 60), 0.0, 'Bicycle/e-bike 100% sticker discount free');
assertEqual(computeParkingFee(300, 'vip', 40.0, 20.0, 220.0, 50, 1.5, 15), 0.0, 'VIP stay exempt (0.00)');
assertEqual(computeParkingFee(300, 'vip', 40.0, 20.0, 220.0, 50, 1.5, 15, 50.0), 50.0, 'VIP Lost Ticket (+50) surcharge still billed honestly');

// 4. Duration, Reference & Official Receipt formats
assertEqual(calculateDurationMinutes('2026-12-30 08:00:00', '2026-12-30 08:00:10'), 1, 'Sub-minute clamps to 1 min');
assertEqual(calculateDurationMinutes('2026-12-30 08:00:00', '2026-12-30 10:30:00'), 150, '2.5 hours equals 150 mins');
$ref1 = generateReferenceNumber();
$rcpt1 = generateReceiptNumber();
assertEqual((bool) preg_match('/^BCP-\d{8}-[A-F0-9]{4}$/', $ref1), true, 'Reference matches BCP-YYYYMMDD-XXXX');
assertEqual((bool) preg_match('/^OR-\d{8}-[A-F0-9]{4}$/', $rcpt1), true, 'Receipt matches OR-YYYYMMDD-XXXX');

// 5. Input validators
assertEqual(normalizePlateNumber('  nga 4821 '), 'NGA-4821', 'Plate normalization trims and hyphenates');
assertEqual(isValidPlateNumber('NGA-4821'), true, 'Valid LTO plate accepted');
assertEqual(isValidPlateNumber('A!'), false, 'Invalid plate rejected');
assertEqual(isValidZone('bicycle_ebike'), true, 'Valid campus zone accepted');
assertEqual(isValidZone('highway_truck'), false, 'Invalid zone rejected');
assertEqual(isValidPaymentMethod('gcash'), true, 'GCash payment method accepted');
assertEqual(isValidPaymentMethod('crypto'), false, 'Unknown payment method rejected');

echo sprintf("PHP unit tests: %d passed, %d failed\n", $passed, $failed);
exit($failed > 0 ? 1 : 0);
