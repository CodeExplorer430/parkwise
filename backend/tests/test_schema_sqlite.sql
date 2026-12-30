-- Isolated SQLite test mirror of database/schema.sql for automated backend integration tests.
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
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vehicle_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  max_height REAL NOT NULL DEFAULT 2.0,
  max_length REAL NOT NULL DEFAULT 4.5,
  base_rate REAL NOT NULL DEFAULT 20.0,
  hourly_rate REAL NOT NULL DEFAULT 10.0,
  max_daily REAL NOT NULL DEFAULT 150.0,
  sticker_discount_pct INTEGER NOT NULL DEFAULT 50,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE parking_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  multiplier REAL NOT NULL DEFAULT 1.0,
  description TEXT NOT NULL DEFAULT '',
  available_for TEXT NOT NULL DEFAULT '2wheels,3wheels,4wheels',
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

CREATE TABLE parking_slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slot_code TEXT NOT NULL UNIQUE,
  zone TEXT NOT NULL CHECK (zone IN ('2wheels', '3_4wheels', '6plus_wheels', 'vip', 'pwd')),
  parking_type_id TEXT NOT NULL REFERENCES parking_types(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'reserved', 'maintenance')),
  current_session_id INTEGER NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE parking_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_number TEXT NOT NULL UNIQUE,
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
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'exempt')),
  status TEXT NOT NULL DEFAULT 'parked' CHECK (status IN ('parked', 'completed')),
  notes TEXT NOT NULL DEFAULT ''
);

INSERT INTO users (id, full_name, username, email, password_hash, role, phone, department_or_course, address) VALUES
  (1, 'Campus Parking Administrator', 'admin', 'admin@bcp.edu.ph',
   '$2y$12$86ni5ncS8c6SthKmjtxpuOJgi6AQ/zpZEUU3uEqaABb2a3GbQwmBS', 'admin',
   '0917-000-0001', 'Campus Security & Facilities Office', 'BCP Millionaire''s Village Campus'),
  (2, 'Gate Attendant (Main Gate)', 'attendant', 'attendant@bcp.edu.ph',
   '$2y$12$uBsHIydKujIfpYyILkRW4egGQn.0r7NEW.LsFxwvOv0Cv6pVI4ORy', 'attendant',
   '0917-000-0002', 'Main Gate Parking Operations', 'BCP Millionaire''s Village Campus'),
  (3, 'Demo BSIT Driver', 'student_demo', 'student.demo@bcp.edu.ph',
   '$2y$12$wBeZZ.CfCG9T.ed25C2veexheAWTBXSxN4GId0WTpu58C3akQ7mTe', 'customer',
   '0917-000-0003', 'BSIT 2nd Year', 'Novaliches, QC');

INSERT INTO vehicle_types (id, name, description, max_height, max_length, base_rate, hourly_rate, max_daily, sticker_discount_pct) VALUES
  ('2wheels', '2 Wheels (Motorcycle / Scooter)', 'Motorcycles and scooters', 1.6, 2.5, 20.0, 10.0, 100.0, 50),
  ('3wheels', '3 Wheels (Tricycle / E-Trike)', 'Tricycles and e-trikes', 2.0, 3.2, 30.0, 15.0, 150.0, 50),
  ('4wheels', '4 Wheels (Car / SUV / Van)', 'Cars, SUVs, vans', 2.2, 5.2, 40.0, 20.0, 250.0, 50),
  ('6plus_wheels', '6+ Wheels (Truck / Bus / Delivery)', 'Trucks and buses', 4.5, 12.0, 80.0, 40.0, 500.0, 25);

INSERT INTO parking_types (id, name, multiplier, description, available_for) VALUES
  ('regular', 'Regular Campus Bay', 1.0, 'Standard campus bay', '2wheels,3wheels,4wheels,6plus_wheels'),
  ('sticker', 'BCP Sticker Bay', 1.0, 'Registered BCP sticker bay', '2wheels,3wheels,4wheels'),
  ('vip', 'VIP / Official Bay', 1.5, 'Reserved VIP bay', '4wheels'),
  ('pwd', 'PWD Accessible Bay', 1.0, 'Accessible PWD bay', '3wheels,4wheels');

INSERT INTO parking_slots (slot_code, zone, parking_type_id, status) VALUES
  ('M-01', '2wheels', 'sticker', 'available'),
  ('M-02', '2wheels', 'regular', 'available'),
  ('C-01', '3_4wheels', 'sticker', 'available'),
  ('C-02', '3_4wheels', 'regular', 'available'),
  ('T-01', '6plus_wheels', 'regular', 'available'),
  ('VIP-01', 'vip', 'vip', 'available'),
  ('PWD-01', 'pwd', 'pwd', 'available');

INSERT INTO vehicles (id, user_id, plate_number, vehicle_type_id, brand, model, color, pass_category, sticker_number, vip_code, owner_name) VALUES
  (1, 3, 'NGA-4821', '2wheels', 'Honda', 'Click 125i', 'Black', 'sticker', 'BCP-STK-014', NULL, 'Demo BSIT Driver'),
  (2, 1, 'VIP-0001', '4wheels', 'Toyota', 'Fortuner', 'White', 'vip', NULL, 'BCP-VIP-001', 'Campus Director');
