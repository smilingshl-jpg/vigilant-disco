// validators.ts — Zod validation schemas (TypeScript)
//
// Used by validationMiddleware.ts to validate request bodies.
//
// Schemas:
//   registerSchema     — { name, email, password (min 8 chars) }
//   loginSchema        — { email, password }
//   generateSchema     — { concept, difficulty (1-5), tac_type ('K'|'A'|'T'|'C') }
//   submitSchema       — { question_id (uuid), answer (non-empty string) }
//   diagnosticSchema   — { concepts (string[], min 1) }
//   uploadSchema       — file validation (handled by multer, schema for metadata)
//
// Usage:
//   import { registerSchema } from '../utils/validators'
//   router.post('/register', validate(registerSchema), authController.register)
