<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/bootstrap.php';
require_once __DIR__ . '/../lib/validators.php';

bootstrapApi(['GET', 'PUT', 'OPTIONS']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
requireAuth();

function formatFeeRow(array $row): array
{
    return [
        'vehicleTypeId' => (string) $row['id'],
        'vehicleTypeName' => (string) $row['name'],
        'graceMinutes' => (int) ($row['grace_minutes'] ?? 15),
        'overstayThresholdMinutes' => (int) ($row['overstay_threshold_minutes'] ?? 240),
        'baseRate' => (float) $row['base_rate'],
        'hourlyRate' => (float) $row['hourly_rate'],
        'maxDaily' => (float) $row['max_daily'],
        'stickerDiscountPct' => (int) $row['sticker_discount_pct'],
    ];
}

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $stmt = $pdo->query(
            'SELECT id, name, grace_minutes, overstay_threshold_minutes, base_rate, hourly_rate, max_daily, sticker_discount_pct
             FROM vehicle_types ORDER BY base_rate ASC, id ASC'
        );
        jsonResponse(['fees' => array_map('formatFeeRow', $stmt->fetchAll())]);
    }

    if ($method === 'PUT') {
        requireRole(['admin']);
        $data = readJsonBody();
        $fees = $data['fees'] ?? null;
        if (!is_array($fees) || $fees === []) {
            jsonError('A non-empty fees array is required.', 400, 'VALIDATION_ERROR');
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'UPDATE vehicle_types
                 SET grace_minutes = ?, overstay_threshold_minutes = ?, base_rate = ?, hourly_rate = ?, max_daily = ?, sticker_discount_pct = ?
                 WHERE id = ?'
            );

            foreach ($fees as $item) {
                if (!is_array($item)) {
                    $pdo->rollBack();
                    jsonError('Each fee entry must be an object.', 400, 'VALIDATION_ERROR');
                }
                $id = trim((string) ($item['vehicleTypeId'] ?? ''));
                if ($id === '') {
                    $pdo->rollBack();
                    jsonError('vehicleTypeId is required for every fee item.', 400, 'VALIDATION_ERROR');
                }
                $grace = max(0, min(180, (int) ($item['graceMinutes'] ?? 15)));
                $overstay = max(30, min(1440, (int) ($item['overstayThresholdMinutes'] ?? 240)));
                $baseRate = positiveFloat($item['baseRate'] ?? null, 'baseRate', true);
                $hourlyRate = positiveFloat($item['hourlyRate'] ?? null, 'hourlyRate', true);
                $maxDaily = positiveFloat($item['maxDaily'] ?? null, 'maxDaily', true);
                $discount = (int) ($item['stickerDiscountPct'] ?? 50);
                if ($discount < 0 || $discount > 100) {
                    $pdo->rollBack();
                    jsonError('stickerDiscountPct must be between 0 and 100.', 400, 'VALIDATION_ERROR');
                }

                $stmt->execute([$grace, $overstay, $baseRate, $hourlyRate, $maxDaily, $discount, $id]);
            }

            $pdo->commit();
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $txErr;
        }

        $updated = $pdo->query(
            'SELECT id, name, grace_minutes, overstay_threshold_minutes, base_rate, hourly_rate, max_daily, sticker_discount_pct
             FROM vehicle_types ORDER BY base_rate ASC, id ASC'
        );
        jsonResponse([
            'message' => 'Fee structures updated successfully.',
            'fees' => array_map('formatFeeRow', $updated->fetchAll()),
        ]);
    }

    jsonError('Method not allowed.', 405, 'METHOD_NOT_ALLOWED');
} catch (PDOException $e) {
    jsonError('Fee request failed.', 500, 'INTERNAL_ERROR');
}
