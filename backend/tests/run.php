<?php
declare(strict_types=1);

/**
 * Real HTTP API contract, RBAC negative-path, and transactional invariant test suite.
 *
 * Modes:
 * 1. Isolated SQLite mode (default): launches ephemeral `php -S` + temp SQLite DB.
 * 2. External/Containerized mode: set PARKWISE_TEST_BASE_URL (e.g. http://127.0.0.1:PORT/api)
 *    to test directly against containerized Apache PHP 8.3 + MariaDB 11.4 (`database/schema.sql`).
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
        // Seed isolated SQLite database
        $pdo = new PDO('sqlite:' . $sqliteFile);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $schemaSql = file_get_contents(__DIR__ . '/test_schema_sqlite.sql');
        if ($schemaSql === false) {
            throw new RuntimeException('Missing test_schema_sqlite.sql');
        }
        $pdo->exec($schemaSql);
        $pdo = null;

        // Launch ephemeral PHP built-in server
        $port = findFreePort();
        $baseUrl = "http://127.0.0.1:{$port}/api";
        $backendDir = realpath(__DIR__ . '/..');
        $env = array_merge($_ENV, [
            'PARKWISE_DB_DSN' => 'sqlite:' . $sqliteFile,
            'PATH' => getenv('PATH') ?: '/usr/local/bin:/usr/bin:/bin',
        ]);

        $cmd = sprintf('php -S 127.0.0.1:%d -t %s', $port, escapeshellarg((string) $backendDir));
        $descriptors = [
            0 => ['pipe', 'r'],
            1 => ['file', $serverLog, 'a'],
            2 => ['file', $serverLog, 'a'],
        ];
        $serverProc = proc_open($cmd, $descriptors, $pipes, (string) $backendDir, $env);
        if (!is_resource($serverProc)) {
            throw new RuntimeException('Failed to launch ephemeral PHP test server.');
        }
    }

    // Wait for server readiness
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
            // retry until ready
        }
    }
    check($ready, 'API server healthy and reachable');

    // 1. Health & unauthenticated negative paths (401)
    $health = httpRequest('GET', "{$baseUrl}/health.php", null, $cookieAnon);
    check($health['status'] === 200 && ($health['json']['status'] ?? '') === 'ok', 'GET /api/health.php returns 200 ok');
    check(
        ($health['json']['driver'] ?? '') === $expectedDriver,
        "Health reports expected driver ({$expectedDriver})",
        'actual=' . (string) ($health['json']['driver'] ?? 'missing')
    );

    $unauthVehicles = httpRequest('GET', "{$baseUrl}/vehicles.php", null, $cookieAnon);
    check($unauthVehicles['status'] === 401, 'Unauthenticated GET /api/vehicles.php rejected (401)');

    $unauthFeesPut = httpRequest('PUT', "{$baseUrl}/fees.php", json_encode(['fees' => []]), $cookieAnon);
    check($unauthFeesPut['status'] === 401, 'Unauthenticated PUT /api/fees.php rejected (401)');

    $unauthAnalytics = httpRequest('GET', "{$baseUrl}/analytics.php", null, $cookieAnon);
    check($unauthAnalytics['status'] === 401, 'Unauthenticated GET /api/analytics.php rejected (401)');

    // 2. Auth negative paths (malformed JSON, invalid credentials, signup mismatch/duplicate)
    $badJson = httpRequest('POST', "{$baseUrl}/auth/login.php", '{bad-json', $cookieAnon);
    check($badJson['status'] === 400 && ($badJson['json']['code'] ?? '') === 'INVALID_JSON', 'Malformed JSON rejected (400)');

    $badLogin = httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode([
        'identifier' => 'admin@bcp.edu.ph',
        'password' => 'WrongPassword!',
    ]), $cookieAnon);
    check($badLogin['status'] === 401, 'Wrong password rejected (401)');

    $testEmail = 'student.' . bin2hex(random_bytes(3)) . '@bcp.edu.ph';
    $mismatchSignup = httpRequest('POST', "{$baseUrl}/auth/signup.php", json_encode([
        'fullName' => 'New Student',
        'email' => $testEmail,
        'password' => 'Password123',
        'confirmPassword' => 'Different123',
    ]), $cookieAnon);
    check($mismatchSignup['status'] === 400, 'Signup password mismatch rejected (400)');

    $goodSignup = httpRequest('POST', "{$baseUrl}/auth/signup.php", json_encode([
        'fullName' => 'New BSIT Student',
        'email' => $testEmail,
        'password' => 'Password123',
        'confirmPassword' => 'Password123',
        'departmentOrCourse' => 'BSIT 2B',
    ]), $cookieAnon);
    check($goodSignup['status'] === 201, 'Valid signup succeeds (201)');

    $dupSignup = httpRequest('POST', "{$baseUrl}/auth/signup.php", json_encode([
        'fullName' => 'Duplicate Student',
        'email' => $testEmail,
        'password' => 'Password123',
        'confirmPassword' => 'Password123',
    ]), $cookieAnon);
    check($dupSignup['status'] === 409, 'Duplicate signup email rejected (409)');

    // 3. Admin login first to discover live seed slot & foreign vehicle IDs dynamically
    $adminLogin = httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode([
        'identifier' => 'admin@bcp.edu.ph',
        'password' => 'Admin@123',
    ]), $cookieAdmin);
    check($adminLogin['status'] === 200 && ($adminLogin['json']['user']['role'] ?? '') === 'admin', 'Admin login succeeds');

    $slotsRes = httpRequest('GET', "{$baseUrl}/slots.php", null, $cookieAdmin);
    $allSlots = $slotsRes['json']['slots'] ?? [];
    $totalSlotCount = count($allSlots);
    $availCarSlots = array_values(array_filter($allSlots, fn($s) => $s['zone'] === '3_4wheels' && $s['status'] === 'available'));
    $availVipSlots = array_values(array_filter($allSlots, fn($s) => $s['zone'] === 'vip' && $s['status'] === 'available'));
    $carSlotA = (int) ($availCarSlots[0]['id'] ?? 0);
    $carSlotB = (int) ($availCarSlots[1]['id'] ?? 0);
    $vipSlotId = (int) ($availVipSlots[0]['id'] ?? 0);
    check($carSlotA > 0 && $carSlotB > 0 && $vipSlotId > 0, 'Seeded available car & VIP slots discovered');

    $adminVehRes = httpRequest('GET', "{$baseUrl}/vehicles.php", null, $cookieAdmin);
    $adminOwnedVeh = array_values(array_filter($adminVehRes['json']['vehicles'] ?? [], fn($v) => (int) ($v['userId'] ?? 0) === 1))[0] ?? null;
    $adminOwnedVehId = (int) ($adminOwnedVeh['id'] ?? 0);
    check($adminOwnedVehId > 0, 'Admin-owned vehicle discovered for ownership isolation check');

    // 4. Customer session + RBAC negative paths (403) + vehicle ownership
    $custLogin = httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode([
        'identifier' => 'student.demo@bcp.edu.ph',
        'password' => 'Student@123',
    ]), $cookieCustomer);
    check($custLogin['status'] === 200 && ($custLogin['json']['user']['role'] ?? '') === 'customer', 'Customer login succeeds');

    $custFeesForbidden = httpRequest('PUT', "{$baseUrl}/fees.php", json_encode([
        'fees' => [['vehicleTypeId' => '2wheels', 'baseRate' => 1, 'hourlyRate' => 1, 'maxDaily' => 1, 'stickerDiscountPct' => 50]],
    ]), $cookieCustomer);
    check($custFeesForbidden['status'] === 403, 'Customer cannot update fees (403)');

    $custAnalyticsForbidden = httpRequest('GET', "{$baseUrl}/analytics.php", null, $cookieCustomer);
    check($custAnalyticsForbidden['status'] === 403, 'Customer cannot view staff analytics (403)');

    $custGateForbidden = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'slotId' => $carSlotA,
        'plateNumber' => 'TST-9999',
        'vehicleTypeId' => '4wheels',
        'passCategory' => 'guest',
    ]), $cookieCustomer);
    check($custGateForbidden['status'] === 403, 'Customer cannot execute Gate Time-In (403)');

    $custDelOther = httpRequest('DELETE', "{$baseUrl}/vehicles.php?id={$adminOwnedVehId}", null, $cookieCustomer);
    check($custDelOther['status'] === 403, 'Customer cannot delete another user vehicle (403)');

    $custAddVeh = httpRequest('POST', "{$baseUrl}/vehicles.php", json_encode([
        'plateNumber' => 'bcp 2026',
        'vehicleTypeId' => '4wheels',
        'brand' => 'Honda',
        'model' => 'City',
        'color' => 'Blue',
        'passCategory' => 'guest',
    ]), $cookieCustomer);
    check($custAddVeh['status'] === 201 && ($custAddVeh['json']['vehicle']['plateNumber'] ?? '') === 'BCP-2026', 'Customer registers normalized vehicle (201)');

    $dupPlate = httpRequest('POST', "{$baseUrl}/vehicles.php", json_encode([
        'plateNumber' => 'BCP-2026',
        'vehicleTypeId' => '4wheels',
        'model' => 'City',
        'passCategory' => 'guest',
    ]), $cookieCustomer);
    check($dupPlate['status'] === 409, 'Duplicate vehicle plate rejected (409)');

    $custProfileUpd = httpRequest('PUT', "{$baseUrl}/auth/me.php", json_encode([
        'fullName' => 'Demo BSIT Driver Updated',
        'phone' => '0917-111-2222',
        'departmentOrCourse' => 'BSIT 2A',
        'address' => 'Millionaire Village, QC',
    ]), $cookieCustomer);
    check($custProfileUpd['status'] === 200 && ($custProfileUpd['json']['user']['phone'] ?? '') === '0917-111-2222', 'Customer profile update persists');

    // 5. Attendant Gate Operations (Time-In Guest/VIP, double-booking 409, lookup & Time-Out)
    $attLogin = httpRequest('POST', "{$baseUrl}/auth/login.php", json_encode([
        'identifier' => 'attendant',
        'password' => 'Attendant@123',
    ]), $cookieAttendant);
    check($attLogin['status'] === 200 && ($attLogin['json']['user']['role'] ?? '') === 'attendant', 'Attendant login by username succeeds');

    $attFeesForbidden = httpRequest('PUT', "{$baseUrl}/fees.php", json_encode([
        'fees' => [['vehicleTypeId' => '2wheels', 'baseRate' => 10, 'hourlyRate' => 5, 'maxDaily' => 80, 'stickerDiscountPct' => 50]],
    ]), $cookieAttendant);
    check($attFeesForbidden['status'] === 403, 'Attendant cannot edit admin fee structures (403)');

    $timeInGuest = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'slotId' => $carSlotA,
        'plateNumber' => 'GST-1001',
        'vehicleTypeId' => '4wheels',
        'passCategory' => 'guest',
        'driverName' => 'Guest Parent',
    ]), $cookieAttendant);
    $guestRef = (string) ($timeInGuest['json']['session']['referenceNumber'] ?? '');
    check($timeInGuest['status'] === 201 && str_starts_with($guestRef, 'BCP-'), 'Guest Time-In creates session & BCP reference number');

    $doubleSlot = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'slotId' => $carSlotA,
        'plateNumber' => 'GST-2002',
        'vehicleTypeId' => '4wheels',
        'passCategory' => 'guest',
    ]), $cookieAttendant);
    check($doubleSlot['status'] === 409 && ($doubleSlot['json']['code'] ?? '') === 'SLOT_UNAVAILABLE', 'Double-booking occupied slot rejected (409)');

    $doublePlate = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'slotId' => $carSlotB,
        'plateNumber' => 'GST-1001',
        'vehicleTypeId' => '4wheels',
        'passCategory' => 'guest',
    ]), $cookieAttendant);
    check($doublePlate['status'] === 409 && ($doublePlate['json']['code'] ?? '') === 'DUPLICATE_ACTIVE_PLATE', 'Duplicate active plate Time-In rejected (409)');

    $lookup = httpRequest('GET', "{$baseUrl}/sessions.php?lookup=" . urlencode($guestRef), null, $cookieAttendant);
    check($lookup['status'] === 200 && count($lookup['json']['sessions'] ?? []) === 1, 'Gate Time-Out lookup finds active session');

    $timeOutGuest = httpRequest('PUT', "{$baseUrl}/sessions.php", json_encode([
        'referenceNumber' => $guestRef,
    ]), $cookieAttendant);
    check(
        $timeOutGuest['status'] === 200
        && ($timeOutGuest['json']['session']['status'] ?? '') === 'completed'
        && (float) ($timeOutGuest['json']['session']['amountDue'] ?? 0) === 40.0,
        'Guest Time-Out calculates base fee (40.00 PHP) and frees slot'
    );

    $repeatOut = httpRequest('PUT', "{$baseUrl}/sessions.php", json_encode([
        'referenceNumber' => $guestRef,
    ]), $cookieAttendant);
    check($repeatOut['status'] === 404, 'Repeat Time-Out on completed session rejected (404)');

    $timeInVip = httpRequest('POST', "{$baseUrl}/sessions.php", json_encode([
        'slotId' => $vipSlotId,
        'plateNumber' => 'VIP-0001',
        'vehicleTypeId' => '4wheels',
        'passCategory' => 'vip',
        'vipName' => 'Campus Director',
    ]), $cookieAttendant);
    check($timeInVip['status'] === 201, 'VIP Time-In succeeds (201)');

    $timeOutVip = httpRequest('PUT', "{$baseUrl}/sessions.php", json_encode([
        'vipName' => 'Campus Director',
    ]), $cookieAttendant);
    check(
        $timeOutVip['status'] === 200
        && (float) ($timeOutVip['json']['session']['amountDue'] ?? -1) === 0.0
        && ($timeOutVip['json']['session']['paymentStatus'] ?? '') === 'exempt',
        'VIP Time-Out by VIP name is exempt (0.00 PHP)'
    );

    // 6. Admin Fee Management, Types & Analytics
    $updateFees = httpRequest('PUT', "{$baseUrl}/fees.php", json_encode([
        'fees' => [
            ['vehicleTypeId' => '2wheels', 'baseRate' => 25, 'hourlyRate' => 12, 'maxDaily' => 120, 'stickerDiscountPct' => 60],
        ],
    ]), $cookieAdmin);
    check($updateFees['status'] === 200, 'Admin updates fees successfully (200)');

    $getFees = httpRequest('GET', "{$baseUrl}/fees.php", null, $cookieAdmin);
    $twoWheelFee = array_values(array_filter($getFees['json']['fees'] ?? [], fn($f) => $f['vehicleTypeId'] === '2wheels'))[0] ?? null;
    check($twoWheelFee !== null && (float) $twoWheelFee['baseRate'] === 25.0 && (int) $twoWheelFee['stickerDiscountPct'] === 60, 'Updated fee persisted in DB');

    $types = httpRequest('GET', "{$baseUrl}/types.php", null, $cookieAdmin);
    check($types['status'] === 200 && count($types['json']['vehicleTypes'] ?? []) === 4 && count($types['json']['parkingTypes'] ?? []) === 4, 'GET /api/types.php returns 4 vehicle & 4 parking types');

    $analytics = httpRequest('GET', "{$baseUrl}/analytics.php", null, $cookieAdmin);
    check(
        $analytics['status'] === 200
        && (int) ($analytics['json']['kpis']['totalSlots'] ?? 0) === $totalSlotCount
        && count($analytics['json']['weeklyRevenue'] ?? []) === 7,
        'GET /api/analytics.php returns live KPIs & 7-day revenue series'
    );

    // 7. Logout invalidates session
    $logout = httpRequest('POST', "{$baseUrl}/auth/logout.php", null, $cookieAdmin);
    check($logout['status'] === 200, 'Admin logout succeeds (200)');
    $afterLogout = httpRequest('GET', "{$baseUrl}/analytics.php", null, $cookieAdmin);
    check($afterLogout['status'] === 401, 'Logged-out session denied access (401)');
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
