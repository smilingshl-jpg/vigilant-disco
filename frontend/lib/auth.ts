// auth.ts — Authentication helpers (TypeScript)
// login(email, password)         → POST /api/auth/login → stores JWT, returns User
// register(name, email, password) → POST /api/auth/register → auto-login, returns User
// logout()                       → clears JWT from storage, redirects to /auth/login
// getToken()                     → returns JWT string from localStorage or null
// getCurrentUser()               → decodes JWT payload, returns User | null
// isAuthenticated()              → boolean, checks token exists + not expired
