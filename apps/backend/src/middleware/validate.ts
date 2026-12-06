import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        const parsedQuery = schemas.query.parse(req.query);
        // Express 5 defines `req.query` as a getter on the prototype; define an own property on `req`.
        Object.defineProperty(req, 'query', {
          value: parsedQuery,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
      if (schemas.params) {
        const parsedParams = schemas.params.parse(req.params);
        Object.defineProperty(req, 'params', {
          value: parsedParams,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
