# ADR-003: Session Authentication & Server-Side RBAC

- **Status:** Accepted
- **Date:** 2026-12-30
- **Owner:** Project Author / Maintainer

## Context

The earlier uncommitted PHP endpoints in `parkwise-system` lacked server-side session enforcement, printed `"DEBUG:"` strings into JSON responses, mixed `php://input` with `$_POST`, and exposed administrative endpoints (`update_fees.php`, `add_vehicle.php`, `api.php`) without verifying identity or role.

## Decision

1. Authenticate via `POST /api/auth/login.php` (accepting email or username + password verified via `password_verify`), regenerating the PHP session ID (`session_regenerate_id(true)`) on login and storing a minimal user payload in `$_SESSION['user']`.
2. Set session cookies with `HttpOnly=true` and `SameSite=Lax`.
3. Enforce **default-deny server-side authorization** in `backend/config/bootstrap.php` via `requireAuth()` and `requireRole(array $roles)`:
   - `admin`: Full access to fee structures, vehicle/parking types, slot administration, analytics, gate operations, and all vehicles/sessions.
   - `attendant`: Access to gate Time-In/Time-Out operations, live slots, analytics overview, and vehicle registry.
   - `customer`: Access restricted strictly to own profile (`/api/auth/me.php`), own registered vehicles, own session history, and read-only slot availability/rates.

## Consequences

- Eliminates horizontal/vertical privilege escalation even when requests bypass the React UI.
- Enables deterministic negative-authorization testing (`401 Unauthorized`, `403 Forbidden`) in `backend/tests/run.php`.
