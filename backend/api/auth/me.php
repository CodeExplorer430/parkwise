<?php
declare(strict_types=1);

require_once __DIR__ . '/../../config/bootstrap.php';
require_once __DIR__ . '/../../lib/validators.php';

bootstrapApi(['GET', 'PUT', 'DELETE', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $sessionUser = getCurrentUser();
    if ($sessionUser === null) {
        jsonResponse(['user' => null]);
    }

    try {
        $pdo = getDbConnection();
        $stmt = $pdo->prepare(
            'SELECT id, full_name, username, email, role, phone, department_or_course, address, avatar_url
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
    $hasAvatarKey = array_key_exists('avatarUrl', $data);
    $avatarUrl = $hasAvatarKey ? validateAvatarDataUrl($data['avatarUrl']) : null;

    try {
        $pdo = getDbConnection();
        if ($hasAvatarKey) {
            $stmt = $pdo->prepare(
                'UPDATE users
                 SET full_name = ?, phone = ?, department_or_course = ?, address = ?, avatar_url = ?, updated_at = ?
                 WHERE id = ?'
            );
            $stmt->execute([$fullName, $phone, $departmentOrCourse, $address, $avatarUrl, nowTimestamp(), (int) $sessionUser['id']]);
        } else {
            $stmt = $pdo->prepare(
                'UPDATE users
                 SET full_name = ?, phone = ?, department_or_course = ?, address = ?, updated_at = ?
                 WHERE id = ?'
            );
            $stmt->execute([$fullName, $phone, $departmentOrCourse, $address, nowTimestamp(), (int) $sessionUser['id']]);
        }

        $fetch = $pdo->prepare(
            'SELECT id, full_name, username, email, role, phone, department_or_course, address, avatar_url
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

if ($method === 'DELETE') {
    $sessionUser = requireAuth();
    if ($sessionUser['role'] !== 'customer') {
        jsonError('Staff accounts cannot self-delete. Contact the Campus Administrator.', 403, 'FORBIDDEN');
    }
    $data = readJsonBody();
    $password = (string) ($data['password'] ?? '');
    if ($password === '') {
        jsonError('Current password is required to delete your account.', 400, 'VALIDATION_ERROR');
    }

    try {
        $pdo = getDbConnection();
        $stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([(int) $sessionUser['id']]);
        $row = $stmt->fetch();
        if (!$row || !password_verify($password, (string) $row['password_hash'])) {
            jsonError('Incorrect password confirmation.', 401, 'INVALID_CREDENTIALS');
        }

        $parkedCheck = $pdo->prepare(
            'SELECT COUNT(*) FROM parking_sessions ps
             JOIN vehicles v ON v.id = ps.vehicle_id
             WHERE v.user_id = ? AND ps.status = \'parked\''
        );
        $parkedCheck->execute([(int) $sessionUser['id']]);
        if ((int) $parkedCheck->fetchColumn() > 0) {
            jsonError('Cannot delete account while one of your vehicles is currently parked on campus.', 409, 'ACTIVE_SESSION_BLOCK');
        }

        $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([(int) $sessionUser['id']]);
        $_SESSION = [];
        session_destroy();
        jsonResponse(['message' => 'Account deleted successfully.']);
    } catch (PDOException $e) {
        jsonError('Unable to delete account.', 500, 'INTERNAL_ERROR');
    }
}

jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
