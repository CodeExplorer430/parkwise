<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_once __DIR__ . '/../../lib/validators.php';

bootstrapApi(['GET', 'PUT', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $sessionUser = getCurrentUser();
    if ($sessionUser === null) {
        jsonResponse(['user' => null]);
    }

    try {
        $pdo = getDbConnection();
        $stmt = $pdo->prepare(
            'SELECT id, full_name, username, email, role, phone, department_or_course, address
             FROM users WHERE id = ? LIMIT 1'
        );
        $stmt->execute([(int) $sessionUser['id']]);
        $row = $stmt->fetch();
        if (!$row) {
            $_SESSION = [];
            jsonResponse(['user' => null]);
        }
        $user = formatUserPayload($row);
        $_SESSION['user'] = $user;
        jsonResponse(['user' => $user]);
    } catch (PDOException $e) {
        jsonError('Unable to load user profile.', 500, 'INTERNAL_ERROR');
    }
}

if ($method === 'PUT') {
    $sessionUser = requireAuth();
    $data = readJsonBody();

    $fullName = requiredString($data, 'fullName', 'Full name', 2, 120);
    $phone = optionalString($data, 'phone', 32);
    $departmentOrCourse = optionalString($data, 'departmentOrCourse', 120);
    $address = optionalString($data, 'address', 255);

    try {
        $pdo = getDbConnection();
        $stmt = $pdo->prepare(
            'UPDATE users
             SET full_name = ?, phone = ?, department_or_course = ?, address = ?, updated_at = ?
             WHERE id = ?'
        );
        $stmt->execute([$fullName, $phone, $departmentOrCourse, $address, nowTimestamp(), (int) $sessionUser['id']]);

        $fetch = $pdo->prepare(
            'SELECT id, full_name, username, email, role, phone, department_or_course, address
             FROM users WHERE id = ? LIMIT 1'
        );
        $fetch->execute([(int) $sessionUser['id']]);
        $updated = formatUserPayload($fetch->fetch());
        $_SESSION['user'] = $updated;

        jsonResponse([
            'message' => 'Profile updated successfully.',
            'user' => $updated,
        ]);
    } catch (PDOException $e) {
        jsonError('Unable to update profile.', 500, 'INTERNAL_ERROR');
    }
}

jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
