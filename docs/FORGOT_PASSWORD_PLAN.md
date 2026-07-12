# Forgot-Password Flow — Implementation Plan (Issue #11)

> Written 2026-07-12. Est. total: ~2.5 hr. The dead link lives at `frontend/src/pages/Login.jsx:96`.

## Design decisions

- **Email provider: Resend** (simplest API, free tier 100 emails/day, one dependency `resend`).
  Needs `RESEND_API_KEY` in `backend/.env` — **user must create the account/key**.
- **Dev fallback (key not set):** don't fail — log the reset link to the server console and
  return success. Lets the whole flow be built and tested end-to-end before any key exists.
- **Token strategy:** random 32-byte hex token, stored **hashed** (sha256) in DB, 1-hour expiry,
  single-use. No JWT for reset — a leaked JWT_SECRET shouldn't allow password takeover.
- **No user enumeration:** `POST /auth/forgot-password` always returns the same success message
  whether or not the email exists.

## Step 1 — DB migration (`005_password_resets.sql`)

```sql
CREATE TABLE IF NOT EXISTS password_resets (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  used        BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_password_resets_token ON password_resets(token_hash);
```

Also append to `schema.sql` (keeps it the single source of truth).
**User applies in Supabase SQL editor** (same as 004).

## Step 2 — Backend (`authController.js` + `authRoutes.js`)

New service file NOT needed — two controller functions is all this is (ponytail).

- `POST /auth/forgot-password` `{ email }`
  1. Look up user by email; if none, return generic success anyway
  2. `crypto.randomBytes(32).toString('hex')` → store sha256 hash + `expires_at = now()+1h`
  3. Build link: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=...`
  4. Send via Resend if `RESEND_API_KEY` set, else `console.log('[AUTH] Reset link:', link)`
  5. Rate-limit: reuse the existing `authLimiter` (20/15min/IP) on the route
- `POST /auth/reset-password` `{ token, password }`
  1. Validate password ≥ 8 chars (same rule as register)
  2. sha256 the token, find row: not used, not expired → else 400 "Invalid or expired link"
  3. `bcrypt.hash(password, 12)` → update `users.password_hash`, mark row `used = true`
- `.env.example`: add `RESEND_API_KEY=` and `FRONTEND_URL=`

## Step 3 — Frontend

- `pages/ForgotPassword.jsx` — email input + submit; success state: "If that email exists,
  a reset link was sent." Reuse Login.jsx's panel styling.
- `pages/ResetPassword.jsx` — reads `?token=` via `useSearchParams`; new password + confirm
  inputs; on success show "Password updated" + link to /login.
- `services/authService.js` (or wherever login lives) — add `forgotPassword(email)` and
  `resetPassword(token, password)` calls.
- `routes.jsx` — add `/forgot-password` and `/reset-password` as **public** routes (no PrivateRoute).
- `Login.jsx:96` — `href="#"` → `<Link to="/forgot-password">`.

## Step 4 — Verify

1. `node --check` on touched backend files; app-load smoke test
2. With servers running and NO Resend key: submit forgot form → reset link appears in backend
   console → open it → set new password → old password rejected, new one logs in
3. Expired/reused token → 400; unknown email → same success message (no enumeration)
4. `npm run build` (frontend) green

## User-gated items

| What | When |
|---|---|
| Apply `005_password_resets.sql` in Supabase | before testing step 4.2 |
| Create Resend account → `RESEND_API_KEY` in `backend/.env` | only needed for real emails; flow works without it (console fallback) |
| Set `FRONTEND_URL` in prod env | at deploy time |
