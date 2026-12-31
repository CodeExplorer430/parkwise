<?php
declare(strict_types=1);

/**
 * Spec 009 automated verification: dynamic zones CRUD, bulk bay generation, bay edit/delete,
 * dynamic campus settings, and HMAC-SHA256 payment webhook endpoint.
 */
function runSpec009Checks(
    string $baseUrl,
    string $cookieAdmin,
    string $cookieAttendant,
    string $cookieCustomer,
    string $cookieAnon
): void {
    // 1. Public GET /api/zones.php returns seeded dynamic campus zones
    $zonesGet = httpRequest('GET', "{$baseUrl}/zones.php", null, $cookieAnon);
    check(
        $zonesGet['status'] === 200 && count($zonesGet['json']['zones'] ?? []) >= 7,
        'Spec 009: Public GET /api/zones.php returns dynamic campus zones'
    );

    // 2. Non-admin cannot create custom zone (403)
    $zoneForbidden = httpRequest('POST', "{$baseUrl}/zones.php", json_encode([
        'id' => 'ev_unauth',
        'name' => 'Unauthorized EV',
        'allowedVehicleTypes' => ['car_suv'],
    ]), $cookieAttendant);
    check($zoneForbidden['status'] === 403, 'Spec 009: Non-admin POST /api/zones.php denied (403)');

    // 3. Admin creates custom dynamic zone (ev_annex)
    $zoneCreate = httpRequest('POST', "{$baseUrl}/zones.php", json_encode([
        'id' => 'ev_annex',
        'name' => 'North EV Annex',
        'description' => 'Dynamic test zone for electric & hybrid cars',
        'colorHex' => '#059669',
        'allowedVehicleTypes' => ['car_suv', 'motorcycle'],
        'vipOnly' => false,
        'sortOrder' => 85,
    ]), $cookieAdmin);
    check($zoneCreate['status'] === 201, 'Spec 009: Admin creates custom dynamic zone ev_annex (201)');

    // Duplicate zone ID blocked (409)
    $zoneDup = httpRequest('POST', "{$baseUrl}/zones.php", json_encode([
        'id' => 'ev_annex',
        'name' => 'Dup EV',
        'allowedVehicleTypes' => ['car_suv'],
    ]), $cookieAdmin);
    check($zoneDup['status'] === 409, 'Spec 009: Duplicate zone ID rejected (409)');

    // 4. Admin bulk-generates 3 bays EV-01..EV-03 in custom zone ev_annex
    $bulkCreate = httpRequest('POST', "{$baseUrl}/slots.php", json_encode([
        'bulk' => true,
        'prefix' => 'EV-',
        'startNumber' => 1,
        'count' => 3,
        'padWidth' => 2,
        'zone' => 'ev_annex',
        'parkingTypeId' => 'regular',
        'floorLevel' => 'Annex Deck',
        'notes' => '220V Campus Charger',
    ]), $cookieAdmin);
    $createdIds = $bulkCreate['json']['ids'] ?? [];
    check(
        $bulkCreate['status'] === 201
        && ($bulkCreate['json']['createdCount'] ?? 0) === 3
        && ($bulkCreate['json']['codes'] ?? []) === ['EV-01', 'EV-02', 'EV-03'],
        'Spec 009: Admin bulk-generates EV-01..EV-03 in dynamic zone ev_annex (201)'
    );

    // Duplicate bulk prefix rolls back atomically (409)
    $bulkDup = httpRequest('POST', "{$baseUrl}/slots.php", json_encode([
        'bulk' => true,
        'prefix' => 'EV-',
        'startNumber' => 3,
        'count' => 2,
        'padWidth' => 2,
        'zone' => 'ev_annex',
        'parkingTypeId' => 'regular',
    ]), $cookieAdmin);
    check($bulkDup['status'] === 409, 'Spec 009: Bulk create colliding with existing EV-03 rolls back (409)');

    // 5. Deleting a zone that still contains bays returns 409
    $zoneInUse = httpRequest('DELETE', "{$baseUrl}/zones.php?id=ev_annex", null, $cookieAdmin);
    check($zoneInUse['status'] === 409, 'Spec 009: Deleting zone ev_annex with active bays rejected (409)');

    // 6. Attendant cannot reconfigure bay attributes (403); Admin can edit bay code/floor/notes (200)
    $ev1Id = (int) ($createdIds[0] ?? 0);
    $attEdit = httpRequest('PUT', "{$baseUrl}/slots.php", json_encode([
        'id' => $ev1Id,
        'slotCode' => 'EV-99',
        'floorLevel' => 'Deck 2',
    ]), $cookieAttendant);
    check($attEdit['status'] === 403, 'Spec 009: Attendant blocked from reconfiguring bay attributes (403)');

    $adminEdit = httpRequest('PUT', "{$baseUrl}/slots.php", json_encode([
        'id' => $ev1Id,
        'slotCode' => 'EV-10',
        'zone' => 'ev_annex',
        'parkingTypeId' => 'sticker',
        'floorLevel' => 'North Deck 2',
        'notes' => 'Fast charger bay',
        'status' => 'available',
    ]), $cookieAdmin);
    check($adminEdit['status'] === 200, 'Spec 009: Admin reconfigures bay EV-01 -> EV-10 (200)');

    // 7. Public occupancy reflects custom zone dynamically
    $pubOcc = httpRequest('GET', "{$baseUrl}/public_occupancy.php", null, $cookieAnon);
    $hasEvZone = false;
    foreach (($pubOcc['json']['zones'] ?? []) as $pz) {
        if (($pz['zone'] ?? '') === 'ev_annex' && (int) ($pz['total'] ?? 0) === 3) {
            $hasEvZone = true;
            break;
        }
    }
    check($pubOcc['status'] === 200 && $hasEvZone, 'Spec 009: Public occupancy dynamically includes custom zone ev_annex (3 bays)');

    // 8. Admin deletes all 3 unused EV bays, then cleanly deletes empty zone ev_annex
    $deletedAll = true;
    foreach ($createdIds as $cid) {
        $d = httpRequest('DELETE', "{$baseUrl}/slots.php?id=" . (int) $cid, null, $cookieAdmin);
        if ($d['status'] !== 200) {
            $deletedAll = false;
        }
    }
    check($deletedAll, 'Spec 009: Admin deletes unused custom bays cleanly (200)');

    $zoneDelOk = httpRequest('DELETE', "{$baseUrl}/zones.php?id=ev_annex", null, $cookieAdmin);
    check($zoneDelOk['status'] === 200, 'Spec 009: Admin deletes empty custom zone ev_annex (200)');

    // 9. Dynamic campus settings GET (public) & PUT (admin-only)
    $setPub = httpRequest('GET', "{$baseUrl}/settings.php", null, $cookieAnon);
    check(
        $setPub['status'] === 200
        && (int) ($setPub['json']['settings']['defaultHoldMinutes'] ?? 0) === 30
        && !isset($setPub['json']['settings']['integrations']),
        'Spec 009: Public GET /api/settings.php returns operational defaults without admin-only fields'
    );

    $setDenied = httpRequest('PUT', "{$baseUrl}/settings.php", json_encode([
        'campusName' => 'Hacked Campus',
        'campusAddress' => 'Nowhere',
    ]), $cookieCustomer);
    check($setDenied['status'] === 403, 'Spec 009: Customer PUT /api/settings.php denied (403)');

    $setSave = httpRequest('PUT', "{$baseUrl}/settings.php", json_encode([
        'campusName' => "Bestlink College of the Philippines — Millionaire's Village Campus",
        'campusAddress' => "Lot 762, Topaz & Sapphire St., Millionaire's Village, Novaliches, QC",
        'defaultHoldMinutes' => 45,
        'lostTicketFee' => 75,
        'kioskLowThreshold' => 6,
        'barrierWebhookUrl' => '',
    ]), $cookieAdmin);
    check(
        $setSave['status'] === 200
        && (int) ($setSave['json']['settings']['defaultHoldMinutes'] ?? 0) === 45
        && (float) ($setSave['json']['settings']['lostTicketFee'] ?? 0) === 75.0,
        'Spec 009: Admin updates dynamic campus settings (hold=45m, lostFee=₱75)'
    );

    // Restore default 30m / ₱50 settings cleanly
    httpRequest('PUT', "{$baseUrl}/settings.php", json_encode([
        'campusName' => "Bestlink College of the Philippines — Millionaire's Village Campus",
        'campusAddress' => "Lot 762, cor. Topaz St. & Sapphire St., Millionaire's Village, Brgy. San Agustin, Novaliches, QC",
        'defaultHoldMinutes' => 30,
        'lostTicketFee' => 50,
        'kioskLowThreshold' => 5,
        'barrierWebhookUrl' => '',
    ]), $cookieAdmin);

    // 10. Payment webhook rejects unconfigured / invalid signature cleanly
    $whNoSecret = httpRequest('POST', "{$baseUrl}/payment_webhook.php", json_encode([
        'referenceNumber' => 'BCP-TEST-0001',
        'paymentMethod' => 'gcash',
    ]), $cookieAnon);
    check(
        in_array($whNoSecret['status'], [401, 503], true),
        'Spec 009: Payment webhook enforces secret configuration / HMAC signature check (401/503)'
    );
}
