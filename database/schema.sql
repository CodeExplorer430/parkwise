-- ParkWise — Campus Parking Management System
-- Bestlink College of the Philippines (BCP) - Millionaire's Village Campus
-- Lot 762, cor. Topaz St. & Sapphire St., Millionaire's Village, Brgy. San Agustin, Novaliches, QC
-- Compatible with MySQL 8+ (Ubuntu 24.04 LTS) and MariaDB 10.4–11.4 (XAMPP & Docker)
-- Synthetic Philippine campus dataset (RA 10173 compliant: no real student PII)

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
  `avatar_url` MEDIUMTEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_prt_user` (`user_id`),
  KEY `idx_prt_hash` (`token_hash`),
  CONSTRAINT `fk_prt_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vehicle_types` (
  `id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `max_height` DECIMAL(5,2) NOT NULL DEFAULT 2.00,
  `max_length` DECIMAL(5,2) NOT NULL DEFAULT 4.80,
  `grace_minutes` SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  `overstay_threshold_minutes` SMALLINT UNSIGNED NOT NULL DEFAULT 240,
  `base_rate` DECIMAL(10,2) NOT NULL DEFAULT 20.00,
  `hourly_rate` DECIMAL(10,2) NOT NULL DEFAULT 10.00,
  `max_daily` DECIMAL(10,2) NOT NULL DEFAULT 120.00,
  `sticker_discount_pct` TINYINT UNSIGNED NOT NULL DEFAULT 50,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parking_types` (
  `id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `multiplier` DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `available_for` VARCHAR(200) NOT NULL DEFAULT 'bicycle_ebike,motorcycle,tricycle_etrike,car_suv,van_service',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `system_settings` (
  `setting_key` VARCHAR(64) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parking_slots` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slot_code` VARCHAR(20) NOT NULL,
  `zone` VARCHAR(32) NOT NULL,
  `parking_type_id` VARCHAR(32) NOT NULL,
  `floor_level` VARCHAR(40) NOT NULL DEFAULT 'Ground Lot',
  `notes` VARCHAR(160) NOT NULL DEFAULT '',
  `sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 100,
  `status` ENUM('available', 'occupied', 'reserved', 'maintenance') NOT NULL DEFAULT 'available',
  `current_session_id` INT UNSIGNED NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_parking_slots_code` (`slot_code`),
  KEY `idx_parking_slots_zone_status` (`zone`, `status`),
  CONSTRAINT `fk_slots_zone` FOREIGN KEY (`zone`) REFERENCES `parking_zones`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_slots_parking_type` FOREIGN KEY (`parking_type_id`) REFERENCES `parking_types`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parking_sessions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reference_number` VARCHAR(32) NOT NULL,
  `receipt_number` VARCHAR(32) NULL,
  `client_request_id` VARCHAR(64) NULL,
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
  `manual_adjustment` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `adjustment_reason` VARCHAR(255) NOT NULL DEFAULT '',
  `payment_method` ENUM('cash', 'gcash', 'maya', 'exempt') NOT NULL DEFAULT 'cash',
  `payment_status` ENUM('unpaid', 'paid', 'exempt') NOT NULL DEFAULT 'unpaid',
  `status` ENUM('parked', 'completed') NOT NULL DEFAULT 'parked',
  `notes` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sessions_ref` (`reference_number`),
  UNIQUE KEY `uq_sessions_receipt` (`receipt_number`),
  UNIQUE KEY `uq_sessions_client_req` (`client_request_id`),
  KEY `idx_sessions_status` (`status`),
  KEY `idx_sessions_status_exit` (`status`, `exit_time`),
  KEY `idx_sessions_plate` (`plate_number`),
  KEY `idx_sessions_plate_status` (`plate_number`, `status`),
  KEY `idx_sessions_entry_time` (`entry_time`),
  CONSTRAINT `fk_sessions_slot` FOREIGN KEY (`slot_id`) REFERENCES `parking_slots`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sessions_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_sessions_vtype` FOREIGN KEY (`vehicle_type_id`) REFERENCES `vehicle_types`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sessions_attendant` FOREIGN KEY (`attendant_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `php_sessions` (
  `id` VARCHAR(128) NOT NULL,
  `data` MEDIUMTEXT NOT NULL,
  `expires_at` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_php_sessions_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auth_rate_limits` (
  `rate_key` CHAR(64) NOT NULL,
  `attempts` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `window_started_at` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`rate_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bay_reservations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reservation_code` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `slot_id` INT UNSIGNED NOT NULL,
  `vehicle_id` INT UNSIGNED NULL,
  `plate_number` VARCHAR(24) NOT NULL,
  `status` ENUM('active', 'fulfilled', 'cancelled', 'expired') NOT NULL DEFAULT 'active',
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_reservations_code` (`reservation_code`),
  KEY `idx_reservations_status_exp` (`status`, `expires_at`),
  KEY `idx_reservations_slot` (`slot_id`),
  CONSTRAINT `fk_res_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_res_slot` FOREIGN KEY (`slot_id`) REFERENCES `parking_slots`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_res_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `plate_watchlist` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `plate_number` VARCHAR(24) NOT NULL,
  `severity` ENUM('notice', 'warning', 'blocked') NOT NULL DEFAULT 'warning',
  `reason` VARCHAR(255) NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_watchlist_plate` (`plate_number`),
  CONSTRAINT `fk_watchlist_creator` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_user_id` INT UNSIGNED NULL,
  `actor_name` VARCHAR(120) NOT NULL DEFAULT 'System',
  `action` VARCHAR(64) NOT NULL,
  `target` VARCHAR(120) NOT NULL DEFAULT '',
  `details` VARCHAR(255) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Synthetic BCP Millionaire's Village Campus Seed Data (No Real PII)
-- Demo Passwords:
--   admin@bcp.edu.ph        / Admin@123
--   attendant@bcp.edu.ph    / Attendant@123
--   student.demo@bcp.edu.ph / Student@123
-- ---------------------------------------------------------------------------

INSERT IGNORE INTO `users`
  (`id`, `full_name`, `username`, `email`, `password_hash`, `role`, `phone`, `department_or_course`, `address`)
VALUES
  (1, 'Engr. Roberto Mendoza', 'admin', 'admin@bcp.edu.ph',
   '$2y$12$86ni5ncS8c6SthKmjtxpuOJgi6AQ/zpZEUU3uEqaABb2a3GbQwmBS', 'admin',
   '0917-512-0101', 'Campus Security & Facilities Office', 'Lot 762 Topaz St., Millionaire''s Village, Novaliches, QC'),
  (2, 'Marco Villanueva', 'attendant', 'attendant@bcp.edu.ph',
   '$2y$12$uBsHIydKujIfpYyILkRW4egGQn.0r7NEW.LsFxwvOv0Cv6pVI4ORy', 'attendant',
   '0917-512-0102', 'Main Gate Operations — Day Shift', 'Brgy. San Agustin, Novaliches, QC'),
  (3, 'Paolo Santos', 'student_demo', 'student.demo@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0917-845-2210', 'BSIT 2nd Year — Section 2B', 'Zabarte Rd., Brgy. Kaligayahan, Novaliches, QC'),
  (4, 'Clarissa Bautista', 'attendant_pm', 'clarissa.bautista@bcp.edu.ph',
   '$2y$12$uBsHIydKujIfpYyILkRW4egGQn.0r7NEW.LsFxwvOv0Cv6pVI4ORy', 'attendant',
   '0918-402-7731', 'Main Gate Operations — Afternoon Shift', 'Susano Rd., Brgy. San Agustin, Novaliches, QC'),
  (5, 'Prof. Elena Pascual', 'epascual', 'elena.pascual@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0917-621-4490', 'Faculty — College of Computer Studies', 'Fairview Park, Quezon City'),
  (6, 'Jericho Navarro', 'jnavarro', 'jericho.navarro@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0927-334-1908', 'BSCpE 3rd Year', 'Quirino Hwy., Brgy. Gulod, Novaliches, QC'),
  (7, 'Kristine Mae Aquino', 'kmaquino', 'kristine.aquino@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0919-801-5523', 'BSBA Financial Management 2A', 'Brgy. Sta. Monica, Novaliches, QC'),
  (8, 'Aldrin Delos Reyes', 'adelosreyes', 'aldrin.delosreyes@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0915-770-6142', 'BSCrim 4th Year', 'Jordan Plains, Novaliches, QC'),
  (9, 'Maricel Soriano-Cruz', 'mcruz', 'maricel.cruz@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0917-298-3345', 'BSHM 3rd Year', 'Brgy. Bagbag, Novaliches, QC'),
  (10, 'Danilo Magtanggol', 'dmagtanggol', 'danilo.magtanggol@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0920-615-8821', 'SHS Parent / School Service Operator', 'Greenfields I, Novaliches, QC');

-- Allowed BCP Millionaire's Village Campus Vehicle Categories
INSERT IGNORE INTO `vehicle_types`
  (`id`, `name`, `description`, `max_height`, `max_length`, `grace_minutes`, `overstay_threshold_minutes`, `base_rate`, `hourly_rate`, `max_daily`, `sticker_discount_pct`)
VALUES
  ('bicycle_ebike', 'Bicycle / E-Bike', 'Student & staff bicycles, folding bikes, and 2-wheel campus e-bikes', 1.50, 2.10, 60, 480, 5.00, 5.00, 20.00, 100),
  ('motorcycle', 'Motorcycle / Scooter (2 Wheels)', 'Commuter motorcycles and scooters under 400cc', 1.60, 2.40, 15, 240, 20.00, 10.00, 80.00, 50),
  ('tricycle_etrike', 'Tricycle / E-Trike (3 Wheels)', 'Drop-off tricycles and subdivision electric trikes', 2.00, 3.10, 15, 180, 25.00, 15.00, 120.00, 50),
  ('car_suv', 'Car / Sedan / SUV (4 Wheels)', 'Private sedans, hatchbacks, crossovers, and family AUVs/SUVs', 2.15, 5.10, 15, 240, 40.00, 20.00, 220.00, 50),
  ('van_service', 'School Service / Utility Van', 'Authorized student shuttle vans and campus supply light vans (L300/HiAce)', 2.45, 5.60, 30, 240, 60.00, 25.00, 300.00, 50);

INSERT IGNORE INTO `parking_types`
  (`id`, `name`, `multiplier`, `description`, `available_for`)
VALUES
  ('regular', 'Regular Campus Bay', 1.00, 'Standard campus visitor and daily commuter bay', 'bicycle_ebike,motorcycle,tricycle_etrike,car_suv,van_service'),
  ('sticker', 'BCP Sticker Bay', 1.00, 'Priority bay near academic buildings for BCP sticker holders', 'bicycle_ebike,motorcycle,car_suv'),
  ('vip', 'VIP / Official Bay', 1.50, 'Covered bay fronting Millionaire''s Village main entrance for executives & guests', 'car_suv,van_service'),
  ('pwd', 'PWD Accessible Bay', 1.00, 'Wide ramp-adjacent accessible bay near lobby', 'tricycle_etrike,car_suv');

INSERT IGNORE INTO `parking_zones`
  (`id`, `name`, `description`, `color_hex`, `allowed_vehicle_types`, `vip_only`, `sort_order`)
VALUES
  ('bicycle_ebike', 'Bicycle / E-Bike', 'Covered bike rack and 2-wheel e-bike lane near gate', '#0F766E', 'bicycle_ebike', 0, 10),
  ('motorcycle', 'Motorcycle (2W)', 'Dedicated commuter motorcycle & scooter rows', '#0B2A5B', 'motorcycle', 0, 20),
  ('tricycle_etrike', 'Tricycle / E-Trike', 'Drop-off and 3-wheel campus utility bay', '#B45309', 'tricycle_etrike', 0, 30),
  ('car_suv', 'Car / SUV (4W)', 'Main 4-wheel sedan, crossover, and SUV bays', '#1D4ED8', 'car_suv,van_service', 0, 40),
  ('van_service', 'Service Van', 'Wide shuttle & delivery van bays', '#4338CA', 'van_service', 0, 50),
  ('vip', 'VIP Bay', 'Covered executive and official guest bays fronting Main Gate', '#A16207', 'car_suv,van_service', 1, 60),
  ('pwd', 'PWD Accessible', 'Wide ramp-adjacent accessible bays near academic lobby', '#0369A1', 'car_suv,tricycle_etrike', 0, 70);

INSERT IGNORE INTO `system_settings` (`setting_key`, `setting_value`) VALUES
  ('campus_name', 'Bestlink College of the Philippines — Millionaire''s Village Campus'),
  ('campus_address', 'Lot 762, cor. Topaz St. & Sapphire St., Millionaire''s Village, Brgy. San Agustin, Novaliches, QC'),
  ('default_hold_minutes', '30'),
  ('lost_ticket_fee', '50'),
  ('kiosk_low_threshold', '5'),
  ('barrier_webhook_url', '');

-- 30 Realistic BCP Millionaire's Village Campus Bays
INSERT IGNORE INTO `parking_slots` (`id`, `slot_code`, `zone`, `parking_type_id`, `status`) VALUES
  (1,  'B-01',   'bicycle_ebike',   'sticker', 'available'),
  (2,  'B-02',   'bicycle_ebike',   'sticker', 'available'),
  (3,  'B-03',   'bicycle_ebike',   'regular', 'available'),
  (4,  'B-04',   'bicycle_ebike',   'regular', 'available'),
  (5,  'M-01',   'motorcycle',      'sticker', 'available'),
  (6,  'M-02',   'motorcycle',      'sticker', 'available'),
  (7,  'M-03',   'motorcycle',      'sticker', 'available'),
  (8,  'M-04',   'motorcycle',      'sticker', 'available'),
  (9,  'M-05',   'motorcycle',      'regular', 'available'),
  (10, 'M-06',   'motorcycle',      'regular', 'available'),
  (11, 'M-07',   'motorcycle',      'regular', 'available'),
  (12, 'M-08',   'motorcycle',      'regular', 'available'),
  (13, 'M-09',   'motorcycle',      'regular', 'available'),
  (14, 'M-10',   'motorcycle',      'regular', 'available'),
  (15, 'T-01',   'tricycle_etrike', 'regular', 'available'),
  (16, 'T-02',   'tricycle_etrike', 'regular', 'available'),
  (17, 'T-03',   'tricycle_etrike', 'regular', 'available'),
  (18, 'C-01',   'car_suv',         'sticker', 'available'),
  (19, 'C-02',   'car_suv',         'sticker', 'available'),
  (20, 'C-03',   'car_suv',         'sticker', 'available'),
  (21, 'C-04',   'car_suv',         'regular', 'available'),
  (22, 'C-05',   'car_suv',         'regular', 'available'),
  (23, 'C-06',   'car_suv',         'regular', 'available'),
  (24, 'C-07',   'car_suv',         'regular', 'available'),
  (25, 'C-08',   'car_suv',         'regular', 'available'),
  (26, 'S-01',   'van_service',     'regular', 'available'),
  (27, 'S-02',   'van_service',     'regular', 'available'),
  (28, 'VIP-01', 'vip',             'vip',     'available'),
  (29, 'VIP-02', 'vip',             'vip',     'available'),
  (30, 'PWD-01', 'pwd',             'pwd',     'available');

-- 14 Realistic LTO-Formatted Campus Vehicles
INSERT IGNORE INTO `vehicles`
  (`id`, `user_id`, `plate_number`, `vehicle_type_id`, `brand`, `model`, `color`, `pass_category`, `sticker_number`, `vip_code`, `owner_name`)
VALUES
  (1,  3,  'D2K-841',  'motorcycle',      'Honda',      'Click 125i',        'Matte Black',   'sticker', 'BCP-MV-2026-0104', NULL,          'Paolo Santos'),
  (2,  3,  'NGA-4821', 'car_suv',         'Toyota',     'Vios 1.3 XLE',      'Alumina Jade',  'guest',   NULL,               NULL,          'Paolo Santos'),
  (3,  5,  'NBC-7312', 'car_suv',         'Mitsubishi', 'Xpander GLS',       'Graphite Gray', 'sticker', 'BCP-MV-2026-0018', NULL,          'Prof. Elena Pascual'),
  (4,  6,  'MTR-509B', 'motorcycle',      'Yamaha',     'NMAX 155',          'Midnight Blue', 'sticker', 'BCP-MV-2026-0142', NULL,          'Jericho Navarro'),
  (5,  7,  'NDO-5519', 'car_suv',         'Honda',      'City 1.5 S',        'Taffeta White', 'sticker', 'BCP-MV-2026-0177', NULL,          'Kristine Mae Aquino'),
  (6,  8,  'QCM-992A', 'motorcycle',      'Yamaha',     'Mio Aerox 155',     'Matte Silver',  'sticker', 'BCP-MV-2026-0211', NULL,          'Aldrin Delos Reyes'),
  (7,  9,  'BCP-EB07', 'bicycle_ebike',   'Nwow',       'ERVS E-Bike',       'Pearl White',   'sticker', 'BCP-MV-2026-0305', NULL,          'Maricel Soriano-Cruz'),
  (8,  10, 'CAE-3104', 'van_service',     'Toyota',     'HiAce Commuter',    'White',         'sticker', 'BCP-MV-2026-0045', NULL,          'Danilo Magtanggol'),
  (9,  1,  'VIP-0001', 'car_suv',         'Toyota',     'Fortuner LTD',      'White Pearl',   'vip',     NULL,               'BCP-VIP-001', 'Dr. Maria Lourdes Reyes (VPAA)'),
  (10, 1,  'VIP-0002', 'car_suv',         'Honda',      'CR-V Hybrid',       'Obsidian Blue', 'vip',     NULL,               'BCP-VIP-002', 'Engr. Roberto Mendoza'),
  (11, 6,  'TRI-412N', 'tricycle_etrike', 'Bajaj',      'RE 4-Stroke',       'Blue',          'guest',   NULL,               NULL,          'Novaliches TODA #412'),
  (12, 7,  'NEV-9021', 'car_suv',         'Suzuki',     'Dzire GL+',         'Metallic Red',  'guest',   NULL,               NULL,          'Kristine Mae Aquino'),
  (13, 8,  'MNL-228C', 'motorcycle',      'Honda',      'Beat Fi',           'Crimson Red',   'guest',   NULL,               NULL,          'Aldrin Delos Reyes'),
  (14, 10, 'NAA-8840', 'van_service',     'Mitsubishi', 'L300 FB Exceed',    'Polar White',   'guest',   NULL,               NULL,          'Campus Canteen Delivery');

-- 24 Realistic 30-Day Completed & Active Sessions (including 1 active overstay > 5h)
INSERT IGNORE INTO `parking_sessions`
  (`id`, `reference_number`, `receipt_number`, `slot_id`, `vehicle_id`, `plate_number`, `vehicle_type_id`, `pass_category`, `sticker_number`, `vip_name`, `driver_name`, `attendant_id`, `entry_time`, `exit_time`, `duration_minutes`, `amount_due`, `manual_adjustment`, `adjustment_reason`, `payment_method`, `payment_status`, `status`, `notes`)
VALUES
  (1,  'BCP-20261205-A101', 'OR-20261205-0001', 21, 2,    'NGA-4821', 'car_suv',         'guest',   NULL,               NULL,               'Paolo Santos',        2, DATE_SUB(NOW(), INTERVAL 25 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 25 DAY), INTERVAL 180 MINUTE), 180,  80.00,  0.00, '', 'cash',   'paid',   'completed', 'BSIT lab defense'),
  (2,  'BCP-20261208-B204', 'OR-20261208-0002', 5,  1,    'D2K-841',  'motorcycle',      'sticker', 'BCP-MV-2026-0104', NULL,               'Paolo Santos',        2, DATE_SUB(NOW(), INTERVAL 22 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 22 DAY), INTERVAL 240 MINUTE), 240,  25.00,  0.00, '', 'gcash',  'paid',   'completed', 'Morning CCS lecture'),
  (3,  'BCP-20261211-C309', 'OR-20261211-0003', 18, 3,    'NBC-7312', 'car_suv',         'sticker', 'BCP-MV-2026-0018', NULL,               'Prof. Elena Pascual', 2, DATE_SUB(NOW(), INTERVAL 19 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 19 DAY), INTERVAL 360 MINUTE), 360,  70.00,  0.00, '', 'gcash',  'paid',   'completed', 'Faculty consultation day'),
  (4,  'BCP-20261214-D412', 'OR-20261214-0004', 26, 8,    'CAE-3104', 'van_service',     'sticker', 'BCP-MV-2026-0045', NULL,               'Danilo Magtanggol',   4, DATE_SUB(NOW(), INTERVAL 16 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 16 DAY), INTERVAL 150 MINUTE), 150,  55.00,  0.00, '', 'cash',   'paid',   'completed', 'SHS afternoon shuttle'),
  (5,  'BCP-20261217-E518', 'OR-20261217-0005', 28, 9,    'VIP-0001', 'car_suv',         'vip',     NULL,               'VPAA Office',      'Dr. Maria Reyes',     2, DATE_SUB(NOW(), INTERVAL 13 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 13 DAY), INTERVAL 190 MINUTE), 190,   0.00,  0.00, '', 'exempt', 'exempt', 'completed', 'CHED accreditation visit'),
  (6,  'BCP-20261219-F622', 'OR-20261219-0006', 6,  4,    'MTR-509B', 'motorcycle',      'sticker', 'BCP-MV-2026-0142', NULL,               'Jericho Navarro',     2, DATE_SUB(NOW(), INTERVAL 11 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 11 DAY), INTERVAL 175 MINUTE), 175,  20.00,  0.00, '', 'maya',   'paid',   'completed', 'BSCpE circuit lab'),
  (7,  'BCP-20261221-G730', 'OR-20261221-0007', 22, NULL, 'NBH-6401', 'car_suv',         'guest',   NULL,               NULL,               'Parent Visitor',      4, DATE_SUB(NOW(), INTERVAL 9 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 9 DAY),  INTERVAL 115 MINUTE), 115,  60.00,  0.00, '', 'cash',   'paid',   'completed', 'Registrar credentials'),
  (8,  'BCP-20261223-H844', 'OR-20261223-0008', 15, 11,   'TRI-412N', 'tricycle_etrike', 'guest',   NULL,               NULL,               'TODA Driver #412',    2, DATE_SUB(NOW(), INTERVAL 7 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 7 DAY),  INTERVAL 12 MINUTE),   12,   0.00,  0.00, '', 'exempt', 'exempt', 'completed', 'Drop-off within 15m grace'),
  (9,  'BCP-20261224-J901', 'OR-20261224-0009', 19, 5,    'NDO-5519', 'car_suv',         'sticker', 'BCP-MV-2026-0177', NULL,               'Kristine Aquino',     2, DATE_SUB(NOW(), INTERVAL 6 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 6 DAY),  INTERVAL 210 MINUTE), 210,  50.00,  0.00, '', 'gcash',  'paid',   'completed', 'BSBA defense review'),
  (10, 'BCP-20261225-K912', 'OR-20261225-0010', 7,  6,    'QCM-992A', 'motorcycle',      'sticker', 'BCP-MV-2026-0211', NULL,               'Aldrin Delos Reyes',  2, DATE_SUB(NOW(), INTERVAL 5 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 5 DAY),  INTERVAL 290 MINUTE), 290,  30.00,  0.00, '', 'cash',   'paid',   'completed', 'Criminology drills'),
  (11, 'BCP-20261226-L925', 'OR-20261226-0011', 23, 12,   'NEV-9021', 'car_suv',         'guest',   NULL,               NULL,               'Kristine Aquino',     4, DATE_SUB(NOW(), INTERVAL 4 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 4 DAY),  INTERVAL 165 MINUTE), 165,  60.00, -20.00, 'Campus event volunteer waiver', 'cash', 'paid', 'completed', 'Admin adjusted discount'),
  (12, 'BCP-20261227-M933', 'OR-20261227-0012', 27, 14,   'NAA-8840', 'van_service',     'guest',   NULL,               NULL,               'Canteen Supplier',    2, DATE_SUB(NOW(), INTERVAL 3 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 3 DAY),  INTERVAL 90 MINUTE),   90,  85.00,  0.00, '', 'cash',   'paid',   'completed', 'Morning canteen delivery'),
  (13, 'BCP-20261227-N940', 'OR-20261227-0013', 9,  13,   'MNL-228C', 'motorcycle',      'guest',   NULL,               NULL,               'Aldrin Delos Reyes',  4, DATE_SUB(NOW(), INTERVAL 3 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 3 DAY),  INTERVAL 140 MINUTE), 140,  40.00,  0.00, '', 'maya',   'paid',   'completed', 'Afternoon review'),
  (14, 'BCP-20261228-P952', 'OR-20261228-0014', 24, NULL, 'NDG-3318', 'car_suv',         'guest',   NULL,               NULL,               'Guest Seminar Speaker', 2, DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_ADD(DATE_SUB(NOW(), INTERVAL 2 DAY), INTERVAL 220 MINUTE), 220, 100.00,  0.00, '', 'gcash',  'paid',   'completed', 'HCI Guest Lecture'),
  (15, 'BCP-20261228-Q960', 'OR-20261228-0015', 1,  7,    'BCP-EB07', 'bicycle_ebike',   'sticker', 'BCP-MV-2026-0305', NULL,               'Maricel Cruz',        2, DATE_SUB(NOW(), INTERVAL 2 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 2 DAY),  INTERVAL 260 MINUTE), 260,   0.00,  0.00, '', 'exempt', 'exempt', 'completed', 'Free sticker e-bike'),
  (16, 'BCP-20261229-R971', 'OR-20261229-0016', 25, NULL, 'NCL-7704', 'car_suv',         'guest',   NULL,               NULL,               'Alumni Visitor',      4, DATE_SUB(NOW(), INTERVAL 1 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 1 DAY),  INTERVAL 185 MINUTE), 185, 100.00,  0.00, '', 'cash',   'paid',   'completed', 'TOR pickup'),
  (17, 'BCP-20261229-S982', 'OR-20261229-0017', 10, NULL, 'QCR-118D', 'motorcycle',      'guest',   NULL,               NULL,               'Delivery Rider',      2, DATE_SUB(NOW(), INTERVAL 1 DAY),  DATE_ADD(DATE_SUB(NOW(), INTERVAL 1 DAY),  INTERVAL 75 MINUTE),   75,  30.00,  0.00, '', 'cash',   'paid',   'completed', 'Parcel drop-off'),
  (18, 'BCP-20261230-T991', 'OR-20261230-0018', 21, NULL, 'NGA-1102', 'car_suv',         'guest',   NULL,               NULL,               'Registrar Visitor',   2, DATE_SUB(NOW(), INTERVAL 5 HOUR), DATE_SUB(NOW(), INTERVAL 2 HOUR),                                      180,  80.00,  0.00, '', 'gcash',  'paid',   'completed', 'Enrollment inquiry'),
  (19, 'BCP-20261230-U995', 'OR-20261230-0019', 11, NULL, 'MTR-302F', 'motorcycle',      'guest',   NULL,               NULL,               'Walk-In Applicant',   2, DATE_SUB(NOW(), INTERVAL 4 HOUR), DATE_SUB(NOW(), INTERVAL 1 HOUR),                                      180,  40.00,  0.00, '', 'cash',   'paid',   'completed', 'Admissions test'),
  -- 5 Currently Parked Active Sessions (Session #20 is an Overstay > 5h to demonstrate live alerts)
  (20, 'BCP-20261230-V101', NULL,               22, NULL, 'NCB-8812', 'car_suv',         'guest',   NULL,               NULL,               'Ramon Tolentino',     2, DATE_SUB(NOW(), INTERVAL 315 MINUTE), NULL, NULL, 0.00, 0.00, '', 'cash',   'unpaid', 'parked',    'Overstay demo: parked > 5 hours'),
  (21, 'BCP-20261230-W102', NULL,               5,  1,    'D2K-841',  'motorcycle',      'sticker', 'BCP-MV-2026-0104', NULL,               'Paolo Santos',        2, DATE_SUB(NOW(), INTERVAL 95 MINUTE),  NULL, NULL, 0.00, 0.00, '', 'cash',   'unpaid', 'parked',    'BSIT afternoon class'),
  (22, 'BCP-20261230-X103', NULL,               18, 3,    'NBC-7312', 'car_suv',         'sticker', 'BCP-MV-2026-0018', NULL,               'Prof. Elena Pascual', 2, DATE_SUB(NOW(), INTERVAL 140 MINUTE), NULL, NULL, 0.00, 0.00, '', 'cash',   'unpaid', 'parked',    'CCS faculty office'),
  (23, 'BCP-20261230-Y104', NULL,               28, 9,    'VIP-0001', 'car_suv',         'vip',     NULL,               'Dr. Maria Reyes',  'Dr. Maria Reyes',     2, DATE_SUB(NOW(), INTERVAL 65 MINUTE),  NULL, NULL, 0.00, 0.00, '', 'exempt', 'exempt', 'parked',    'Executive board meeting'),
  (24, 'BCP-20261230-Z105', NULL,               1,  7,    'BCP-EB07', 'bicycle_ebike',   'sticker', 'BCP-MV-2026-0305', NULL,               'Maricel Cruz',        4, DATE_SUB(NOW(), INTERVAL 50 MINUTE),  NULL, NULL, 0.00, 0.00, '', 'exempt', 'exempt', 'parked',    'BSHM kitchen lab');

UPDATE `parking_slots` SET `status` = 'occupied', `current_session_id` = 20 WHERE `slot_code` = 'C-05'   AND `current_session_id` IS NULL;
UPDATE `parking_slots` SET `status` = 'occupied', `current_session_id` = 21 WHERE `slot_code` = 'M-01'   AND `current_session_id` IS NULL;
UPDATE `parking_slots` SET `status` = 'occupied', `current_session_id` = 22 WHERE `slot_code` = 'C-01'   AND `current_session_id` IS NULL;
UPDATE `parking_slots` SET `status` = 'occupied', `current_session_id` = 23 WHERE `slot_code` = 'VIP-01' AND `current_session_id` IS NULL;
UPDATE `parking_slots` SET `status` = 'occupied', `current_session_id` = 24 WHERE `slot_code` = 'B-01'   AND `current_session_id` IS NULL;
UPDATE `parking_slots` SET `status` = 'reserved'                             WHERE `slot_code` = 'VIP-02' AND `status` = 'available';

INSERT IGNORE INTO `plate_watchlist` (`id`, `plate_number`, `severity`, `reason`, `active`, `created_by`) VALUES
  (1, 'NCB-8812', 'warning', 'Repeated overstay (>5 hrs) — remind driver of campus closing hours.', 1, 1);

INSERT IGNORE INTO `audit_logs` (`id`, `actor_user_id`, `actor_name`, `action`, `target`, `details`) VALUES
  (1, 1, 'Engr. Roberto Mendoza', 'WATCHLIST_ADDED', 'NCB-8812', 'Flagged warning: repeated overstay reminder.'),
  (2, 1, 'Engr. Roberto Mendoza', 'FEE_ADJUSTMENT', 'BCP-20261226-L925', 'Manual adjustment -20.00 (Campus event volunteer waiver).');
