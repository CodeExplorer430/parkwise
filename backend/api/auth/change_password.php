<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_once __DIR__ . '/../../lib/validators.php';
require_once __DIR__ . '/../../lib/audit_helper.php';

bootstrapApi(['PUT', 'POST', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'PUT';
if (!in_array($method, ['PUT', 'POST'], true)) {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

$sessionUser = requireAuth();
$data = readJsonBody();

$currentPassword = (string) ($data['currentPassword'] ?? '');
$newPassword = (string) ($data['newPassword'] ?? '');
$confirmPassword = (string) ($data['confirmPassword'] ?? '');

if ($currentPassword === '') {
    jsonError('Current password is required.', 400, 'VALIDATION_ERROR', ['field' => 'currentPassword']);
}
if (strlen($newPassword) < 8) {
    jsonError('New password must be at least 8 characters long.', 400, 'VALIDATION_ERROR', ['field' => 'newPassword']);
}
if ($newPassword !== $confirmPassword) {
    jsonError('New password and confirmation do not match.', 400, 'PASSWORD_MISMATCH', ['field' => 'confirmPassword']);
}
if ($currentPassword === $newPassword) {
    jsonError('New password must be different from your current password.', 400, 'VALIDATION_ERROR', ['field' => 'newPassword']);
}

try {
    $pdo = getDbConnection();
    $stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([(int) $sessionUser['id']]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($currentPassword, (string) $row['password_hash'])) {
        jsonError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS', ['field' => 'currentPassword']);
    }

    $pdo->prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
        ->execute([password_hash($newPassword, PASSWORD_BCRYPT), nowTimestamp(), (int) $sessionUser['id']]);

    session_regenerate_id(true);
    recordAuditLog($pdo, $sessionUser, 'PASSWORD_CHANGED', (string) $sessionUser['email'], 'User updated own account password.');

    jsonResponse(['message' => 'Password updated successfully.']);
} catch (PDOException $e) {
    jsonError('Unable to update password.', 500, 'INTERNAL_ERROR');
}
