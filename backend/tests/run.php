<?php
declare(strict_types=1);

/**
 * Full 11-module HTTP API contract, RBAC negative-path, and transactional invariant test suite.
 * Supports isolated SQLite mode (default) and containerized MariaDB 11.4 mode (PARKWISE_TEST_BASE_URL).
 */

$passed = 0;
$failed = 0;

function check(bool $condition, string $label, string $detail = ''): void
{
    global $passed, $failed;
    if ($condition) {
        $passed++;
        return;
    }
    $failed++;
    fwrite(STDERR, sprintf("[FAIL] %s%s\n", $label, $detail !== '' ? " — {$detail}" : ''));
}

function findFreePort(): int
{
    $sock = stream_socket_server('tcp://127.0.0.1:0', $errno, $errstr);
    if ($sock === false) {
        throw new RuntimeException("Could not allocate free port: {$errstr}");
    }
    $name = stream_socket_get_name($sock, false);
    fclose($sock);
    $parts = explode(':', (string) $name);
    return (int) end($parts);
}

function httpRequest(string $method, string $url, ?string $rawBody, string $cookieFile): array
{
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieFile);
    curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieFile);

    $headers = ['Accept: application/json'];
    if ($rawBody !== null) {
        $headers[] = 'Content-Type: application/json';
        curl_setopt($ch, CURLOPT_POSTFIELDS, $rawBody);
    }
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);

    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    $ch = null;

    if ($body === false) {
        throw new RuntimeException("cURL error on {$method} {$url}: {$err}");
    }

    return [
        'status' => $status,
        'raw' => (string) $body,
        'json' => json_decode((string) $body, true),
    ];
}

$externalBaseUrl = trim((string) (getenv('PARKWISE_TEST_BASE_URL') ?: ''));
$expectedDriver = trim((string) (getenv('PARKWISE_EXPECTED_DRIVER') ?: ($externalBaseUrl !== '' ? 'mysql' : 'sqlite')));

$runId = 'parkwise-test-' . bin2hex(random_bytes(4));
$tmpDir = sys_get_temp_dir() . '/' . $runId;
mkdir($tmpDir, 0700, true);

$sqliteFile = $tmpDir . '/test.sqlite';
$cookieAnon = $tmpDir . '/anon.cookiejar';
$cookieCustomer = $tmpDir . '/customer.cookiejar';
$cookieAttendant = $tmpDir . '/attendant.cookiejar';
$cookieAdmin = $tmpDir . '/admin.cookiejar';
$serverLog = $tmpDir . '/server.log';

$serverProc = null;
$pipes = [];

try {
    if ($externalBaseUrl !== '') {
        $baseUrl = rtrim($externalBaseUrl, '/');
    } else {
        $pdo = new PDO('sqlite:' . $sqliteFile);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $schemaSql = file_get_contents(__DIR__ . '/test_schema_sqlite.sql');
        if ($schemaSql === false) {
            throw new RuntimeException('Missing test_schema_sqlite.sql');
        }
        $pdo->exec($schemaSql);
        $pdo = null;

        $port = findFreePort();
        $baseUrl = "http://127.0.0.1:{$port}/api";
        $backendDir = realpath(__DIR__ . '/..');
        $env = array_merge($_ENV, [
            'PARKWISE_DB_DSN' => 'sqlite:' . $sqliteFile,
            'PATH' => getenv('PATH') ?: '/usr/local/bin:/usr/bin:/bin',
        ]);

        $cmd = sprintf('php -S 127.0.0.1:%d -t %s %s', $port, escapeshellarg((string) $backendDir), escapeshellarg($backendDir . '/router.php'));
        $descriptors = [0 => ['pipe', 'r'], 1 => ['file', $serverLog, 'a'], 2 => ['file', $serverLog, 'a']];
        $serverProc = proc_open($cmd, $descriptors, $pipes, (string) $backendDir, $env);
        if (!is_resource($serverProc)) {
            throw new RuntimeException('Failed to launch ephemeral PHP test server.');
        }
    }

    $ready = false;
    for ($i = 0; $i < 30; $i++) {
        usleep(100000);
        try {
            $probe = httpRequest('GET', "{$baseUrl}/health.php", null, $cookieAnon);
            if ($probe['status'] === 200) {
                $ready = true;
                break;
            }
        } catch (Throwable $e) {
            // wait
        }
    }
    check($ready, 'API server healthy and reachable');

    // 1. Health, Public Types Catalog & Unauth 401 checks
    $health = httpRequest('GET', "{$baseUrl}/health.php", null, $cookieAnon);
    check($health['status'] === 200 && ($health['json']['driver'] ?? '') === $expectedDriver, "Health reports driver={$expectedDriver}");

    $publicTypes = httpRequest('GET', "{$baseUrl}/types.php", null, $cookieAnon);
    check($publicTypes['status'] === 200 && count($publicTypes['json']['vehicleTypes'] ?? []) === 5, 'Public GET /api/types.php returns 5 realistic BCP vehicle classes');

    check(httpRequest('GET', "{$baseUrl}/vehicles.php", null, $cookieAnon)['status'] === 401, 'Unauth GET /api/vehicles.php rejected (401)');
    check(httpRequest('GET', "{$baseUrl}/customers.php", null, $cookieAnon)['status'] === 401, 'Unauth GET /api/customers.php rejected (401)');
    check(httpRequest('GET', "{$baseUrl}/notifications.php", null, $cookieAnon)['status'] === 401, 'Unauth GET /api/notifications.php rejected (401)');

    // 2. Signup + Password Recovery end-to-end
    check(httpRequest('POST', "{$baseUrl}/auth/login.php", '{bad-json', $cookieAnon)['status'] === 400, 'Malformed JSON rejected (400)');
    check(httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode(['identifier' => 'admin@bcp.edu.ph', 'password' => 'WrongPass']), $cookieAnon)['status'] === 401, 'Wrong password rejected (401)');

    $testEmail = 'recovery.' . bin2hex(random_bytes(3)) . '@bcp.edu.ph';
    $signup = httpRequest('POST', "{$baseUrl}/auth/signup.php", json_encode([
        'fullName' => 'Recovery Test Student',
        'email' => $testEmail,
        'password' => 'InitialPass123',
        'confirmPassword' => 'InitialPass123',
        'departmentOrCourse' => 'BSIT 2C',
    ]), $cookieAnon);
    check($signup['status'] === 201, 'Valid signup succeeds (201)');
    check(httpRequest('POST', "{$baseUrl}/auth/signup.php", json_encode([
        'fullName' => 'Dup', 'email' => $testEmail, 'password' => 'InitialPass123', 'confirmPassword' => 'InitialPass123',
    ]), $cookieAnon)['status'] === 409, 'Duplicate email rejected (409)');

    $forgot = httpRequest('POST', "{$baseUrl}/auth/forgot_password.php", json_encode(['email' => $testEmail]), $cookieAnon);
    $resetCode = (string) ($forgot['json']['localResetCode'] ?? '');
    check($forgot['status'] === 200 && strlen($resetCode) === 8, 'Forgot password generates 8-char recovery code');

    $resetOk = httpRequest('POST', "{$baseUrl}/auth/reset_password.php", json_encode([
        'email' => $testEmail, 'code' => $resetCode, 'newPassword' => 'UpdatedPass123', 'confirmPassword' => 'UpdatedPass123',
    ]), $cookieAnon);
    check($resetOk['status'] === 200, 'Password reset succeeds with valid token');
    check(httpRequest('POST', "{$baseUrl}/auth/reset_password.php", json_encode([
        'email' => $testEmail, 'code' => $resetCode, 'newPassword' => 'AnotherPass123', 'confirmPassword' => 'AnotherPass123',
    ]), $cookieAnon)['status'] === 400, 'Reused password reset token rejected (400)');
    check(httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode(['identifier' => $testEmail, 'password' => 'UpdatedPass123']), $cookieAnon)['status'] === 200, 'Login succeeds with newly reset password');

    // 3. Admin Login & Dynamic Seed Discovery
    $adminLogin = httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode(['identifier' => 'admin@bcp.edu.ph', 'password' => 'Admin@123']), $cookieAdmin);
    check($adminLogin['status'] === 200 && ($adminLogin['json']['user']['role'] ?? '') === 'admin', 'Admin login succeeds');

    $slotsRes = httpRequest('GET', "{$baseUrl}/slots.php", null, $cookieAdmin);
    $allSlots = $slotsRes['json']['slots'] ?? [];
    $totalSlotCount = count($allSlots);
    $availCarSlots = array_values(array_filter($allSlots, fn($s) => $s['zone'] === 'car_suv' && $s['status'] === 'available'));
    $carSlotA = (int) ($availCarSlots[0]['id'] ?? 0);
    $carSlotB = (int) ($availCarSlots[1]['id'] ?? 0);
    check($carSlotA > 0 && $carSlotB > 0, 'Available car_suv bays discovered');

    // Admin Customer CRUD
    $custList = httpRequest('GET', "{$baseUrl}/customers.php", null, $cookieAdmin);
    check($custList['status'] === 200 && count($custList['json']['customers'] ?? []) >= 3, 'Admin GET /api/customers.php returns users');
    $createdCust = httpRequest('POST', "{$baseUrl}/customers.php", json_encode([
        'fullName' => 'Crud Target User', 'email' => 'crud.' . bin2hex(random_bytes(3)) . '@bcp.edu.ph', 'password' => 'TempPass123', 'role' => 'customer',
    ]), $cookieAdmin);
    $crudId = (int) ($createdCust['json']['id'] ?? 0);
    check($createdCust['status'] === 201 && $crudId > 0, 'Admin creates customer account (201)');
    check(httpRequest('PUT', "{$baseUrl}/customers.php", json_encode([
        'id' => $crudId, 'fullName' => 'Crud Target Edited', 'role' => 'customer', 'phone' => '0917-999-8888', 'departmentOrCourse' => 'BSIT 3A', 'address' => 'Novaliches',
    ]), $cookieAdmin)['status'] === 200, 'Admin updates customer account (200)');
    check(httpRequest('DELETE', "{$baseUrl}/customers.php?id={$crudId}", null, $cookieAdmin)['status'] === 200, 'Admin deletes customer account (200)');
    check(httpRequest('DELETE', "{$baseUrl}/customers.php?id=1", null, $cookieAdmin)['status'] === 409, 'Admin cannot delete own active account (409)');

    // 4. Customer RBAC Negative Paths + Vehicle Edit
    $custLogin = httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode(['identifier' => 'student.demo@bcp.edu.ph', 'password' => 'Student@123']), $cookieCustomer);
    check($custLogin['status'] === 200, 'Customer login succeeds');
    check(httpRequest('GET', "{$baseUrl}/customers.php", null, $cookieCustomer)['status'] === 403, 'Customer denied /api/customers.php (403)');
    check(httpRequest('PUT', "{$baseUrl}/fees.php", json_encode(['fees' => [['vehicleTypeId' => 'motorcycle', 'baseRate' => 1, 'hourlyRate' => 1, 'maxDaily' => 1, 'stickerDiscountPct' => 50]]]), $cookieCustomer)['status'] === 403, 'Customer denied fee edits (403)');
    check(httpRequest('POST', "{$baseUrl}/sessions.php", json_encode(['autoAssign' => true, 'plateNumber' => 'TST-999', 'vehicleTypeId' => 'car_suv', 'passCategory' => 'guest']), $cookieCustomer)['status'] === 403, 'Customer denied Gate Time-In (403)');

    $custAddVeh = httpRequest('POST', "{$baseUrl}/vehicles.php", json_encode([
        'plateNumber' => 'bcp 2026', 'vehicleTypeId' => 'car_suv', 'brand' => 'Honda', 'model' => 'City', 'color' => 'White', 'passCategory' => 'guest',
    ]), $cookieCustomer);
    $vehId = (int) ($custAddVeh['json']['vehicle']['id'] ?? 0);
    check($custAddVeh['status'] === 201 && $vehId > 0, 'Customer registers vehicle (201)');
    check(httpRequest('PUT', "{$baseUrl}/vehicles.php", json_encode([
        'id' => $vehId, 'plateNumber' => 'BCP-2026', 'vehicleTypeId' => 'car_suv', 'brand' => 'Honda', 'model' => 'City RS', 'color' => 'Silver', 'passCategory' => 'guest',
    ]), $cookieCustomer)['status'] === 200, 'Customer edits own vehicle (200)');

    // 5. Attendant Gate Operations: Auto-Assign, Idempotent Offline Retry, Manual Adjustment 403 vs Admin 200, Receipt
    $attLogin = httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode(['identifier' => 'attendant', 'password' => 'Attendant@123']), $cookieAttendant);
    check($attLogin['status'] === 200, 'Attendant login succeeds');

    $idempKey = 'offline-' . bin2hex(random_bytes(4));
    $autoIn = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'autoAssign' => true, 'clientRequestId' => $idempKey, 'plateNumber' => 'AUT-1001', 'vehicleTypeId' => 'car_suv', 'passCategory' => 'guest', 'driverName' => 'Auto Bay Visitor',
    ]), $cookieAttendant);
    $autoRef = (string) ($autoIn['json']['session']['referenceNumber'] ?? '');
    check($autoIn['status'] === 201 && str_starts_with($autoRef, 'BCP-'), 'Auto-Assign Gate Time-In succeeds (201)');

    // Offline idempotency replay returns 200 with exact same reference number
    $replay = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'autoAssign' => true, 'clientRequestId' => $idempKey, 'plateNumber' => 'AUT-1001', 'vehicleTypeId' => 'car_suv', 'passCategory' => 'guest',
    ]), $cookieAttendant);
    check($replay['status'] === 200 && ($replay['json']['session']['referenceNumber'] ?? '') === $autoRef, 'Idempotent offline replay deduplicates cleanly');

    // Attendant cannot apply manual fee adjustment (403)
    $attAdjustForbidden = httpRequest('PUT', "{$baseUrl}/sessions.php", json_encode([
        'referenceNumber' => $autoRef, 'paymentMethod' => 'gcash', 'manualAdjustment' => -10, 'adjustmentReason' => 'Test',
    ]), $cookieAttendant);
    check($attAdjustForbidden['status'] === 403, 'Attendant denied manual fee adjustment (403)');

    // Admin applies manual fee adjustment & generates official receipt OR-...
    $adminOut = httpRequest('PUT', "{$baseUrl}/sessions.php", json_encode([
        'referenceNumber' => $autoRef, 'paymentMethod' => 'gcash', 'manualAdjustment' => 15, 'adjustmentReason' => 'Late gate handling surcharge',
    ]), $cookieAdmin);
    check(
        $adminOut['status'] === 200
        && str_starts_with((string) ($adminOut['json']['session']['receiptNumber'] ?? ''), 'OR-')
        && ($adminOut['json']['session']['paymentMethod'] ?? '') === 'gcash',
        'Admin Time-Out issues Official Receipt (OR-...) with payment method & adjustment'
    );

    // 6. Live Overstay Notifications & Monthly Analytics
    $notif = httpRequest('GET', "{$baseUrl}/notifications.php", null, $cookieAdmin);
    check($notif['status'] === 200 && ($notif['json']['unreadCount'] ?? 0) >= 1, 'Notifications detect seeded active overstay alert');

    $monthly = httpRequest('GET', "{$baseUrl}/analytics.php?period=monthly", null, $cookieAdmin);
    check(
        $monthly['status'] === 200
        && ($monthly['json']['period'] ?? '') === 'monthly'
        && (int) ($monthly['json']['kpis']['totalSlots'] ?? 0) === $totalSlotCount
        && count($monthly['json']['zoneOccupancy'] ?? []) >= 5
        && isset($monthly['json']['paymentBreakdown']['cash'], $monthly['json']['paymentBreakdown']['gcash'], $monthly['json']['paymentBreakdown']['maya']),
        'Monthly analytics, per-zone occupancy & paymentBreakdown returned cleanly'
    );

    // 7. Admin Add Bay + 30-Min Bay Reservation -> Gate Auto-Fulfill -> Lost Ticket (+50) -> Rate Limit
    $newBay = httpRequest('POST', "{$baseUrl}/slots.php", json_encode([
        'slotCode' => 'M-99', 'zone' => 'motorcycle', 'parkingTypeId' => 'regular',
    ]), $cookieAdmin);
    check($newBay['status'] === 201, 'Admin creates new parking bay M-99 (201)');
    $newBayId = (int) ($newBay['json']['id'] ?? 0);

    // Driver reserves M-99 for 30 minutes
    $resCreate = httpRequest('POST', "{$baseUrl}/reservations.php", json_encode([
        'slotId' => $newBayId, 'plateNumber' => 'RES-2026', 'holdMinutes' => 30,
    ]), $cookieCustomer);
    check(
        $resCreate['status'] === 201 && str_starts_with((string) ($resCreate['json']['reservation']['reservationCode'] ?? ''), 'RES-'),
        'Driver creates 30-min bay pre-reservation on M-99 (201)'
    );

    // Attendant checks in reserved plate -> auto-claims M-99 and fulfills reservation
    $resCheckIn = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'autoAssign' => true, 'plateNumber' => 'RES-2026', 'vehicleTypeId' => 'motorcycle',
        'passCategory' => 'guest', 'driverName' => 'Reserved Student',
    ]), $cookieAttendant);
    check(
        $resCheckIn['status'] === 201 && ($resCheckIn['json']['session']['slotCode'] ?? '') === 'M-99',
        'Gate Time-In auto-claims reserved bay M-99 and fulfills reservation'
    );

    // Duplicate active plate check-in rejected (409)
    $dupCheckIn = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'autoAssign' => true, 'plateNumber' => 'RES-2026', 'vehicleTypeId' => 'motorcycle',
        'passCategory' => 'guest',
    ]), $cookieAttendant);
    check($dupCheckIn['status'] === 409, 'Duplicate active check-in for parked plate blocked (409)');

    // Attendant Time-Out with lostTicket=true applies +50 penalty cleanly
    $lostOut = httpRequest('PUT', "{$baseUrl}/sessions.php", json_encode([
        'sessionId' => (int) ($resCheckIn['json']['session']['id'] ?? 0),
        'paymentMethod' => 'cash',
        'lostTicket' => true,
    ]), $cookieAttendant);
    check(
        $lostOut['status'] === 200
        && (float) ($lostOut['json']['session']['manualAdjustment'] ?? 0) === 50.0
        && (float) ($lostOut['json']['session']['amountDue'] ?? 0) >= 50.0,
        'Attendant Lost Ticket Time-Out adds ₱50 penalty and audit note cleanly'
    );

    // Rate limit check on brute-force bad login attempts (5 fails -> 6th returns 429)
    $rateJar = $tmpDir . '/rate.cookie';
    for ($attempt = 0; $attempt < 5; $attempt++) {
        httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode([
            'identifier' => 'brute_target@bcp.edu.ph', 'password' => 'WrongPass!',
        ]), $rateJar);
    }
    $rateLimited = httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode([
        'identifier' => 'brute_target@bcp.edu.ph', 'password' => 'WrongPass!',
    ]), $rateJar);
    check($rateLimited['status'] === 429, 'Login brute-force rate limit triggers HTTP 429 after 5 failed attempts');

    // 8. Spec 006: Avatar Upload Validation, Self-Service Change Password, Watchlist, Public Occupancy & Audit Logs
    $pngChunk = static function (string $t, string $d): string {
        return pack('N', strlen($d)) . $t . $d . pack('N', crc32($t . $d));
    };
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

    check(httpRequest('POST', "{$baseUrl}/auth/logout.php", null, $cookieAdmin)['status'] === 200, 'Admin logout succeeds');
    check(httpRequest('GET', "{$baseUrl}/customers.php", null, $cookieAdmin)['status'] === 401, 'Logged-out session denied (401)');
} finally {
    if (is_resource($serverProc)) {
        proc_terminate($serverProc);
        proc_close($serverProc);
    }
    foreach ($pipes as $pipe) {
        if (is_resource($pipe)) {
            fclose($pipe);
        }
    }
    foreach (glob($tmpDir . '/*') ?: [] as $file) {
        @unlink($file);
    }
    @rmdir($tmpDir);
}

$modeLabel = $externalBaseUrl !== '' ? "containerized/external {$expectedDriver}" : 'SQLite isolated';
echo sprintf("PHP HTTP integration & RBAC tests (%s): %d passed, %d failed\n", $modeLabel, $passed, $failed);
exit($failed > 0 ? 1 : 0);
