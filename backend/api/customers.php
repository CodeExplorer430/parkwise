<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/validators.php';
require_once __DIR__ . '/../lib/audit_helper.php';

bootstrapApi(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$admin = requireRole(['admin']);

function formatCustomerRow(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'fullName' => (string) $row['full_name'],
        'username' => (string) $row['username'],
        'email' => (string) $row['email'],
        'role' => (string) $row['role'],
        'phone' => (string) ($row['phone'] ?? ''),
        'departmentOrCourse' => (string) ($row['department_or_course'] ?? ''),
        'address' => (string) ($row['address'] ?? ''),
        'avatarUrl' => isset($row['avatar_url']) && $row['avatar_url'] !== '' ? (string) $row['avatar_url'] : null,
        'vehicleCount' => (int) ($row['vehicle_count'] ?? 0),
        'sessionCount' => (int) ($row['session_count'] ?? 0),
        'totalSpent' => round((float) ($row['total_spent'] ?? 0), 2),
        'createdAt' => (string) ($row['created_at'] ?? ''),
    ];
}

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $sql = 'SELECT u.id, u.full_name, u.username, u.email, u.role, u.phone,
                       u.department_or_course, u.address, u.avatar_url, u.created_at,
                       (SELECT COUNT(*) FROM vehicles v WHERE v.user_id = u.id) AS vehicle_count,
                       (SELECT COUNT(*) FROM parking_sessions ps JOIN vehicles v ON v.id = ps.vehicle_id WHERE v.user_id = u.id) AS session_count,
                       (SELECT COALESCE(SUM(ps.amount_due), 0) FROM parking_sessions ps JOIN vehicles v ON v.id = ps.vehicle_id WHERE v.user_id = u.id AND ps.status = \'completed\') AS total_spent
                FROM users u
                ORDER BY u.role ASC, u.full_name ASC';
        $rows = $pdo->query($sql)->fetchAll();
        jsonResponse(['customers' => array_map('formatCustomerRow', $rows)]);
    }

    if ($method === 'POST') {
        $data = readJsonBody();
        $fullName = requiredString($data, 'fullName', 'Full name', 2, 120);
        $email = strtolower(requiredString($data, 'email', 'Email', 5, 160));
        $role = (string) ($data['role'] ?? 'customer');
        $password = (string) ($data['password'] ?? '');
        $phone = optionalString($data, 'phone', 32);
        $department = optionalString($data, 'departmentOrCourse', 120);
        $address = optionalString($data, 'address', 255);

        if (!isValidEmail($email)) {
            jsonError('Valid email address is required.', 400, 'VALIDATION_ERROR');
        }
        if (!in_array($role, VALID_USER_ROLES, true)) {
            jsonError('Role must be admin, attendant, or customer.', 400, 'VALIDATION_ERROR');
        }
        if (strlen($password) < 8) {
            jsonError('Password must be at least 8 characters.', 400, 'VALIDATION_ERROR');
        }

        $username = trim((string) ($data['username'] ?? ''));
        if ($username === '') {
            $prefix = preg_replace('/[^a-z0-9_]/', '_', strtolower(strstr($email, '@', true) ?: 'user')) ?? 'user';
            $username = substr($prefix, 0, 40) . '_' . substr(bin2hex(random_bytes(2)), 0, 4);
        }

        $dup = $pdo->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1');
        $dup->execute([$email, $username]);
        if ($dup->fetch()) {
            jsonError('Email or username already exists.', 409, 'DUPLICATE_ACCOUNT');
        }

        $stmt = $pdo->prepare(
            'INSERT INTO users (full_name, username, email, password_hash, role, phone, department_or_course, address)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$fullName, $username, $email, password_hash($password, PASSWORD_BCRYPT), $role, $phone, $department, $address]);

        jsonResponse(['message' => 'User account created.', 'id' => (int) $pdo->lastInsertId()], 201);
    }

    if ($method === 'PUT') {
        $data = readJsonBody();
        $id = (int) ($data['id'] ?? 0);
        if ($id <= 0) {
            jsonError('Valid user id is required.', 400, 'VALIDATION_ERROR');
        }

        $fullName = requiredString($data, 'fullName', 'Full name', 2, 120);
        $role = (string) ($data['role'] ?? 'customer');
        $phone = optionalString($data, 'phone', 32);
        $department = optionalString($data, 'departmentOrCourse', 120);
        $address = optionalString($data, 'address', 255);

        if (!in_array($role, VALID_USER_ROLES, true)) {
            jsonError('Role must be admin, attendant, or customer.', 400, 'VALIDATION_ERROR');
        }
        if ($id === (int) $admin['id'] && $role !== 'admin') {
            jsonError('You cannot downgrade your own admin role.', 409, 'SELF_ROLE_LOCK');
        }

        $newPassword = (string) ($data['newPassword'] ?? '');
        if ($newPassword !== '' && strlen($newPassword) < 8) {
            jsonError('New password must be at least 8 characters.', 400, 'VALIDATION_ERROR');
        }

        if ($newPassword !== '') {
            $stmt = $pdo->prepare(
                'UPDATE users SET full_name = ?, role = ?, phone = ?, department_or_course = ?, address = ?, password_hash = ?, updated_at = ? WHERE id = ?'
            );
            $stmt->execute([
                $fullName, $role, $phone, $department, $address,
                password_hash($newPassword, PASSWORD_BCRYPT), nowTimestamp(), $id,
            ]);
        } else {
            $stmt = $pdo->prepare(
                'UPDATE users SET full_name = ?, role = ?, phone = ?, department_or_course = ?, address = ?, updated_at = ? WHERE id = ?'
            );
            $stmt->execute([$fullName, $role, $phone, $department, $address, nowTimestamp(), $id]);
        }
        if ($stmt->rowCount() === 0) {
            jsonError('User account not found.', 404, 'NOT_FOUND');
        }
        if ($newPassword !== '') {
            recordAuditLog($pdo, $admin, 'ADMIN_PASSWORD_RESET', "User #{$id} ({$fullName})", 'Administrator reset user password.');
        }

        jsonResponse(['message' => $newPassword !== '' ? 'User account & password updated.' : 'User account updated.']);
    }

    if ($method === 'DELETE') {
        $id = (int) ($_GET['id'] ?? 0);
        if ($id <= 0) {
            jsonError('Valid user id is required.', 400, 'VALIDATION_ERROR');
        }
        if ($id === (int) $admin['id']) {
            jsonError('You cannot delete your own active administrator account.', 409, 'SELF_DELETE_LOCK');
        }

        $targetStmt = $pdo->prepare('SELECT role FROM users WHERE id = ? LIMIT 1');
        $targetStmt->execute([$id]);
        $target = $targetStmt->fetch();
        if (!$target) {
            jsonError('User account not found.', 404, 'NOT_FOUND');
        }
        if ($target['role'] === 'admin') {
            $adminCount = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn();
            if ($adminCount <= 1) {
                jsonError('Cannot delete the last remaining campus administrator.', 409, 'LAST_ADMIN_LOCK');
            }
        }

        $parkedCheck = $pdo->prepare(
            'SELECT COUNT(*) FROM parking_sessions ps
             JOIN vehicles v ON v.id = ps.vehicle_id
             WHERE v.user_id = ? AND ps.status = \'parked\''
        );
        $parkedCheck->execute([$id]);
        if ((int) $parkedCheck->fetchColumn() > 0) {
            jsonError('Cannot delete user while one of their vehicles is currently parked on campus.', 409, 'ACTIVE_SESSION_BLOCK');
        }

        $stmt = $pdo->prepare('DELETE FROM users WHERE id = ?');
        $stmt->execute([$id]);
        jsonResponse(['message' => 'User account deleted.']);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    jsonError('Customer management request failed.', 500, 'INTERNAL_ERROR');
}
