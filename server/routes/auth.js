import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { ah, HttpError, cleanEmail, cleanPhone, cleanString, pick } from '../utils/http.js';
import { BLOOD_GROUPS, DISTRICTS } from '../utils/blood.js';

const router = Router();

function readDate(value, field) {
  if (value === null || value === '') return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new HttpError(400, `${field} is not a valid date.`);
  if (d > new Date(Date.now() + 86400000)) throw new HttpError(400, `${field} can't be in the future.`);
  return d;
}

router.post(
  '/register',
  ah(async (req, res) => {
    const b = req.body;
    const name = cleanString(b.name, { max: 60, required: true, field: 'Name' });
    const email = cleanEmail(b.email);
    const password = typeof b.password === 'string' ? b.password : '';
    if (!email) throw new HttpError(400, 'Email is required.');
    if (password.length < 8) throw new HttpError(400, 'Use at least 8 characters for your password.');
    const phone = cleanPhone(b.phone);
    const bloodGroup = pick(b.bloodGroup, BLOOD_GROUPS, 'blood group');
    const district = pick(b.district, DISTRICTS, 'district');
    const lastDonation = b.lastDonation ? readDate(b.lastDonation, 'Last donation date') : null;

    if (await User.exists({ email })) {
      throw new HttpError(409, 'An account with this email already exists. Log in instead.');
    }

    const user = await User.create({
      name,
      email,
      phone,
      bloodGroup,
      district,
      isDonor: b.isDonor !== false,
      lastDonation,
      passwordHash: await bcrypt.hash(password, 10),
    });
    res.status(201).json({ token: signToken(user), user: user.toPublic() });
  })
);

router.post(
  '/login',
  ah(async (req, res) => {
    const email = cleanEmail(req.body.email);
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const user = email ? await User.findOne({ email }).select('+passwordHash') : null;
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, 'Email or password is incorrect.');
    }
    res.json({ token: signToken(user), user: user.toPublic() });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

router.patch(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const b = req.body;
    const u = req.user;
    if (b.name !== undefined) u.name = cleanString(b.name, { max: 60, required: true, field: 'Name' });
    if (b.phone !== undefined) u.phone = cleanPhone(b.phone);
    if (b.bloodGroup !== undefined) u.bloodGroup = pick(b.bloodGroup, BLOOD_GROUPS, 'blood group');
    if (b.district !== undefined) u.district = pick(b.district, DISTRICTS, 'district');
    if (b.isDonor !== undefined) u.isDonor = Boolean(b.isDonor);
    if (b.available !== undefined) u.available = Boolean(b.available);
    if (b.lastDonation !== undefined) u.lastDonation = readDate(b.lastDonation, 'Last donation date');
    await u.save();
    res.json({ user: u.toPublic() });
  })
);

export default router;
