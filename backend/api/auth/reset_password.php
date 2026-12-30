<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_once __DIR__ . '/../../lib/validators.php';
require_once __DIR__ . '/../../lib/rate_limit.php';

bootstrapApi(['POST', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

$data = readJsonBody();
$email = strtolower(trim((string) ($data['email'] ?? '')));
$code = strtoupper(trim((string) ($data['code'] ?? '')));
$newPassword = (string) ($data['newPassword'] ?? '');
$confirmPassword = (string) ($data['confirmPassword'] ?? '');

if (!isValidEmail($email)) {
    jsonError('Valid email address is required.', 400, 'VALIDATION_ERROR', ['field' => 'email']);
}
if ($code === '') {
    jsonError('Recovery code is required.', 400, 'VALIDATION_ERROR', ['field' => 'code']);
}
if (strlen($newPassword) < 8) {
    jsonError('New password must be at least 8 characters long.', 400, 'VALIDATION_ERROR', ['field' => 'newPassword']);
}
if ($newPassword !== $confirmPassword) {
    jsonError('Passwords do not match.', 400, 'PASSWORD_MISMATCH', ['field' => 'confirmPassword']);
}

try {
    $pdo = getDbConnection();
    enforceRateLimit($pdo, 'reset_password', $email, 5, 600);
    $tokenHash = hash('sha256', $code);
    $now = nowTimestamp();

    $stmt = $pdo->prepare(
        'SELECT prt.id AS token_id, prt.user_id, prt.expires_at, prt.used_at
         FROM password_reset_tokens prt
         JOIN users u ON u.id = prt.user_id
         WHERE LOWER(u.email) = LOWER(?) AND prt.token_hash = ?
         ORDER BY prt.id DESC LIMIT 1'
    );
    $stmt->execute([$email, $tokenHash]);
    $row = $stmt->fetch();

    if (!$row || $row['used_at'] !== null || strtotime((string) $row['expires_at']) < time()) {
        recordRateLimitFailure($pdo, 'reset_password', $email, 600);
        jsonError('Recovery code is invalid or has expired.', 400, 'INVALID_RESET_TOKEN');
    }
    clearRateLimit($pdo, 'reset_password', $email);

    $pdo->beginTransaction();
    try {
        $hash = password_hash($newPassword, PASSWORD_BCRYPT);
        $pdo->prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
            ->execute([$hash, $now, (int) $row['user_id']]);
        $pdo->prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?')
            ->execute([$now, (int) $row['token_id']]);
        $pdo->commit();
    } catch (Throwable $txErr) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $txErr;
    }

    jsonResponse(['message' => 'Password updated successfully. You may now sign in.']);
} catch (PDOException $e) {
    jsonError('Unable to reset password.', 500, 'INTERNAL_ERROR');
}
