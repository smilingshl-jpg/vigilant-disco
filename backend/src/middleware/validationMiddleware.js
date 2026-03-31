// validationMiddleware.js — Request body validation
// validate(schema) — returns Express middleware that validates req.body against a Zod/Joi schema
// Returns 400 with validation errors if body is invalid
// Usage: router.post('/generate', validate(generateSchema), questionController.generate)
