-- Isolated SQLite test mirror of database/schema.sql (Spec 003 realistic BCP campus taxonomy)
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'attendant', 'customer')),
  phone TEXT NOT NULL DEFAULT '',
  department_or_course TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE password_reset_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vehicle_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  max_height REAL NOT NULL DEFAULT 2.0,
  max_length REAL NOT NULL DEFAULT 4.8,
  grace_minutes INTEGER NOT NULL DEFAULT 15,
  overstay_threshold_minutes INTEGER NOT NULL DEFAULT 240,
  base_rate REAL NOT NULL DEFAULT 20.0,
  hourly_rate REAL NOT NULL DEFAULT 10.0,
  max_daily REAL NOT NULL DEFAULT 120.0,
  sticker_discount_pct INTEGER NOT NULL DEFAULT 50,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE parking_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  multiplier REAL NOT NULL DEFAULT 1.0,
  description TEXT NOT NULL DEFAULT '',
  available_for TEXT NOT NULL DEFAULT 'bicycle_ebike,motorcycle,tricycle_etrike,car_suv,van_service',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  plate_number TEXT NOT NULL UNIQUE,
  vehicle_type_id TEXT NOT NULL REFERENCES vehicle_types(id) ON DELETE RESTRICT,
  brand TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  pass_category TEXT NOT NULL DEFAULT 'guest' CHECK (pass_category IN ('guest', 'sticker', 'vip')),
  sticker_number TEXT NULL,
  vip_code TEXT NULL,
  owner_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE parking_zones (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color_hex TEXT NOT NULL DEFAULT '#0B2A5B',
  allowed_vehicle_types TEXT NOT NULL DEFAULT 'car_suv',
  vip_only INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 10,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE system_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE parking_slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slot_code TEXT NOT NULL UNIQUE,
  zone TEXT NOT NULL REFERENCES parking_zones(id) ON DELETE RESTRICT,
  parking_type_id TEXT NOT NULL REFERENCES parking_types(id) ON DELETE RESTRICT,
  floor_level TEXT NOT NULL DEFAULT 'Ground Lot',
  notes TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 100,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'reserved', 'maintenance')),
  current_session_id INTEGER NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE parking_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_number TEXT NOT NULL UNIQUE,
  receipt_number TEXT NULL UNIQUE,
  client_request_id TEXT NULL UNIQUE,
  slot_id INTEGER NOT NULL REFERENCES parking_slots(id) ON DELETE RESTRICT,
  vehicle_id INTEGER NULL REFERENCES vehicles(id) ON DELETE SET NULL,
  plate_number TEXT NOT NULL,
  vehicle_type_id TEXT NOT NULL REFERENCES vehicle_types(id) ON DELETE RESTRICT,
  pass_category TEXT NOT NULL DEFAULT 'guest' CHECK (pass_category IN ('guest', 'sticker', 'vip')),
  sticker_number TEXT NULL,
  vip_name TEXT NULL,
  driver_name TEXT NOT NULL DEFAULT '',
  attendant_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  entry_time TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_time TEXT NULL,
  duration_minutes INTEGER NULL,
  amount_due REAL NOT NULL DEFAULT 0.0,
  manual_adjustment REAL NOT NULL DEFAULT 0.0,
  adjustment_reason TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'gcash', 'maya', 'exempt')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'exempt')),
  status TEXT NOT NULL DEFAULT 'parked' CHECK (status IN ('parked', 'completed')),
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE php_sessions (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE auth_rate_limits (
  rate_key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_started_at INTEGER NOT NULL
);

CREATE TABLE bay_reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_code TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot_id INTEGER NOT NULL REFERENCES parking_slots(id) ON DELETE RESTRICT,
  vehicle_id INTEGER NULL REFERENCES vehicles(id) ON DELETE SET NULL,
  plate_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'fulfilled', 'cancelled', 'expired')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE plate_watchlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plate_number TEXT NOT NULL UNIQUE,
  severity TEXT NOT NULL DEFAULT 'warning' CHECK (severity IN ('notice', 'warning', 'blocked')),
  reason TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_user_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL DEFAULT 'System',
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (id, full_name, username, email, password_hash, role, phone, department_or_course, address) VALUES
  (1, 'Engr. Roberto Mendoza', 'admin', 'admin@bcp.edu.ph',
   '$2y$12$86ni5ncS8c6SthKmjtxpuOJgi6AQ/zpZEUU3uEqaABb2a3GbQwmBS', 'admin',
   '0917-512-0101', 'Campus Security & Facilities Office', 'BCP Millionaire''s Village Campus'),
  (2, 'Marco Villanueva', 'attendant', 'attendant@bcp.edu.ph',
   '$2y$12$uBsHIydKujIfpYyILkRW4egGQn.0r7NEW.LsFxwvOv0Cv6pVI4ORy', 'attendant',
   '0917-512-0102', 'Main Gate Operations', 'Brgy. San Agustin, Novaliches, QC'),
  (3, 'Paolo Santos', 'student_demo', 'student.demo@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0917-845-2210', 'BSIT 2nd Year', 'Novaliches, QC');

INSERT INTO vehicle_types (id, name, description, max_height, max_length, grace_minutes, overstay_threshold_minutes, base_rate, hourly_rate, max_daily, sticker_discount_pct) VALUES
  ('bicycle_ebike', 'Bicycle / E-Bike', 'Campus bikes & e-bikes', 1.5, 2.1, 60, 480, 5.0, 5.0, 20.0, 100),
  ('motorcycle', 'Motorcycle / Scooter (2 Wheels)', 'Commuter motorcycles', 1.6, 2.4, 15, 240, 20.0, 10.0, 80.0, 50),
  ('tricycle_etrike', 'Tricycle / E-Trike (3 Wheels)', 'Drop-off tricycles', 2.0, 3.1, 15, 180, 25.0, 15.0, 120.0, 50),
  ('car_suv', 'Car / Sedan / SUV (4 Wheels)', 'Private cars & SUVs', 2.15, 5.1, 15, 240, 40.0, 20.0, 220.0, 50),
  ('van_service', 'School Service / Utility Van', 'School shuttles & vans', 2.45, 5.6, 30, 240, 60.0, 25.0, 300.0, 50);

INSERT INTO parking_types (id, name, multiplier, description, available_for) VALUES
  ('regular', 'Regular Campus Bay', 1.0, 'Standard campus bay', 'bicycle_ebike,motorcycle,tricycle_etrike,car_suv,van_service'),
  ('sticker', 'BCP Sticker Bay', 1.0, 'Registered BCP sticker bay', 'bicycle_ebike,motorcycle,car_suv'),
  ('vip', 'VIP / Official Bay', 1.5, 'Reserved VIP bay', 'car_suv,van_service'),
  ('pwd', 'PWD Accessible Bay', 1.0, 'Accessible PWD bay', 'tricycle_etrike,car_suv');

INSERT INTO parking_zones (id, name, description, color_hex, allowed_vehicle_types, vip_only, sort_order) VALUES
  ('bicycle_ebike', 'Bicycle / E-Bike', 'Covered bike rack lane', '#0F766E', 'bicycle_ebike', 0, 10),
  ('motorcycle', 'Motorcycle (2W)', 'Commuter motorcycle rows', '#0B2A5B', 'motorcycle', 0, 20),
  ('tricycle_etrike', 'Tricycle / E-Trike', 'Drop-off 3-wheel bays', '#B45309', 'tricycle_etrike', 0, 30),
  ('car_suv', 'Car / SUV (4W)', 'Main 4-wheel campus lot', '#1D4ED8', 'car_suv,van_service', 0, 40),
  ('van_service', 'Service Van', 'Wide school service bays', '#4338CA', 'van_service', 0, 50),
  ('vip', 'VIP Bay', 'Covered executive bays', '#A16207', 'car_suv,van_service', 1, 60),
  ('pwd', 'PWD Accessible', 'Ramp-adjacent PWD bay', '#0369A1', 'car_suv,tricycle_etrike', 0, 70);

INSERT INTO system_settings (setting_key, setting_value) VALUES
  ('campus_name', 'Bestlink College of the Philippines — Millionaire''s Village Campus'),
  ('campus_address', 'Lot 762, Topaz & Sapphire St., Millionaire''s Village, Novaliches, QC'),
  ('default_hold_minutes', '30'),
  ('lost_ticket_fee', '50'),
  ('kiosk_low_threshold', '5'),
  ('barrier_webhook_url', '');

INSERT INTO parking_slots (slot_code, zone, parking_type_id, status) VALUES
  ('B-01', 'bicycle_ebike', 'sticker', 'available'),
  ('M-01', 'motorcycle', 'sticker', 'available'),
  ('M-02', 'motorcycle', 'regular', 'available'),
  ('T-01', 'tricycle_etrike', 'regular', 'available'),
  ('C-01', 'car_suv', 'sticker', 'available'),
  ('C-02', 'car_suv', 'regular', 'available'),
  ('C-03', 'car_suv', 'regular', 'available'),
  ('S-01', 'van_service', 'regular', 'available'),
  ('VIP-01', 'vip', 'vip', 'available'),
  ('PWD-01', 'pwd', 'pwd', 'available');

INSERT INTO vehicles (id, user_id, plate_number, vehicle_type_id, brand, model, color, pass_category, sticker_number, vip_code, owner_name) VALUES
  (1, 3, 'D2K-841', 'motorcycle', 'Honda', 'Click 125i', 'Matte Black', 'sticker', 'BCP-MV-2026-0104', NULL, 'Paolo Santos'),
  (2, 1, 'VIP-0001', 'car_suv', 'Toyota', 'Fortuner', 'White Pearl', 'vip', NULL, 'BCP-VIP-001', 'Dr. Maria Reyes');

-- Seed 1 active overstay session (>5 hours ago) for notifications verification
INSERT INTO parking_sessions (id, reference_number, slot_id, plate_number, vehicle_type_id, pass_category, driver_name, attendant_id, entry_time, status, payment_status) VALUES
  (1, 'BCP-20261230-OVR1', 7, 'OVR-5555', 'car_suv', 'guest', 'Overstay Guest', 2, datetime('now', '-320 minutes'), 'parked', 'unpaid');
UPDATE parking_slots SET status = 'occupied', current_session_id = 1 WHERE slot_code = 'C-03';
