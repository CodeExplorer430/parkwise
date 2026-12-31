<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/fee_calculator.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/session_helpers.php';
require_once __DIR__ . '/../lib/settings_helper.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['POST', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

$secret = trim((string) (getenv('PAYMONGO_WEBHOOK_SECRET') ?: ''));
if ($secret === '') {
    jsonError(
        'Payment webhook is disabled. Set PAYMONGO_WEBHOOK_SECRET on the server to enable automatic GCash/Maya settlement.',
        503,
        'WEBHOOK_NOT_CONFIGURED'
    );
}

$rawBody = file_get_contents('php://input');
if ($rawBody === false || trim($rawBody) === '') {
    jsonError('Empty webhook payload.', 400, 'VALIDATION_ERROR');
}

$sigHeader = trim((string) ($_SERVER['HTTP_X_PARKWISE_SIGNATURE'] ?? $_SERVER['HTTP_PAYMONGO_SIGNATURE'] ?? ''));
if ($sigHeader === '') {
    jsonError('Missing webhook signature header.', 401, 'INVALID_SIGNATURE');
}

// Supports raw hex HMAC-SHA256 ("<hex>") or PayMongo "t=<ts>,te=<hex>,li=<hex>" header format
$validSig = false;
if (str_contains($sigHeader, '=')) {
    $parts = [];
    foreach (explode(',', $sigHeader) as $segment) {
        $kv = explode('=', trim($segment), 2);
        if (count($kv) === 2) {
            $parts[trim($kv[0])] = trim($kv[1]);
        }
    }
    $ts = $parts['t'] ?? '';
    $expected = hash_hmac('sha256', "{$ts}.{$rawBody}", $secret);
    $candidate = $parts['li'] ?? $parts['te'] ?? '';
    $validSig = $ts !== '' && $candidate !== '' && hash_equals($expected, $candidate);
} else {
    $expected = hash_hmac('sha256', $rawBody, $secret);
    $validSig = hash_equals($expected, $sigHeader);
}

if (!$validSig) {
    jsonError('Invalid webhook signature.', 401, 'INVALID_SIGNATURE');
}

$payload = json_decode($rawBody, true);
if (!is_array($payload)) {
    jsonError('Invalid JSON payload.', 400, 'INVALID_JSON');
}

$ref = trim((string) ($payload['referenceNumber'] ?? $payload['data']['attributes']['metadata']['referenceNumber'] ?? ''));
$methodRaw = strtolower(trim((string) ($payload['paymentMethod'] ?? 'gcash')));
$paymentMethod = in_array($methodRaw, ['gcash', 'maya'], true) ? $methodRaw : 'gcash';
$gatewayRef = optionalString($payload, 'gatewayReference', 80);

if ($ref === '') {
    jsonError('Webhook payload must include referenceNumber.', 400, 'VALIDATION_ERROR');
}

try {
    $pdo = getDbConnection();
    $forUpdate = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? ' FOR UPDATE' : '';

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare(sessionSelectBase() . " WHERE UPPER(ps.reference_number) = UPPER(?) LIMIT 1{$forUpdate}");
        $stmt->execute([$ref]);
        $row = $stmt->fetch();
        if (!$row) {
            $pdo->rollBack();
            jsonError('Referenced parking session not found.', 404, 'SESSION_NOT_FOUND');
        }
        if ($row['status'] !== 'parked') {
            $pdo->commit();
            jsonResponse(['message' => 'Session already settled.', 'session' => formatSessionRow($row)], 200);
        }

        $exitTime = nowTimestamp();
        $durationMinutes = calculateDurationMinutes((string) $row['entry_time'], $exitTime);
        $amountDue = computeParkingFee(
            $durationMinutes,
            (string) $row['pass_category'],
            (float) $row['base_rate'],
            (float) $row['hourly_rate'],
            (float) $row['max_daily'],
            (int) $row['sticker_discount_pct'],
            (float) $row['multiplier'],
            (int) ($row['grace_minutes'] ?? 0)
        );
        $receiptNumber = generateReceiptNumber();
        $isExempt = $amountDue <= 0.0;
        $notes = trim(((string) ($row['notes'] ?? '')) . ($gatewayRef !== '' ? " [Webhook {$gatewayRef}]" : ' [Webhook settled]'));

        $pdo->prepare(
            'UPDATE parking_sessions
             SET exit_time = ?, duration_minutes = ?, amount_due = ?, payment_method = ?,
                 payment_status = ?, receipt_number = ?, status = \'completed\', notes = ?
             WHERE id = ?'
        )->execute([
            $exitTime,
            $durationMinutes,
            $amountDue,
            $isExempt ? 'exempt' : $paymentMethod,
            $isExempt ? 'exempt' : 'paid',
            $receiptNumber,
            substr($notes, 0, 255),
            (int) $row['id'],
        ]);

        $pdo->prepare('UPDATE parking_slots SET status = \'available\', current_session_id = NULL, updated_at = ? WHERE id = ?')
            ->execute([$exitTime, (int) $row['slot_id']]);

        $pdo->commit();
        recordAuditLog(
            $pdo,
            ['id' => null, 'fullName' => 'Payment Webhook'],
            'PAYMENT_WEBHOOK_SETTLED',
            (string) $row['reference_number'],
            sprintf('%s ₱%.2f (%s)', strtoupper($paymentMethod), $amountDue, $receiptNumber)
        );
        fireBarrierWebhook($pdo, 'gate.exit', [
            'referenceNumber' => (string) $row['reference_number'],
            'plateNumber' => (string) $row['plate_number'],
            'slotCode' => (string) $row['slot_code'],
            'receiptNumber' => $receiptNumber,
        ]);

        $done = $pdo->prepare(sessionSelectBase() . ' WHERE ps.id = ? LIMIT 1');
        $done->execute([(int) $row['id']]);
        jsonResponse(['message' => 'Session settled via payment webhook.', 'session' => formatSessionRow($done->fetch())]);
    } catch (Throwable $txErr) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $txErr;
    }
} catch (PDOException $e) {
    jsonError('Payment webhook processing failed.', 500, 'INTERNAL_ERROR');
}
