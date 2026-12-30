<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';

bootstrapApi(['GET', 'OPTIONS']);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
}

requireRole(['admin']);

try {
    $pdo = getDbConnection();
    $limit = max(10, min(200, (int) ($_GET['limit'] ?? 100)));
    $stmt = $pdo->prepare(
        'SELECT id, actor_user_id, actor_name, action, target, details, created_at
         FROM audit_logs
         ORDER BY id DESC
         LIMIT ' . $limit
    );
    $stmt->execute();
    $logs = array_map(static fn (array $r): array => [
        'id' => (int) $r['id'],
        'actorUserId' => $r['actor_user_id'] !== null ? (int) $r['actor_user_id'] : null,
        'actorName' => (string) $r['actor_name'],
        'action' => (string) $r['action'],
        'target' => (string) $r['target'],
        'details' => (string) $r['details'],
        'createdAt' => (string) $r['created_at'],
    ], $stmt->fetchAll());

    jsonResponse(['logs' => $logs]);
} catch (PDOException $e) {
    jsonError('Unable to load audit logs.', 500, 'INTERNAL_ERROR');
}
