<?php
declare(strict_types=1);

/**
 * Input validation helpers for ParkWise REST endpoints.
 */

const VALID_PASS_CATEGORIES = ['guest', 'sticker', 'vip'];
const VALID_SLOT_ZONES = ['bicycle_ebike', 'motorcycle', 'tricycle_etrike', 'car_suv', 'van_service', 'vip', 'pwd'];
const VALID_SLOT_STATUSES = ['available', 'occupied', 'reserved', 'maintenance'];
const VALID_PAYMENT_METHODS = ['cash', 'gcash', 'maya', 'exempt'];
const VALID_USER_ROLES = ['admin', 'attendant', 'customer'];
const VALID_WATCHLIST_SEVERITIES = ['notice', 'warning', 'blocked'];

/**
 * Strictly validates a base64 image data URI (JPEG/PNG/WebP, <= 150 KB, 16..512px)
 * so user avatars can persist in DB with zero webroot file-upload RCE surface.
 */
function validateAvatarDataUrl(mixed $value): ?string
{
    if ($value === null) {
        return null;
    }
    $raw = trim((string) $value);
    if ($raw === '') {
        return null;
    }
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $raw, $m)) {
        jsonError('Profile photo must be a valid JPEG, PNG, or WebP image.', 400, 'VALIDATION_ERROR', ['field' => 'avatarUrl']);
    }
    $decoded = base64_decode($m[2], true);
    if ($decoded === false || strlen($decoded) === 0 || strlen($decoded) > 153600) {
        jsonError('Profile photo exceeds the 150 KB compressed limit.', 400, 'VALIDATION_ERROR', ['field' => 'avatarUrl']);
    }
    $info = @getimagesizefromstring($decoded);
    if ($info === false) {
        jsonError('Uploaded profile photo is corrupted or not a valid image.', 400, 'VALIDATION_ERROR', ['field' => 'avatarUrl']);
    }
    $width = (int) ($info[0] ?? 0);
    $height = (int) ($info[1] ?? 0);
    $mime = (string) ($info['mime'] ?? '');
    if (
        !in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)
        || $width < 16 || $height < 16 || $width > 512 || $height > 512
    ) {
        jsonError('Profile photo dimensions must be between 16x16 and 512x512 pixels.', 400, 'VALIDATION_ERROR', ['field' => 'avatarUrl']);
    }
    return $raw;
}

function normalizePlateNumber(string $plate): string
{
    $cleaned = strtoupper(trim($plate));
    return preg_replace('/\s+/', '-', $cleaned) ?? $cleaned;
}

function isValidPlateNumber(string $plate): bool
{
    return (bool) preg_match('/^[A-Z0-9-]{3,20}$/', $plate);
}

function isValidEmail(string $email): bool
{
    return filter_var(trim($email), FILTER_VALIDATE_EMAIL) !== false;
}

function isValidPassCategory(string $category): bool
{
    return in_array($category, VALID_PASS_CATEGORIES, true);
}

function isValidZone(string $zone): bool
{
    return in_array($zone, VALID_SLOT_ZONES, true);
}

function isValidSlotStatus(string $status): bool
{
    return in_array($status, VALID_SLOT_STATUSES, true);
}

function isValidPaymentMethod(string $method): bool
{
    return in_array($method, VALID_PAYMENT_METHODS, true);
}

function requiredString(array $data, string $key, string $label, int $minLen = 1, int $maxLen = 160): string
{
    $value = trim((string) ($data[$key] ?? ''));
    $len = mb_strlen($value);
    if ($len < $minLen || $len > $maxLen) {
        jsonError(
            sprintf('%s must be between %d and %d characters.', $label, $minLen, $maxLen),
            400,
            'VALIDATION_ERROR',
            ['field' => $key]
        );
    }
    return $value;
}

function optionalString(array $data, string $key, int $maxLen = 255): string
{
    $value = trim((string) ($data[$key] ?? ''));
    if (mb_strlen($value) > $maxLen) {
        jsonError(
            sprintf('Field %s exceeds maximum length of %d characters.', $key, $maxLen),
            400,
            'VALIDATION_ERROR',
            ['field' => $key]
        );
    }
    return $value;
}

function positiveFloat(mixed $value, string $field, bool $allowZero = false): float
{
    if (!is_numeric($value)) {
        jsonError(sprintf('Field %s must be a valid number.', $field), 400, 'VALIDATION_ERROR', ['field' => $field]);
    }
    $num = (float) $value;
    if (($allowZero && $num < 0) || (!$allowZero && $num <= 0)) {
        jsonError(sprintf('Field %s must be a positive number.', $field), 400, 'VALIDATION_ERROR', ['field' => $field]);
    }
    return $num;
}
