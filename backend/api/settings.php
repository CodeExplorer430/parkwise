<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/settings_helper.php';
require_once __DIR__ . '/../lib/mailer.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['GET', 'PUT', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $settings = getCampusSettings($pdo);
        $user = getCurrentUser();
        $isAdmin = $user !== null && ($user['role'] ?? '') === 'admin';

        $publicPayload = [
            'campusName' => $settings['campusName'],
            'campusAddress' => $settings['campusAddress'],
            'defaultHoldMinutes' => $settings['defaultHoldMinutes'],
            'lostTicketFee' => $settings['lostTicketFee'],
            'kioskLowThreshold' => $settings['kioskLowThreshold'],
        ];

        if ($isAdmin) {
            $publicPayload['barrierWebhookUrl'] = $settings['barrierWebhookUrl'];
            $publicPayload['integrations'] = [
                'mailerMode' => getMailerMode(),
                'paymentWebhookConfigured' => trim((string) (getenv('PAYMONGO_WEBHOOK_SECRET') ?: '')) !== '',
                'barrierWebhookConfigured' => $settings['barrierWebhookUrl'] !== '',
            ];
        }

        jsonResponse(['settings' => $publicPayload]);
    }

    if ($method === 'PUT') {
        $actor = requireRole(['admin']);
        $data = readJsonBody();

        $campusName = requiredString($data, 'campusName', 'Campus name', 3, 140);
        $campusAddress = requiredString($data, 'campusAddress', 'Campus address', 3, 220);
        $defaultHoldMinutes = max(10, min(120, (int) ($data['defaultHoldMinutes'] ?? 30)));
        $lostTicketFee = positiveFloat($data['lostTicketFee'] ?? 50, 'lostTicketFee', true);
        if ($lostTicketFee > 2000.0) {
            jsonError('Lost ticket fee cannot exceed ₱2,000.00.', 400, 'VALIDATION_ERROR', ['field' => 'lostTicketFee']);
        }
        $kioskLowThreshold = max(1, min(50, (int) ($data['kioskLowThreshold'] ?? 5)));
        $barrierWebhookUrl = optionalString($data, 'barrierWebhookUrl', 255);
        if (!isSafeWebhookUrl($barrierWebhookUrl)) {
            jsonError('Barrier webhook URL must be a valid http(s) endpoint.', 400, 'VALIDATION_ERROR', ['field' => 'barrierWebhookUrl']);
        }

        $pairs = [
            'campus_name' => $campusName,
            'campus_address' => $campusAddress,
            'default_hold_minutes' => (string) $defaultHoldMinutes,
            'lost_ticket_fee' => number_format($lostTicketFee, 2, '.', ''),
            'kiosk_low_threshold' => (string) $kioskLowThreshold,
            'barrier_webhook_url' => $barrierWebhookUrl,
        ];

        $isMysql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
        $sql = $isMysql
            ? 'INSERT INTO system_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = VALUES(updated_at)'
            : 'INSERT INTO system_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)
               ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at';
        $stmt = $pdo->prepare($sql);
        $now = nowTimestamp();
        foreach ($pairs as $k => $v) {
            $stmt->execute([$k, $v, $now]);
        }

        recordAuditLog(
            $pdo,
            $actor,
            'SETTINGS_UPDATED',
            'system_settings',
            sprintf('hold=%dm, lostFee=%.2f, kioskLow=%d', $defaultHoldMinutes, $lostTicketFee, $kioskLowThreshold)
        );
        jsonResponse([
            'message' => 'Campus operational settings saved.',
            'settings' => array_merge(getCampusSettings($pdo), [
                'integrations' => [
                    'mailerMode' => getMailerMode(),
                    'paymentWebhookConfigured' => trim((string) (getenv('PAYMONGO_WEBHOOK_SECRET') ?: '')) !== '',
                    'barrierWebhookConfigured' => $barrierWebhookUrl !== '',
                ],
            ]),
        ]);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    jsonError('Campus settings request failed.', 500, 'INTERNAL_ERROR');
}
