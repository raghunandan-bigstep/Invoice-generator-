import type { Request, Response, NextFunction } from 'express';
import { validateInvoicePayload } from '../shared/validators.js';

// Block requests with malformed invoice payloads. Returns 400 with the same
// per-field error shape the Angular form already understands.
export function requireValidInvoice(req: Request, res: Response, next: NextFunction): void {
  const errors = validateInvoicePayload(req.body);
  if (errors.length > 0) {
    res.status(400).json({ ok: false, errors });
    return;
  }
  next();
}
