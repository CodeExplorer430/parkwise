# ParkWise (BCP) — System Architecture & Technical Diagrams

Authoritative visual reference for **ParkWise — Bestlink College of the Philippines (BCP) Millionaire's Village Campus**. All 7 Mermaid diagrams below render natively on GitHub and match the verified codebase (`Specs 001–009`).

---

## 1. Cloud ($0/month) & Multi-Runtime Deployment Architecture

```mermaid
flowchart TB
  subgraph Clients["Campus Clients & Devices"]
    M["Student / Faculty Mobile PWA<br/>(Zoomed QR + Wake Lock)"]
    G["Gate Booth Tablet / PC<br/>(USB Scanner + Thermal Printer)"]
    T["Guardhouse TV / Kiosk<br/>(/kiosk, 15s Auto-Refresh)"]
  end

  subgraph Edge["Edge & Static Frontend ($0 Vercel Hobby / Caddy)"]
    V["Vercel Edge / Caddy<br/>React 18 + React Router 7 + Vite 8 + Tailwind CSS 4<br/>Security Headers + SW v5"]
  end

  subgraph API["Vanilla PHP 8.3+ REST API ($0 Render Free Docker / XAMPP / LAMP)"]
    B["bootstrap.php<br/>Asia/Manila PHT • RBAC • CORS • DB Sessions"]
    EP["23 REST Endpoints<br/>auth/*, sessions, slots, zones, settings,<br/>reservations, vehicles, watchlist, analytics, webhook"]
  end

  subgraph Data["Relational Storage ($0 TiDB Cloud Serverless SG / MariaDB 11.4 / MySQL 8)"]
    DB[("parkwise_bcp<br/>14 InnoDB Tables over TLS<br/>FOR UPDATE Row Locking")]
  end

  M -->|"HTTPS + First-Party Cookie"| V
  G -->|"HTTPS + First-Party Cookie"| V
  T -->|"Public Zero-PII GET"| V
  V -->|"/api/* Same-Origin Proxy"| B
  B --> EP
  EP -->|"PDO Prepared Statements (+08:00)"| DB
```

---

## 2. Complete 14-Table Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
  users ||--o{ password_reset_tokens : requests
  users ||--o{ vehicles : owns
  users ||--o{ parking_sessions : attends
  users ||--o{ bay_reservations : holds
  users ||--o{ plate_watchlist : flags
  users ||--o{ audit_logs : performs
  vehicle_types ||--o{ vehicles : classifies
  vehicle_types ||--o{ parking_sessions : prices
  parking_zones ||--o{ parking_slots : groups
  parking_types ||--o{ parking_slots : configures
  parking_slots ||--o{ parking_sessions : hosts
  parking_slots ||--o{ bay_reservations : reserves
  vehicles ||--o{ parking_sessions : links
  vehicles ||--o{ bay_reservations : links

  parking_zones {
    varchar id PK
    varchar name
    varchar allowed_vehicle_types
    tinyint vip_only
    smallint sort_order
  }
  system_settings {
    varchar setting_key PK
    text setting_value
    timestamp updated_at
  }

  users {
    int id PK
    varchar full_name
    varchar username UK
    varchar email UK
    varchar password_hash
    enum role "admin|attendant|customer"
    varchar phone
    varchar department_or_course
    varchar address
    mediumtext avatar_url "256x256 WebP/JPEG"
  }
  vehicle_types {
    varchar id PK
    varchar name
    smallint grace_minutes
    smallint overstay_threshold_minutes
    decimal base_rate
    decimal hourly_rate
    decimal max_daily
    tinyint sticker_discount_pct
  }
  parking_types {
    varchar id PK
    varchar name
    decimal multiplier
    varchar available_for
  }
  parking_slots {
    int id PK
    varchar slot_code UK
    enum zone
    varchar parking_type_id FK
    enum status "available|occupied|reserved|maintenance"
    int current_session_id
  }
  vehicles {
    int id PK
    int user_id FK
    varchar plate_number UK
    varchar vehicle_type_id FK
    enum pass_category "guest|sticker|vip"
    varchar sticker_number
    varchar vip_code
  }
  parking_sessions {
    int id PK
    varchar reference_number UK
    varchar receipt_number UK
    varchar client_request_id UK
    int slot_id FK
    int vehicle_id FK
    varchar plate_number
    varchar vehicle_type_id FK
    enum pass_category
    datetime entry_time
    datetime exit_time
    decimal amount_due
    decimal manual_adjustment
    enum payment_method "cash|gcash|maya|exempt"
    enum status "parked|completed"
  }
  bay_reservations {
    int id PK
    varchar reservation_code UK
    int user_id FK
    int slot_id FK
    int vehicle_id FK
    varchar plate_number
    enum status "active|fulfilled|cancelled|expired"
    datetime expires_at
  }
  plate_watchlist {
    int id PK
    varchar plate_number UK
    enum severity "notice|warning|blocked"
    varchar reason
    tinyint active
    int created_by FK
  }
  audit_logs {
    int id PK
    int actor_user_id FK
    varchar actor_name
    varchar action
    varchar target
    varchar details
    timestamp created_at
  }
  php_sessions {
    varchar id PK
    mediumtext data
    int expires_at
  }
  auth_rate_limits {
    char rate_key PK
    smallint attempts
    int window_started_at
  }
  password_reset_tokens {
    int id PK
    int user_id FK
    char token_hash
    datetime expires_at
    datetime used_at
  }
```

---

## 3. Role-Based Access & Use-Case Architecture

```mermaid
flowchart LR
  Public["Public Visitor / TV"] --> P1["Landing Rates & /kiosk Occupancy"]
  Driver["Campus Driver (customer)"] --> D1["Own Vehicles & Digital Pass (A4 / Zoom QR)"]
  Driver --> D2["30m Bay Hold & Live Parked Card"]
  Driver --> D3["Own Receipts, Overstay Bell & Profile Photo"]
  Attendant["Gate Attendant (attendant)"] --> A1["Split-Pane Gate Desk (Time-In / Time-Out)"]
  Attendant --> A2["USB/Camera/Image QR Scanner & Watchlist Alerts"]
  Attendant --> A3["58mm/80mm Thermal POS, ESC/POS Simulator & Hardware Test"]
  Attendant --> A4["Live Bays, Quick Time-Out, Kiosk Launch & Sticker Verification"]
  Admin["Campus Admin (admin)"] --> A1
  Admin --> M1["Executive Analytics, PHT Cash Reconciliation & 80mm Z-Reading"]
  Admin --> M2["Security Watchlist CRUD, Admin Overrides & Audit Trail CSV"]
  Admin --> M3["Types/Rates CRUD, A4 Gate Poster, Users CRUD & Password Reset"]
```

---

## 4. End-to-End Gate Time-In & Time-Out Sequence

```mermaid
sequenceDiagram
  autonumber
  participant Driver as Driver (Mobile / Vehicle)
  participant Gate as Gate Attendant UI
  participant API as PHP sessions.php
  participant DB as MariaDB / TiDB (InnoDB)

  Driver->>Gate: Presents Digital Pass QR or LTO Plate
  Gate->>API: POST /api/sessions.php (autoAssign, plateNumber)
  API->>DB: BEGIN + expireStaleReservations()
  API->>DB: Check active bay_reservations (FOR UPDATE)
  API->>DB: Check duplicate active parked plate (409 guard)
  API->>DB: Check plate_watchlist (blocked -> 403 unless Admin override)
  API->>DB: Lock compatible available slot (FOR UPDATE)
  API->>DB: INSERT parking_sessions + UPDATE parking_slots = occupied
  API->>DB: COMMIT + recordAuditLog() if watchlist alert
  API-->>Gate: 201 Created (Ref BCP-YYYYMMDD-XXXX + Bay Code)
  Gate-->>Driver: Isolated 80mm Thermal Entry Claim Stub (QR + Code 128B)

  Note over Driver,DB: Later at Campus Exit Gate
  Driver->>Gate: Presents Claim Stub QR (or reports Lost Stub)
  Gate->>API: PUT /api/sessions.php (sessionId, tender, lostTicket, adjustment)
  API->>DB: BEGIN + Lock parked session (FOR UPDATE)
  API->>API: computeParkingFee() in Asia/Manila PHT (+₱50 if lostTicket)
  API->>DB: UPDATE session = completed (OR-YYYYMMDD-XXXX) + release slot = available
  API->>DB: COMMIT + recordAuditLog() if adjustment or lostTicket
  API-->>Gate: 200 OK (Official Receipt payload)
  Gate-->>Driver: Isolated 80mm Thermal Official Receipt (QR + Code 128B)
```

---

## 5. Campus Fee Calculation & Pass Category Decision Tree

```mermaid
flowchart TD
  Start["Time-Out Triggered<br/>durationMinutes (Asia/Manila PHT)"] --> IsVip{"passCategory === 'vip'?"}
  IsVip -->|Yes| VipOut["Stay Fee = ₱0.00<br/>Total = max(0, manualAdjustment)<br/>(e.g. +₱50 if Lost Stub)"]
  IsVip -->|No| InGrace{"durationMinutes <= graceMinutes?"}
  InGrace -->|Yes| GraceOut["Stay Fee = ₱0.00 (Free Drop-Off)<br/>Total = max(0, manualAdjustment)"]
  InGrace -->|No| Calc["billedHours = ceil(durationMinutes / 60)<br/>raw = (baseRate + max(0, billedHours - 1) * hourlyRate) * multiplier"]
  Calc --> Cap["capped = min(raw, maxDaily)"]
  Cap --> IsSticker{"passCategory === 'sticker'?"}
  IsSticker -->|Yes| Disc["discounted = capped * (1 - stickerDiscountPct / 100)<br/>(50% motor vehicles • 100% free e-bikes)"]
  IsSticker -->|No| FinalGuest["baseDue = capped"]
  Disc --> Adj["Final Due = round(max(0, due + manualAdjustment), 2)"]
  FinalGuest --> Adj
```

---

## 6. Parking Bay Lifecycle State Machine

```mermaid
stateDiagram-v2
  [*] --> available
  available --> reserved : Driver/Staff 30-min Hold (POST /reservations.php)
  available --> occupied : Gate Time-In (POST /sessions.php)
  available --> maintenance : Staff Maintenance Lock (PUT /slots.php)

  reserved --> occupied : Reserved Plate Auto-Claim on Time-In
  reserved --> available : 30-min Lazy Auto-Expire / Cancel / Staff Reset
  reserved --> maintenance : Staff Override (auto-cancels active reservation)

  occupied --> available : Gate Time-Out / Quick Time-Out (PUT /sessions.php)
  maintenance --> available : Staff Re-Open Bay (PUT /slots.php)
```

---

## 7. Hardware POS & Isolated Thermal Printing Pipeline

```mermaid
flowchart LR
  subgraph Input["Gate Capture Inputs"]
    Wedge["USB HID Barcode Wedge<br/>(Global Keystroke Buffer)"]
    Cam["Multi-Camera Live Viewfinder<br/>(BarcodeDetector / jsQR)"]
    Img["QR Image File Upload<br/>(Canvas -> jsQR Decoder)"]
  end

  subgraph Core["ParkWise Payload Engine"]
    Parse["parseCampusScanPayload()<br/>PW|TKT, PW|OR, PW|PASS"]
    Audio["Web Audio POS Synthesizer<br/>(Chimes & Alerts)"]
  end

  subgraph Output["Isolated Print & Simulation"]
    Iframe["Hidden Iframe Spooler<br/>@page 58mm / 80mm / A4<br/>Zero Dashboard Bleed"]
    Sim["Virtual ESC/POS Simulator<br/>(Visual Roll + Hex/Text + .bin)"]
    Serial["Optional WebSerial<br/>(Direct ESC/POS USB)"]
  end

  Wedge --> Parse
  Cam --> Parse
  Img --> Parse
  Parse --> Audio
  Parse --> Iframe
  Parse --> Sim
  Sim --> Serial
```
