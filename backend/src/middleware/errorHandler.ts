// errorHandler.ts — Global Express error handler (TypeScript)
//
// Must be the LAST middleware registered in app.ts.
// Signature: (err: AppError, req: Request, res: Response, next: NextFunction) => void
//
// AppError extends Error with:
//   status: number   (HTTP status code)
//   code?: string    (machine-readable error code e.g. 'INVALID_TOKEN')
//
// Behaviour:
//   - Logs error details via logger.error()
//   - In production: hides stack traces from response
//   - In development: includes stack in response for debugging
//   - Returns: { error: string, code?: string, status: number }
