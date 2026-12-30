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
$fullName = requiredString($data, 'fullName', 'Full name', 2, 120);
$email = strtolower(requiredString($data, 'email', 'Email', 5, 160));
$password = (string) ($data['password'] ?? '');
$confirmPassword = (string) ($data['confirmPassword'] ?? '');
$phone = optionalString($data, 'phone', 32);
$departmentOrCourse = optionalString($data, 'departmentOrCourse', 120);
$address = optionalString($data, 'address', 255);

if (!isValidEmail($email)) {
    jsonError('Please provide a valid email address.', 400, 'VALIDATION_ERROR', ['field' => 'email']);
}
if (strlen($password) < 8) {
    jsonError('Password must be at least 8 characters long.', 400, 'VALIDATION_ERROR', ['field' => 'password']);
}
if ($password !== $confirmPassword) {
    jsonError('Passwords do not match.', 400, 'PASSWORD_MISMATCH', ['field' => 'confirmPassword']);
}

$rawUsername = trim((string) ($data['username'] ?? ''));
if ($rawUsername === '') {
    $prefix = preg_replace('/[^a-z0-9_]/', '_', strtolower(strstr($email, '@', true) ?: 'user')) ?? 'user';
    $rawUsername = substr($prefix, 0, 40) . '_' . substr(bin2hex(random_bytes(2)), 0, 4);
}

try {
    $pdo = getDbConnection();
    enforceRateLimit($pdo, 'signup', 'ip', 10, 600);
    $check = $pdo->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1');
    $check->execute([$email, $rawUsername]);
    if ($check->fetch()) {
        recordRateLimitFailure($pdo, 'signup', 'ip', 600);
        jsonError('An account with that email or username already exists.', 409, 'DUPLICATE_ACCOUNT');
    }

    $passwordHash = password_hash($password, PASSWORD_BCRYPT);
    $stmt = $pdo->prepare(
        'INSERT INTO users (full_name, username, email, password_hash, role, phone, department_or_course, address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([$fullName, $rawUsername, $email, $passwordHash, 'customer', $phone, $departmentOrCourse, $address]);

    $userId = (int) $pdo->lastInsertId();
    $user = [
        'id' => $userId,
        'fullName' => $fullName,
        'username' => $rawUsername,
        'email' => $email,
        'role' => 'customer',
        'phone' => $phone,
        'departmentOrCourse' => $departmentOrCourse,
        'address' => $address,
        'avatarUrl' => null,
    ];

    jsonResponse([
        'message' => 'Account created successfully.',
        'user' => $user,
    ], 201);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        jsonError('An account with that email or username already exists.', 409, 'DUPLICATE_ACCOUNT');
    }
    jsonError('Unable to create account.', 500, 'INTERNAL_ERROR');
}
