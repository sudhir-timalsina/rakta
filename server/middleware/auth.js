import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ah, HttpError } from '../utils/http.js';

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET is not set. Add it to .env locally or to your Vercel project settings.');
  return s;
}

export function signToken(user) {
  return jwt.sign({ sub: String(user._id) }, secret(), { expiresIn: '30d' });
}

export const requireAuth = ah(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Log in to continue.');

  let payload;
  try {
    payload = jwt.verify(token, secret());
  } catch {
    throw new HttpError(401, 'Your session has expired. Log in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'This account no longer exists.');
  req.user = user;
  next();
});
