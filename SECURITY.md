# Security Policy

## Reporting a vulnerability

If you find a security issue in Don's Den, please report it privately to the repository owner
rather than opening a public issue. Include steps to reproduce and, if possible, the affected
endpoint or file. You'll get a response as soon as the report is reviewed.

## Supported branch

Only the latest `dev`/`main` branch is maintained. There are no versioned releases.

## Current posture (summary)

- JWT auth (7-day expiry, ≥32-char secret enforced at boot), bcrypt password hashing
- helmet security headers; CORS restricted via `CORS_ORIGIN` in production
- Rate limiting on auth, AI generation, grading, chat, and test-builder endpoints
- Request body cap 2 MB (uploads via multipart with a 50 MB file limit and tmp-file cleanup)
- Password reset: SHA256-hashed single-use tokens, 1-hour expiry, no user enumeration
- Admin API: token compared with constant-time hash comparison; fails closed when unset
- 5xx error messages masked in production; per-request logging
- Full audit notes and accepted risks: `docs/SECURITY_TOS_PLAN.md`

## Known accepted risks

- JWT stored in localStorage (httpOnly-cookie migration pending a behavior-change decision)
- `xlsx` parses only the uploading user's own files (npm advisory affects self-uploaded content only)
- Supabase RLS not yet enabled (the anon key never leaves the server; RLS is defense-in-depth)
