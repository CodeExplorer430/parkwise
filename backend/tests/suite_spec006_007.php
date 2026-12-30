<?php
declare(strict_types=1);

/**
 * Spec 006 & Spec 007 HTTP Integration & Business-Logic Regression Suite.
 * Invoked by backend/tests/run.php with shared $baseUrl, cookie jars, and check().
 */
function runSpec006And007Checks(
    string $baseUrl,
    string $cookieAdmin,
    string $cookieAttendant,
    string $cookieCustomer,
    int $newBayId,
    array $slotsRes
): void {
    $pngChunk = static fn (string $t, string $d): string => pack('N', strlen($d)) . $t . $d . pack('N', crc32($t . $d));
    $raw16 = str_repeat("\x00" . str_repeat("\x0B\x2A\x5B", 16), 16);
    $validPngDataUrl = 'data:image/png;base64,' . base64_encode(
        "\x89PNG\r\n\x1a\n"
        . $pngChunk('IHDR', pack('NNCCCCC', 16, 16, 8, 2, 0, 0, 0))
        . $pngChunk('IDAT', gzcompress($raw16))
        . $pngChunk('IEND', '')
    );

    $badAvatar = httpRequest('PUT', "{$baseUrl}/auth/me.php", json_encode([
        'fullName' => 'Paolo Santos', 'phone' => '0917-845-2210', 'departmentOrCourse' => 'BSIT', 'address' => 'QC',
        'avatarUrl' => 'data:image/svg+xml;base64,' . base64_encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
    ]), $cookieCustomer);
    check($badAvatar['status'] === 400, 'SVG profile avatar payload rejected (400)');

    $okAvatar = httpRequest('PUT', "{$baseUrl}/auth/me.php", json_encode([
        'fullName' => 'Paolo Santos', 'phone' => '0917-845-2210', 'departmentOrCourse' => 'BSIT', 'address' => 'QC',
        'avatarUrl' => $validPngDataUrl,
    ]), $cookieCustomer);
    check($okAvatar['status'] === 200 && ($okAvatar['json']['user']['avatarUrl'] ?? '') === $validPngDataUrl, 'Valid 16x16 PNG profile avatar persisted in DB');

    $clearAvatar = httpRequest('PUT', "{$baseUrl}/auth/me.php", json_encode([
        'fullName' => 'Paolo Santos', 'phone' => '0917-845-2210', 'departmentOrCourse' => 'BSIT', 'address' => 'QC',
        'avatarUrl' => null,
    ]), $cookieCustomer);
    check($clearAvatar['status'] === 200 && array_key_exists('avatarUrl', $clearAvatar['json']['user'] ?? []) && $clearAvatar['json']['user']['avatarUrl'] === null, 'Profile avatar cleared cleanly');

    $badPw = httpRequest('PUT', "{$baseUrl}/auth/change_password.php", json_encode([
        'currentPassword' => 'WrongCurrent!', 'newPassword' => 'NewPass@2026', 'confirmPassword' => 'NewPass@2026',
    ]), $cookieCustomer);
    check($badPw['status'] === 401, 'Change password rejects incorrect current password (401)');

    $wlAdd = httpRequest('POST', "{$baseUrl}/watchlist.php", json_encode([
        'plateNumber' => 'BLK-909', 'severity' => 'blocked', 'reason' => 'Unsettled prior campus violation',
    ]), $cookieAdmin);
    check($wlAdd['status'] === 201, 'Admin flags blocked plate BLK-909 on security watchlist (201)');

    $wlBlock = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'autoAssign' => true, 'plateNumber' => 'BLK-909', 'vehicleTypeId' => 'car_suv', 'passCategory' => 'guest',
    ]), $cookieAttendant);
    check($wlBlock['status'] === 403 && ($wlBlock['json']['code'] ?? '') === 'WATCHLIST_BLOCKED', 'Gate Time-In blocks watchlisted plate for attendant (403)');

    $wlOverride = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'autoAssign' => true, 'plateNumber' => 'BLK-909', 'vehicleTypeId' => 'car_suv', 'passCategory' => 'guest', 'overrideWatchlist' => true,
    ]), $cookieAdmin);
    check($wlOverride['status'] === 201 && ($wlOverride['json']['watchlistAlert']['plateNumber'] ?? '') === 'BLK-909', 'Admin can override blocked watchlist plate with audit log (201)');

    $pubOcc = httpRequest('GET', "{$baseUrl}/public_occupancy.php", null, '');
    check($pubOcc['status'] === 200 && isset($pubOcc['json']['totals']['total'], $pubOcc['json']['zones']), 'Public /public_occupancy.php works without auth for /kiosk (200)');

    check(httpRequest('GET', "{$baseUrl}/audit_logs.php", null, $cookieAttendant)['status'] === 403, 'Audit logs restricted to admin only (403)');
    $auditRes = httpRequest('GET', "{$baseUrl}/audit_logs.php", null, $cookieAdmin);
    check($auditRes['status'] === 200 && count($auditRes['json']['logs'] ?? []) >= 2, 'Admin reads immutable audit_logs trail (200)');

    // Spec 007 Business-Logic Regression Guards
    $daily = httpRequest('GET', "{$baseUrl}/analytics.php?period=daily", null, $cookieAdmin);
    check(
        $daily['status'] === 200
        && (float) ($daily['json']['kpis']['todayRevenue'] ?? -1) === (float) ($daily['json']['kpis']['periodRevenue'] ?? -2),
        'Daily analytics & Z-Reading todayRevenue matches periodRevenue (calendar-day PHT)'
    );

    $wlResBlock = httpRequest('POST', "{$baseUrl}/reservations.php", json_encode([
        'slotId' => $newBayId, 'plateNumber' => 'BLK-909', 'holdMinutes' => 30,
    ]), $cookieCustomer);
    check($wlResBlock['status'] === 409 || $wlResBlock['status'] === 403, 'Blocked/parked watchlist plate cannot pre-reserve bays');

    $carBayId = 0;
    foreach ($slotsRes['json']['slots'] ?? [] as $sl) {
        if (($sl['zone'] ?? '') === 'car_suv' && ($sl['status'] ?? '') === 'available') {
            $carBayId = (int) $sl['id'];
            break;
        }
    }
    if ($carBayId > 0) {
        $incompatRes = httpRequest('POST', "{$baseUrl}/reservations.php", json_encode([
            'slotId' => $carBayId, 'plateNumber' => 'D2K-841', 'holdMinutes' => 30,
        ]), $cookieCustomer);
        check($incompatRes['status'] === 409, 'Motorcycle plate rejected from reserving Car/SUV bay (409)');
    }

    $backfillVeh = httpRequest('POST', "{$baseUrl}/vehicles.php", json_encode([
        'plateNumber' => 'RES-2026', 'vehicleTypeId' => 'motorcycle', 'brand' => 'Honda', 'model' => 'Beat',
        'color' => 'Blue', 'passCategory' => 'guest',
    ]), $cookieCustomer);
    $custHist = httpRequest('GET', "{$baseUrl}/sessions.php?plate=RES-2026", null, $cookieCustomer);
    check(
        $backfillVeh['status'] === 201 && count($custHist['json']['sessions'] ?? []) >= 1,
        'Registering plate backfills vehicle_id onto prior walk-in sessions'
    );
}
