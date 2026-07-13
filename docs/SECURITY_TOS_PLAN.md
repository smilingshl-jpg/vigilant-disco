# Security Audit Fixes + Legal Pages — Plan

> Audit date: 2026-07-12. Codebase already hardened earlier this run (helmet, auth rate-limit,
> prod error masking, hashed reset tokens, JWT ≥32-char boot check, per-user data scoping verified
> on every endpoint). This plan covers what the fresh audit found on top of that.

## Audit results

### Verified SAFE (no action)
- `.env` files are NOT committed (only `.env.example`) ✓
- JWT expires in 7d; secret length enforced at boot ✓
- Admin API fails closed (401 unless `ADMIN_TOKEN` matches; unset = always 401) ✓
- Password reset: SHA256-hashed token, 1h, single-use, no user enumeration ✓
- All Supabase queries scoped by `user_id` from the verified JWT ✓
- React escapes output by default; no `dangerouslySetInnerHTML` in app code ✓
- Multer has a 50 MB `fileSize` limit and writes to tmp with cleanup ✓

### FIX NOW (code changes, this plan)

| # | Finding | Risk | Fix |
|---|---|---|---|
| S1 | `express.json({ limit: '50mb' })` on ALL routes | Memory-DoS via giant JSON bodies (uploads are multipart, they don't need this) | Lower to `2mb` |
| S2 | `POST /questions/submit` unlimited | Non-MCQ grading fires a Gemini call per request — quota burn / cost abuse | Add 30/min/user limiter |
| S3 | `POST /ai/chat` unlimited | Same — one Gemini call per message | Add 20/min/user limiter |
| S4 | Admin token compared with `!==` | Timing side-channel (minor — token is long) | `crypto.timingSafeEqual` on hashes |
| S5 | `xmldom` + `xpath` deps declared, zero imports found | Dead deps with known CVEs (xmldom is abandoned) | `npm uninstall xmldom xpath` (verify xpath truly unused first) |
| S6 | `multer` 1.4.5-lts | 1.x line has known advisories; 2.x is the supported line | Upgrade to `^2`, re-test upload |
| S7 | `/admin` frontend route has no PrivateRoute | Page renders publicly (API still requires token — data safe) | Wrap in PrivateRoute |

### DOCUMENT ONLY (user decisions / user-side actions — not code in this plan)
- **JWT in localStorage** (XSS-stealable) → httpOnly-cookie migration needs your sign-off (Issue #6, long-standing)
- **Supabase RLS** presumably off; anon key is server-side-only today → enable RLS in Supabase dashboard as defense-in-depth
- **`xlsx` 0.18.5** has unpatched npm advisories → only parses the user's *own* uploads (self-attack only); SheetJS left npm, so upgrading means switching to their CDN registry. Documented, not changed.
- **ADMIN_TOKEN** currently lives in `backend/.env` but the server reads ROOT `.env` → admin API is effectively disabled until you copy it over (fail-closed, your call)

## Legal / warning files (new)

1. **`frontend/src/pages/Terms.jsx`** (`/terms`, public): educational-tool disclaimer, AI-generated
   content may be inaccurate (verify before exams), no warranty, acceptable use, account termination,
   governing "as-is" clause.
2. **`frontend/src/pages/Privacy.jsx`** (`/privacy`, public): what's stored (account, uploaded notes,
   performance data, chat history), third-party processors (Google Gemini — note content is sent to
   Google for AI processing; Supabase hosting; Resend email; Desmos embed), no selling of data,
   deletion on request, cookies/localStorage use.
3. **Consent line** on Register: "By creating an account you agree to the [Terms] and [Privacy Policy]" + footer links on Login.
4. **In-app AI warning**: one-line "AI-generated — can make mistakes, verify important answers" note in
   Chat header and FeedbackPanel.
5. **`SECURITY.md`** (repo root): how to report a vulnerability, supported branch.
6. No LICENSE file: private/proprietary app — omitting one keeps all rights reserved (say the word if you want MIT etc.).

## Order of work
1. S1–S4, S7 (small code edits) → run 22-test suite
2. S5–S6 (dependency changes) → re-test upload flow live + suite
3. Terms/Privacy pages + routes + consent links + AI notes → build
4. SECURITY.md + TASK_STATUS.md update → commit (one commit per group)

## Verification
- `npm test` green (22 tests) after S1–S6; new 401/429 contract tests for S2/S3 limiters
- Live: oversized JSON body → 413; 31st submit in a minute → 429; upload still works after multer 2
- Build green; /terms and /privacy reachable logged-out; consent links render on Register
