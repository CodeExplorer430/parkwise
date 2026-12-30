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

    // Spec 008 RBAC, RA 10173 Privacy & Security Regression Guards
    $custSlots = httpRequest('GET', "{$baseUrl}/slots.php", null, $cookieCustomer);
    $leakedOtherDriver = false;
    foreach ($custSlots['json']['slots'] ?? [] as $sl) {
        if (($sl['status'] ?? '') === 'occupied' && !empty($sl['activeSession'])) {
            if (strtoupper((string) ($sl['activeSession']['plateNumber'] ?? '')) === 'BLK-909') {
                $leakedOtherDriver = true;
            }
        }
    }
    check($custSlots['status'] === 200 && !$leakedOtherDriver, 'RA 10173 privacy: slots.php scrubs other drivers activeSession details for customer');

    $selfSticker = httpRequest('POST', "{$baseUrl}/vehicles.php", json_encode([
        'plateNumber' => 'STK-FAKE', 'vehicleTypeId' => 'motorcycle', 'brand' => 'Honda', 'model' => 'Click',
        'color' => 'Black', 'passCategory' => 'sticker', 'stickerNumber' => 'FAKE-999',
    ]), $cookieCustomer);
    check($selfSticker['status'] === 403, 'Customer blocked from self-granting BCP Sticker discount (403)');

    $resVehId = (int) ($backfillVeh['json']['vehicle']['id'] ?? 0);
    if ($resVehId > 0) {
        $attDelOther = httpRequest('DELETE', "{$baseUrl}/vehicles.php?id={$resVehId}", null, $cookieAttendant);
        check($attDelOther['status'] === 403, 'Attendant blocked from deleting another user vehicle (403)');
    }

    $attSelfDel = httpRequest('DELETE', "{$baseUrl}/auth/me.php", json_encode(['password' => 'Attendant@123']), $cookieAttendant);
    check($attSelfDel['status'] === 403, 'Staff attendant account blocked from self-delete (403)');

    $resetRateJar = sys_get_temp_dir() . '/pw-reset-rate-' . bin2hex(random_bytes(3)) . '.cookie';
    for ($i = 0; $i < 5; $i++) {
        httpRequest('POST', "{$baseUrl}/auth/reset_password.php", json_encode([
            'email' => 'ratecheck@bcp.edu.ph', 'code' => '00000000', 'newPassword' => 'TestPass@123', 'confirmPassword' => 'TestPass@123',
        ]), $resetRateJar);
    }
    $reset429 = httpRequest('POST', "{$baseUrl}/auth/reset_password.php", json_encode([
        'email' => 'ratecheck@bcp.edu.ph', 'code' => '00000000', 'newPassword' => 'TestPass@123', 'confirmPassword' => 'TestPass@123',
    ]), $resetRateJar);
    @unlink($resetRateJar);
    check($reset429['status'] === 429, 'reset_password.php rate limit triggers HTTP 429 after 5 failed attempts');
}
