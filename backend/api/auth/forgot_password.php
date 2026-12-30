<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_once __DIR__ . '/../../lib/validators.php';

bootstrapApi(['POST', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

$data = readJsonBody();
$email = strtolower(trim((string) ($data['email'] ?? '')));
if (!isValidEmail($email)) {
    jsonError('Please enter a valid registered email address.', 400, 'VALIDATION_ERROR', ['field' => 'email']);
}

try {
    $pdo = getDbConnection();
    $stmt = $pdo->prepare('SELECT id, email FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user) {
        jsonResponse([
            'message' => 'If an account matches that email, a 15-minute password reset code has been issued.',
        ]);
    }

    $plainCode = strtoupper(bin2hex(random_bytes(4))); // 8-char hex recovery code
    $tokenHash = hash('sha256', $plainCode);
    $expiresAt = date('Y-m-d H:i:s', time() + 900);

    // Invalidate prior unused tokens for this user
    $pdo->prepare('UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL')
        ->execute([nowTimestamp(), (int) $user['id']]);

    $ins = $pdo->prepare(
        'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
    );
    $ins->execute([(int) $user['id'], $tokenHash, $expiresAt]);

    // Local/XAMPP/Docker campus mode has no SMTP relay; surface the short-lived recovery code cleanly
    // unless explicitly disabled via PARKWISE_HIDE_LOCAL_RESET_CODE=true.
    $payload = [
        'message' => 'Password reset code generated (valid for 15 minutes).',
        'expiresAt' => $expiresAt,
    ];
    if (getenv('PARKWISE_HIDE_LOCAL_RESET_CODE') !== 'true') {
        $payload['localResetCode'] = $plainCode;
    }

    jsonResponse($payload);
} catch (PDOException $e) {
    jsonError('Unable to initiate password recovery.', 500, 'INTERNAL_ERROR');
}
