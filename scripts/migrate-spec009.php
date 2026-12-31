<?php
declare(strict_types=1);

/**
 * Idempotent additive migration for Spec 009 (Dynamic Campus Zones, Configurable Bays, Operational Settings).
 * Safe to run repeatedly against MySQL 8, MariaDB 11.4, and TiDB Cloud without data loss.
 */

require_once __DIR__ . '/../backend/config/db.php';

$pdo = getDbConnection();
$driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
if ($driver !== 'mysql') {
    fwrite(STDERR, "This migration targets MySQL/MariaDB/TiDB (detected driver: {$driver}).\n");
    exit(1);
}

echo "Running Spec 009 additive migration on parkwise_bcp...\n";

$pdo->exec("
CREATE TABLE IF NOT EXISTS `parking_zones` (
  `id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `color_hex` VARCHAR(16) NOT NULL DEFAULT '#0B2A5B',
  `allowed_vehicle_types` VARCHAR(255) NOT NULL DEFAULT 'car_suv',
  `vip_only` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
");

$pdo->exec("
INSERT IGNORE INTO `parking_zones`
  (`id`, `name`, `description`, `color_hex`, `allowed_vehicle_types`, `vip_only`, `sort_order`)
VALUES
  ('bicycle_ebike', 'Bicycle / E-Bike', 'Covered bike rack and 2-wheel e-bike lane near gate', '#0F766E', 'bicycle_ebike', 0, 10),
  ('motorcycle', 'Motorcycle (2W)', 'Dedicated commuter motorcycle & scooter rows', '#0B2A5B', 'motorcycle', 0, 20),
  ('tricycle_etrike', 'Tricycle / E-Trike', 'Drop-off and 3-wheel campus utility bay', '#B45309', 'tricycle_etrike', 0, 30),
  ('car_suv', 'Car / SUV (4W)', 'Main 4-wheel sedan, crossover, and SUV bays', '#1D4ED8', 'car_suv,van_service', 0, 40),
  ('van_service', 'Service Van', 'Wide shuttle & delivery van bays', '#4338CA', 'van_service', 0, 50),
  ('vip', 'VIP Bay', 'Covered executive and official guest bays fronting Main Gate', '#A16207', 'car_suv,van_service', 1, 60),
  ('pwd', 'PWD Accessible', 'Wide ramp-adjacent accessible bays near academic lobby', '#0369A1', 'car_suv,tricycle_etrike', 0, 70)
");

$pdo->exec("
CREATE TABLE IF NOT EXISTS `system_settings` (
  `setting_key` VARCHAR(64) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
");

$pdo->exec("
INSERT IGNORE INTO `system_settings` (`setting_key`, `setting_value`) VALUES
  ('campus_name', 'Bestlink College of the Philippines — Millionaire''s Village Campus'),
  ('campus_address', 'Lot 762, cor. Topaz St. & Sapphire St., Millionaire''s Village, Brgy. San Agustin, Novaliches, QC'),
  ('default_hold_minutes', '30'),
  ('lost_ticket_fee', '50'),
  ('kiosk_low_threshold', '5'),
  ('barrier_webhook_url', '')
");

$dbName = (string) $pdo->query('SELECT DATABASE()')->fetchColumn();

$colTypeStmt = $pdo->prepare(
    'SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = \'parking_slots\' AND COLUMN_NAME = \'zone\' LIMIT 1'
);
$colTypeStmt->execute([$dbName]);
$zoneType = strtolower((string) $colTypeStmt->fetchColumn());
if ($zoneType !== 'varchar') {
    echo "Converting parking_slots.zone from {$zoneType} to VARCHAR(32)...\n";
    $pdo->exec('ALTER TABLE `parking_slots` MODIFY COLUMN `zone` VARCHAR(32) NOT NULL');
}

$existingCols = array_column(
    $pdo->query("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = " . $pdo->quote($dbName) . " AND TABLE_NAME = 'parking_slots'")->fetchAll(),
    'COLUMN_NAME'
);

if (!in_array('floor_level', $existingCols, true)) {
    echo "Adding parking_slots.floor_level...\n";
    $pdo->exec("ALTER TABLE `parking_slots` ADD COLUMN `floor_level` VARCHAR(40) NOT NULL DEFAULT 'Ground Lot' AFTER `parking_type_id`");
}
if (!in_array('notes', $existingCols, true)) {
    echo "Adding parking_slots.notes...\n";
    $pdo->exec("ALTER TABLE `parking_slots` ADD COLUMN `notes` VARCHAR(160) NOT NULL DEFAULT '' AFTER `floor_level`");
}
if (!in_array('sort_order', $existingCols, true)) {
    echo "Adding parking_slots.sort_order...\n";
    $pdo->exec("ALTER TABLE `parking_slots` ADD COLUMN `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 100 AFTER `notes`");
}

$fkStmt = $pdo->prepare(
    'SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = \'parking_slots\' AND CONSTRAINT_NAME = \'fk_slots_zone\' LIMIT 1'
);
$fkStmt->execute([$dbName]);
if (!$fkStmt->fetchColumn()) {
    echo "Adding FK fk_slots_zone -> parking_zones(id)...\n";
    $pdo->exec('ALTER TABLE `parking_slots` ADD CONSTRAINT `fk_slots_zone` FOREIGN KEY (`zone`) REFERENCES `parking_zones`(`id`) ON DELETE RESTRICT');
}

$zonesCount = (int) $pdo->query('SELECT COUNT(*) FROM parking_zones')->fetchColumn();
$settingsCount = (int) $pdo->query('SELECT COUNT(*) FROM system_settings')->fetchColumn();
$slotsCount = (int) $pdo->query('SELECT COUNT(*) FROM parking_slots')->fetchColumn();
echo "PASS: Spec 009 migration complete (zones={$zonesCount}, settings={$settingsCount}, slots={$slotsCount}).\n";
