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

// 1. Guest fee calculations (base + extra hourly + daily cap + multiplier)
assertEqual(computeParkingFee(1, 'guest', 40.0, 20.0, 250.0, 50, 1.0), 40.0, 'Guest 1 min pays base rate');
assertEqual(computeParkingFee(60, 'guest', 40.0, 20.0, 250.0, 50, 1.0), 40.0, 'Guest exact 60 min pays base rate');
assertEqual(computeParkingFee(61, 'guest', 40.0, 20.0, 250.0, 50, 1.0), 60.0, 'Guest 61 min bills 1 extra hour');
assertEqual(computeParkingFee(150, 'guest', 40.0, 20.0, 250.0, 50, 1.0), 80.0, 'Guest 150 min bills 3 hours total');
assertEqual(computeParkingFee(1440, 'guest', 40.0, 20.0, 250.0, 50, 1.0), 250.0, 'Guest 24h capped at maxDaily');
assertEqual(computeParkingFee(120, 'guest', 40.0, 20.0, 250.0, 50, 1.5), 90.0, 'Guest with 1.5x multiplier');

// 2. BCP Sticker pass discounts
assertEqual(computeParkingFee(150, 'sticker', 40.0, 20.0, 250.0, 50, 1.0), 40.0, 'Sticker 50% discount applied');
assertEqual(computeParkingFee(150, 'sticker', 40.0, 20.0, 250.0, 100, 1.0), 0.0, 'Sticker 100% discount yields 0');
assertEqual(computeParkingFee(150, 'sticker', 40.0, 20.0, 250.0, 0, 1.0), 80.0, 'Sticker 0% discount charges full rate');

// 3. VIP exemption
assertEqual(computeParkingFee(300, 'vip', 40.0, 20.0, 250.0, 50, 1.5), 0.0, 'VIP always exempt (0.00)');

// 4. Duration helper boundaries
assertEqual(calculateDurationMinutes('2026-12-30 08:00:00', '2026-12-30 08:00:10'), 1, 'Sub-minute clamps to 1 min');
assertEqual(calculateDurationMinutes('2026-12-30 08:00:00', '2026-12-30 10:30:00'), 150, '2.5 hours equals 150 mins');

// 5. Reference number format
$ref1 = generateReferenceNumber();
$ref2 = generateReferenceNumber();
assertEqual((bool) preg_match('/^BCP-\d{8}-[A-F0-9]{4}$/', $ref1), true, 'Reference number matches BCP-YYYYMMDD-XXXX');
assertEqual($ref1 !== $ref2, true, 'Generated reference numbers are distinct');

// 6. Input validators
assertEqual(normalizePlateNumber('  abc 1234 '), 'ABC-1234', 'Plate normalization trims and hyphenates');
assertEqual(isValidPlateNumber('ABC-1234'), true, 'Valid plate accepted');
assertEqual(isValidPlateNumber('A!'), false, 'Invalid plate rejected');
assertEqual(isValidEmail('student@bcp.edu.ph'), true, 'Valid email accepted');
assertEqual(isValidEmail('not-an-email'), false, 'Malformed email rejected');
assertEqual(isValidPassCategory('sticker'), true, 'Valid pass category accepted');
assertEqual(isValidPassCategory('invalid'), false, 'Invalid pass category rejected');

echo sprintf("PHP unit tests: %d passed, %d failed\n", $passed, $failed);
exit($failed > 0 ? 1 : 0);
