import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../utils/errors';

// ═══════════════════════════════════════════════════════
//  Zod Validation Middleware Factory
//  Validates req[source] against a Zod schema.
//  On failure, returns 400 with per-field error details.
// ═══════════════════════════════════════════════════════

type ValidationSource = 'body' | 'params' | 'query';

/**
 * Create validation middleware for a given Zod schema.
 *
 * @param schema — Zod schema to validate against
 * @param source — Which part of the request to validate (default: 'body')
 *
 * @example
 *   router.post('/users', validate(createUserSchema), handler);
 *   router.get('/users/:id', validate(idParamSchema, 'params'), handler);
 */
export function validate(schema: ZodSchema, source: ValidationSource = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[source]);

      /* Replace with parsed (coerced + stripped) data */
      req[source] = parsed;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const fieldErrors: Record<string, string[]> = {};

        for (const issue of error.issues) {
          const path = issue.path.join('.') || '_root';
          if (!fieldErrors[path]) {
            fieldErrors[path] = [];
          }
          fieldErrors[path].push(issue.message);
        }

        next(new ValidationError('Validation failed', fieldErrors));
        return;
      }

      next(error);
    }
  };
}
