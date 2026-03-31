// migrate.ts — Database migration runner
// Run with: npx ts-node scripts/migrate.ts
//
// Runs all SQL migration files in backend/src/database/migrations/
// in order (001, 002, 003, ...).
// Tracks applied migrations in a _migrations table.
// Safe to run multiple times — skips already-applied migrations.
