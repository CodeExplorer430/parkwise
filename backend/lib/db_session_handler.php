<?php
declare(strict_types=1);

/**
 * Pure PDO PHP SessionHandlerInterface for persistent sessions across Render free-tier restarts.
 * Compatible with MySQL 8+, MariaDB 10.4+, TiDB Cloud Serverless, and SQLite.
 */
final class DbSessionHandler implements SessionHandlerInterface
{
    private PDO $pdo;
    private int $ttlSeconds;

    public function __construct(PDO $pdo, int $ttlSeconds = 86400)
    {
        $this->pdo = $pdo;
        $this->ttlSeconds = max(300, $ttlSeconds);
    }

    public function open(string $path, string $name): bool
    {
        return true;
    }

    public function close(): bool
    {
        return true;
    }

    public function create_sid(): string
    {
        return bin2hex(random_bytes(20));
    }

    public function validateId(string $id): bool
    {
        return preg_match('/^[a-zA-Z0-9,-]{16,128}$/', $id) === 1;
    }

    public function updateTimestamp(string $id, string $data): bool
    {
        return $this->write($id, $data);
    }

    public function read(string $id): string|false
    {
        try {
            $stmt = $this->pdo->prepare('SELECT data FROM php_sessions WHERE id = ? AND expires_at >= ? LIMIT 1');
            $stmt->execute([$id, time()]);
            $row = $stmt->fetch();
            return $row ? (string) $row['data'] : '';
        } catch (Throwable $e) {
            return '';
        }
    }

    public function write(string $id, string $data): bool
    {
        try {
            $expiresAt = time() + $this->ttlSeconds;
            $driver = $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
            if ($driver === 'sqlite') {
                $stmt = $this->pdo->prepare(
                    'INSERT INTO php_sessions (id, data, expires_at) VALUES (?, ?, ?)
                     ON CONFLICT(id) DO UPDATE SET data = excluded.data, expires_at = excluded.expires_at'
                );
                return $stmt->execute([$id, $data, $expiresAt]);
            }
            $stmt = $this->pdo->prepare(
                'INSERT INTO php_sessions (id, data, expires_at) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE data = VALUES(data), expires_at = VALUES(expires_at)'
            );
            return $stmt->execute([$id, $data, $expiresAt]);
        } catch (Throwable $e) {
            return false;
        }
    }

    public function destroy(string $id): bool
    {
        try {
            $stmt = $this->pdo->prepare('DELETE FROM php_sessions WHERE id = ?');
            return $stmt->execute([$id]);
        } catch (Throwable $e) {
            return false;
        }
    }

    public function gc(int $max_lifetime): int|false
    {
        try {
            $stmt = $this->pdo->prepare('DELETE FROM php_sessions WHERE expires_at < ?');
            $stmt->execute([time()]);
            return $stmt->rowCount();
        } catch (Throwable $e) {
            return false;
        }
    }
}
