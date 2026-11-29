import mongoose from 'mongoose';
import { HttpError } from './errors.js';

export { HttpError };

/** Wrap async route handlers so thrown errors reach Express's error handler. */
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function assertId(id, what = 'item') {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, `That ${what} doesn't exist.`);
}

export function cleanString(value, { max = 80, required = false, field = 'This field' } = {}) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (required && !s) throw new HttpError(400, `${field} is required.`);
  if (s.length > max) throw new HttpError(400, `${field} must be ${max} characters or fewer.`);
  return s;
}

/** Accepts Nepali mobile/landline formats: 98XXXXXXXX, +977-98XXXXXXXX, 01-4XXXXXX, etc. */
export function cleanPhone(value, field = 'Phone number') {
  const s = typeof value === 'string' ? value.trim() : '';
  const digits = s.replace(/[^\d]/g, '');
  if (!s) throw new HttpError(400, `${field} is required.`);
  if (digits.length < 7 || digits.length > 15 || !/^\+?[\d\s\-()]+$/.test(s)) {
    throw new HttpError(400, `${field} doesn't look right. Use a format like 98XXXXXXXX.`);
  }
  return s;
}

export function pick(value, allowed, field) {
  if (!allowed.includes(value)) throw new HttpError(400, `Choose a valid ${field}.`);
  return value;
}

export function cleanEmail(value) {
  const s = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!s) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new HttpError(400, `"${s}" isn't a valid email address.`);
  return s;
}
