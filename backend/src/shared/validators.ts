// Pure validators — same shape as the client, so error messages match exactly.

import { isValidStateCode } from './states.js';

export type ValidationResult = { valid: true } | { valid: false; error: string };

export function required(label: string) {
  return (val: unknown): ValidationResult => {
    const s = (val == null ? '' : String(val)).trim();
    return s ? { valid: true } : { valid: false, error: `${label} is required.` };
  };
}

export function validDateDDMMYYYY(val: unknown): ValidationResult {
  const s = (val == null ? '' : String(val)).trim();
  if (!s) return { valid: false, error: 'Invoice date is required.' };
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (!m) return { valid: false, error: 'Invoice date must be in DD/MM/YYYY format.' };
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  const real = d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1];
  return real ? { valid: true } : { valid: false, error: 'Invoice date is not a real calendar date.' };
}

export function validateGstin(val: unknown): ValidationResult {
  if (val == null || val === '') {
    return { valid: false, error: 'GSTIN is required.' };
  }
  const value = String(val).trim().toUpperCase();
  if (value.length !== 15) {
    return { valid: false, error: 'GSTIN must be exactly 15 characters.' };
  }
  const FORMAT = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
  if (!FORMAT.test(value)) {
    return { valid: false, error: 'GSTIN format is invalid. Expected pattern: 22AAAAA0000A1Z5' };
  }
  if (!isValidStateCode(value.slice(0, 2))) {
    return { valid: false, error: `State code "${value.slice(0, 2)}" is not a valid Indian state/UT.` };
  }
  if (!verifyGstinChecksum(value)) {
    return { valid: false, error: 'GSTIN check digit is incorrect — please re-check the number.' };
  }
  return { valid: true };
}

// GSTIN Mod-36 check digit. Char values: 0-9 → 0-9, A-Z → 10-35.
// Odd positions factor 1, even positions factor 2; "digit sum in base 36"
// accumulated; final check = (36 − sum mod 36) mod 36.
export function verifyGstinChecksum(gstin: string): boolean {
  const codeOf = (ch: string): number =>
    ch >= '0' && ch <= '9' ? ch.charCodeAt(0) - 48 : ch.charCodeAt(0) - 55;
  const charOf = (n: number): string =>
    n < 10 ? String.fromCharCode(48 + n) : String.fromCharCode(55 + n);
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const product = codeOf(gstin[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return charOf((36 - (sum % 36)) % 36) === gstin[14];
}

export function validateHsn(val: unknown): ValidationResult {
  const s = (val == null ? '' : String(val)).trim();
  if (!s) return { valid: false, error: 'HSN/SAC is required.' };
  if (!/^\d{4,8}$/.test(s)) {
    return { valid: false, error: 'HSN/SAC must be 4–8 digits.' };
  }
  return { valid: true };
}

// ---- Aggregate request-body validator ----
// Returns [] when valid, otherwise a flat list of {field, error} pairs.

export interface InvoicePayloadLineItem {
  service?: string;
  hsn?: string;
  qty?: number;
  rate?: number;
  gstRate?: number;
}

export interface InvoicePayload {
  invoiceNumber?: string;
  invoiceDate?: string;
  placeOfSupply?: string;
  sellerName?: string;
  sellerGstin?: string;
  clientName?: string;
  clientGstin?: string;
  lineItems?: InvoicePayloadLineItem[];
}

export interface FieldError {
  field: string;
  error: string;
}

export function validateInvoicePayload(body: InvoicePayload): FieldError[] {
  const errors: FieldError[] = [];
  const push = (field: string, result: ValidationResult): void => {
    if (!result.valid) errors.push({ field, error: result.error });
  };

  push('invoiceNumber', required('Invoice number')(body.invoiceNumber));
  push('invoiceDate', validDateDDMMYYYY(body.invoiceDate));
  push('placeOfSupply', required('Place of supply')(body.placeOfSupply));
  if (body.placeOfSupply && !isValidStateCode(body.placeOfSupply)) {
    errors.push({ field: 'placeOfSupply', error: 'Invalid state code.' });
  }
  push('sellerName', required('Business name')(body.sellerName));
  push('sellerGstin', validateGstin(body.sellerGstin));
  push('clientName', required('Client name')(body.clientName));
  if (body.clientGstin) {
    push('clientGstin', validateGstin(body.clientGstin));
  }

  const items = Array.isArray(body.lineItems) ? body.lineItems : [];
  const usable = items.filter(it => it.service && (it.qty ?? 0) > 0 && (it.rate ?? 0) > 0);
  if (usable.length === 0) {
    errors.push({
      field: 'lineItems',
      error: 'Add at least one line item with service, quantity, and rate.',
    });
  }
  items.forEach((it, i) => {
    if (!it.service && !it.hsn && !it.qty && !it.rate) return; // ignore blank rows
    if (!it.service) errors.push({ field: `lineItems[${i}].service`, error: `Row ${i + 1}: service description is required.` });
    push(`lineItems[${i}].hsn`, validateHsn(it.hsn));
    if (!((it.qty ?? 0) > 0)) errors.push({ field: `lineItems[${i}].qty`, error: `Row ${i + 1}: quantity must be > 0.` });
    if (!((it.rate ?? 0) > 0)) errors.push({ field: `lineItems[${i}].rate`, error: `Row ${i + 1}: rate must be > 0.` });
  });

  return errors;
}
