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
$identifier = trim((string) ($data['identifier'] ?? $data['email'] ?? $data['username'] ?? ''));
$password = (string) ($data['password'] ?? '');

if ($identifier === '' || $password === '') {
    jsonError('Email or username and password are required.', 400, 'VALIDATION_ERROR');
}

try {
    $pdo = getDbConnection();
    enforceRateLimit($pdo, 'login', $identifier, 5, 600);

    $stmt = $pdo->prepare(
        'SELECT id, full_name, username, email, password_hash, role, phone, department_or_course, address, avatar_url
         FROM users
         WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)
         LIMIT 1'
    );
    $stmt->execute([$identifier, $identifier]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($password, (string) $row['password_hash'])) {
        recordRateLimitFailure($pdo, 'login', $identifier, 600);
        jsonError('Invalid email/username or password.', 401, 'INVALID_CREDENTIALS');
    }

    clearRateLimit($pdo, 'login', $identifier);
    session_regenerate_id(true);
    $user = formatUserPayload($row);
    $_SESSION['user'] = $user;

    jsonResponse([
        'message' => 'Login successful.',
        'user' => $user,
    ]);
} catch (PDOException $e) {
    jsonError('Unable to complete login.', 500, 'INTERNAL_ERROR');
}
