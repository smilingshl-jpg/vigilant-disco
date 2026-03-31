// logger.ts — Structured logger (TypeScript)
//
// Wraps console with log levels: info, warn, error, debug.
// In production: outputs JSON format for log aggregation.
// In development: outputs coloured human-readable format.
//
// Usage:
//   import { logger } from '../utils/logger'
//   logger.info('Server started on port 5000')
//   logger.error('AI call failed', { error: err.message, userId })
//
// Levels: debug < info < warn < error
// Controlled by LOG_LEVEL env var (default: 'info')
