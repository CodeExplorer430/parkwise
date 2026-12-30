-- ParkWise — Parking Management System
-- Bestlink College of the Philippines (BCP) - Millionaire's Village Campus
-- Compatible with MySQL 8+ (Ubuntu 24.04 LTS) and MariaDB 10.4+ (XAMPP Control Panel)
-- Idempotent schema + synthetic academic demo seed data (RA 10173 compliant: no real PII)

CREATE DATABASE IF NOT EXISTS `parkwise_bcp`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `parkwise_bcp`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `username` VARCHAR(60) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'attendant', 'customer') NOT NULL DEFAULT 'customer',
  `phone` VARCHAR(32) NOT NULL DEFAULT '',
  `department_or_course` VARCHAR(120) NOT NULL DEFAULT '',
  `address` VARCHAR(255) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vehicle_types` (
  `id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `max_height` DECIMAL(5,2) NOT NULL DEFAULT 2.00,
  `max_length` DECIMAL(5,2) NOT NULL DEFAULT 4.50,
  `base_rate` DECIMAL(10,2) NOT NULL DEFAULT 20.00,
  `hourly_rate` DECIMAL(10,2) NOT NULL DEFAULT 10.00,
  `max_daily` DECIMAL(10,2) NOT NULL DEFAULT 150.00,
  `sticker_discount_pct` TINYINT UNSIGNED NOT NULL DEFAULT 50,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parking_types` (
  `id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `multiplier` DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `available_for` VARCHAR(160) NOT NULL DEFAULT '2wheels,3wheels,4wheels',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vehicles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NULL,
  `plate_number` VARCHAR(24) NOT NULL,
  `vehicle_type_id` VARCHAR(32) NOT NULL,
  `brand` VARCHAR(60) NOT NULL DEFAULT '',
  `model` VARCHAR(80) NOT NULL DEFAULT '',
  `color` VARCHAR(40) NOT NULL DEFAULT '',
  `pass_category` ENUM('guest', 'sticker', 'vip') NOT NULL DEFAULT 'guest',
  `sticker_number` VARCHAR(40) NULL,
  `vip_code` VARCHAR(40) NULL,
  `owner_name` VARCHAR(120) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicles_plate` (`plate_number`),
  KEY `idx_vehicles_user` (`user_id`),
  KEY `idx_vehicles_type` (`vehicle_type_id`),
  CONSTRAINT `fk_vehicles_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_vehicles_type` FOREIGN KEY (`vehicle_type_id`) REFERENCES `vehicle_types`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parking_slots` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slot_code` VARCHAR(20) NOT NULL,
  `zone` ENUM('2wheels', '3_4wheels', '6plus_wheels', 'vip', 'pwd') NOT NULL,
  `parking_type_id` VARCHAR(32) NOT NULL,
  `status` ENUM('available', 'occupied', 'reserved', 'maintenance') NOT NULL DEFAULT 'available',
  `current_session_id` INT UNSIGNED NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_parking_slots_code` (`slot_code`),
  KEY `idx_parking_slots_zone_status` (`zone`, `status`),
  CONSTRAINT `fk_slots_parking_type` FOREIGN KEY (`parking_type_id`) REFERENCES `parking_types`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parking_sessions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reference_number` VARCHAR(32) NOT NULL,
  `slot_id` INT UNSIGNED NOT NULL,
  `vehicle_id` INT UNSIGNED NULL,
  `plate_number` VARCHAR(24) NOT NULL,
  `vehicle_type_id` VARCHAR(32) NOT NULL,
  `pass_category` ENUM('guest', 'sticker', 'vip') NOT NULL DEFAULT 'guest',
  `sticker_number` VARCHAR(40) NULL,
  `vip_name` VARCHAR(120) NULL,
  `driver_name` VARCHAR(120) NOT NULL DEFAULT '',
  `attendant_id` INT UNSIGNED NULL,
  `entry_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `exit_time` DATETIME NULL,
  `duration_minutes` INT UNSIGNED NULL,
  `amount_due` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('unpaid', 'paid', 'exempt') NOT NULL DEFAULT 'unpaid',
  `status` ENUM('parked', 'completed') NOT NULL DEFAULT 'parked',
  `notes` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sessions_ref` (`reference_number`),
  KEY `idx_sessions_status` (`status`),
  KEY `idx_sessions_plate` (`plate_number`),
  KEY `idx_sessions_entry_time` (`entry_time`),
  CONSTRAINT `fk_sessions_slot` FOREIGN KEY (`slot_id`) REFERENCES `parking_slots`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sessions_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_sessions_vtype` FOREIGN KEY (`vehicle_type_id`) REFERENCES `vehicle_types`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sessions_attendant` FOREIGN KEY (`attendant_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Seed Data (Synthetic Demo Accounts, BCP Rates, Zones & Sample Sessions)
-- Demo Passwords:
--   admin@bcp.edu.ph        / Admin@123
--   attendant@bcp.edu.ph    / Attendant@123
--   student.demo@bcp.edu.ph / Student@123
-- ---------------------------------------------------------------------------

INSERT IGNORE INTO `users`
  (`id`, `full_name`, `username`, `email`, `password_hash`, `role`, `phone`, `department_or_course`, `address`)
VALUES
  (1, 'Campus Parking Administrator', 'admin', 'admin@bcp.edu.ph',
   '$2y$12$86ni5ncS8c6SthKmjtxpuOJgi6AQ/zpZEUU3uEqaABb2a3GbQwmBS', 'admin',
   '0917-000-0001', 'Campus Security & Facilities Office', 'BCP Millionaire''s Village Campus, Novaliches, QC'),
  (2, 'Gate Attendant (Main Gate)', 'attendant', 'attendant@bcp.edu.ph',
   '$2y$12$uBsHIydKujIfpYyILkRW4egGQn.0r7NEW.LsFxwvOv0Cv6pVI4ORy', 'attendant',
   '0917-000-0002', 'Main Gate Parking Operations', 'BCP Millionaire''s Village Campus, Novaliches, QC'),
  (3, 'Demo BSIT Driver', 'student_demo', 'student.demo@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0917-000-0003', 'BSIT 2nd Year (CCS1201/ADV02)', 'Novaliches, Quezon City');

INSERT IGNORE INTO `vehicle_types`
  (`id`, `name`, `description`, `max_height`, `max_length`, `base_rate`, `hourly_rate`, `max_daily`, `sticker_discount_pct`)
VALUES
  ('2wheels', '2 Wheels (Motorcycle / Scooter)', 'Motorcycles, scooters, and e-bikes', 1.60, 2.50, 20.00, 10.00, 100.00, 50),
  ('3wheels', '3 Wheels (Tricycle / E-Trike)', 'Tricycles and three-wheeled campus utility vehicles', 2.00, 3.20, 30.00, 15.00, 150.00, 50),
  ('4wheels', '4 Wheels (Car / SUV / Van)', 'Sedans, hatchbacks, SUVs, and AUVs/vans', 2.20, 5.20, 40.00, 20.00, 250.00, 50),
  ('6plus_wheels', '6+ Wheels (Truck / Bus / Delivery)', 'Campus service buses and delivery trucks', 4.50, 12.00, 80.00, 40.00, 500.00, 25);

INSERT IGNORE INTO `parking_types`
  (`id`, `name`, `multiplier`, `description`, `available_for`)
VALUES
  ('regular', 'Regular Campus Bay', 1.00, 'Standard campus parking slot for guests and visitors', '2wheels,3wheels,4wheels,6plus_wheels'),
  ('sticker', 'BCP Sticker Bay', 1.00, 'Designated bay for registered BCP campus sticker holders', '2wheels,3wheels,4wheels'),
  ('vip', 'VIP / Official Bay', 1.50, 'Reserved near main building entrance for VIP guests and officials', '4wheels'),
  ('pwd', 'PWD Accessible Bay', 1.00, 'Wide accessible slot near campus ramp entrance', '3wheels,4wheels');

INSERT IGNORE INTO `parking_slots` (`slot_code`, `zone`, `parking_type_id`, `status`) VALUES
  ('M-01', '2wheels', 'sticker', 'available'),
  ('M-02', '2wheels', 'sticker', 'available'),
  ('M-03', '2wheels', 'regular', 'available'),
  ('M-04', '2wheels', 'regular', 'available'),
  ('M-05', '2wheels', 'regular', 'available'),
  ('M-06', '2wheels', 'regular', 'available'),
  ('M-07', '2wheels', 'regular', 'available'),
  ('M-08', '2wheels', 'regular', 'available'),
  ('C-01', '3_4wheels', 'sticker', 'available'),
  ('C-02', '3_4wheels', 'sticker', 'available'),
  ('C-03', '3_4wheels', 'sticker', 'available'),
  ('C-04', '3_4wheels', 'regular', 'available'),
  ('C-05', '3_4wheels', 'regular', 'available'),
  ('C-06', '3_4wheels', 'regular', 'available'),
  ('C-07', '3_4wheels', 'regular', 'available'),
  ('C-08', '3_4wheels', 'regular', 'available'),
  ('C-09', '3_4wheels', 'regular', 'available'),
  ('C-10', '3_4wheels', 'regular', 'available'),
  ('T-01', '6plus_wheels', 'regular', 'available'),
  ('T-02', '6plus_wheels', 'regular', 'available'),
  ('VIP-01', 'vip', 'vip', 'available'),
  ('VIP-02', 'vip', 'vip', 'available'),
  ('VIP-03', 'vip', 'vip', 'available'),
  ('VIP-04', 'vip', 'vip', 'available'),
  ('PWD-01', 'pwd', 'pwd', 'available'),
  ('PWD-02', 'pwd', 'pwd', 'available');

INSERT IGNORE INTO `vehicles`
  (`id`, `user_id`, `plate_number`, `vehicle_type_id`, `brand`, `model`, `color`, `pass_category`, `sticker_number`, `vip_code`, `owner_name`)
VALUES
  (1, 3, 'NGA-4821', '2wheels', 'Honda', 'Click 125i', 'Matte Black', 'sticker', 'BCP-STK-2024-014', NULL, 'Demo BSIT Driver'),
  (2, 3, 'ABC-1234', '4wheels', 'Toyota', 'Vios', 'Silver', 'guest', NULL, NULL, 'Demo BSIT Driver'),
  (3, 1, 'VIP-0001', '4wheels', 'Toyota', 'Fortuner', 'White Pearl', 'vip', NULL, 'BCP-VIP-001', 'Campus Director');

INSERT IGNORE INTO `parking_sessions`
  (`id`, `reference_number`, `slot_id`, `vehicle_id`, `plate_number`, `vehicle_type_id`, `pass_category`, `sticker_number`, `vip_name`, `driver_name`, `attendant_id`, `entry_time`, `exit_time`, `duration_minutes`, `amount_due`, `payment_status`, `status`, `notes`)
VALUES
  (1, 'BCP-20241201-0001', 3, 2, 'ABC-1234', '4wheels', 'guest', NULL, NULL, 'Demo BSIT Driver', 2,
   DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(DATE_SUB(NOW(), INTERVAL 3 DAY), INTERVAL -150 MINUTE), 150, 80.00, 'paid', 'completed', 'Visitor campus seminar'),
  (2, 'BCP-20241202-0002', 1, 1, 'NGA-4821', '2wheels', 'sticker', 'BCP-STK-2024-014', NULL, 'Demo BSIT Driver', 2,
   DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(DATE_SUB(NOW(), INTERVAL 2 DAY), INTERVAL -180 MINUTE), 180, 20.00, 'paid', 'completed', 'BSIT morning class'),
  (3, 'BCP-20241203-0003', 21, 3, 'VIP-0001', '4wheels', 'vip', NULL, 'Campus Director', 'Campus Director', 2,
   DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(DATE_SUB(NOW(), INTERVAL 1 DAY), INTERVAL -120 MINUTE), 120, 0.00, 'exempt', 'completed', 'Official campus visit'),
  (4, 'BCP-20241204-0004', 12, NULL, 'XYZ-9087', '4wheels', 'guest', NULL, NULL, 'Parent Visitor', 2,
   DATE_SUB(NOW(), INTERVAL 6 HOUR), DATE_SUB(NOW(), INTERVAL 3 HOUR), 180, 80.00, 'paid', 'completed', 'Registrar inquiry'),
  (5, 'BCP-20241205-0005', 1, 1, 'NGA-4821', '2wheels', 'sticker', 'BCP-STK-2024-014', NULL, 'Demo BSIT Driver', 2,
   DATE_SUB(NOW(), INTERVAL 95 MINUTE), NULL, NULL, 0.00, 'unpaid', 'parked', 'Currently parked at M-01'),
  (6, 'BCP-20241205-0006', 13, NULL, 'DEF-5521', '4wheels', 'guest', NULL, NULL, 'Walk-In Guest', 2,
   DATE_SUB(NOW(), INTERVAL 45 MINUTE), NULL, NULL, 0.00, 'unpaid', 'parked', 'Currently parked at C-05');

UPDATE `parking_slots` SET `status` = 'occupied', `current_session_id` = 5 WHERE `slot_code` = 'M-01' AND `current_session_id` IS NULL;
UPDATE `parking_slots` SET `status` = 'occupied', `current_session_id` = 6 WHERE `slot_code` = 'C-05' AND `current_session_id` IS NULL;
