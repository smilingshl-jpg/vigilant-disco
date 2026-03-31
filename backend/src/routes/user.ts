// user.ts — User routes (TypeScript)
// All routes are protected (authMiddleware required).
//
// GET  /api/user/profile       → return authenticated user's profile
// PUT  /api/user/profile       → update name or email
// GET  /api/user/skills        → return full skill_profile for user
// GET  /api/user/progress      → return score history for charts
// DELETE /api/user/account     → delete account and all associated data
