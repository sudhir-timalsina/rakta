import { Router } from 'express';
import Request, { COMPONENTS, URGENCY } from '../models/Request.js';
import Offer from '../models/Offer.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { ah, HttpError, assertId, cleanPhone, cleanString, pick } from '../utils/http.js';
import { BLOOD_GROUPS, DISTRICTS, DONATION_GAP_DAYS, canDonate, donorsFor, eligibility } from '../utils/blood.js';

const router = Router();
router.use(requireAuth);

const URGENCY_RANK = { critical: 0, urgent: 1, planned: 2 };

export function serializeRequest(r, user, counts = {}) {
  return {
    id: String(r._id),
    patientName: r.patientName,
    bloodGroup: r.bloodGroup,
    component: r.component,
    units: r.units,
    hospital: r.hospital,
    district: r.district,
    neededBy: r.neededBy,
    urgency: r.urgency,
    contactName: r.contactName,
    contactPhone: r.contactPhone,
    note: r.note,
    status: r.status,
    createdAt: r.createdAt,
    closedAt: r.closedAt,
    isMine: String(r.createdBy) === String(user._id),
    canIDonate: user.isDonor && canDonate(user.bloodGroup, r.bloodGroup),
    offerCount: counts.offers ?? 0,
    donatedCount: counts.donated ?? 0,
    myOffer: counts.myOffer ?? null,
  };
}

/** Offer counts per request, plus the current user's own offer status. */
export async function offerCounts(requestIds, userId) {
  const offers = await Offer.find({ request: { $in: requestIds }, status: { $ne: 'withdrawn' } }).select('request donor status');
  const map = new Map();
  for (const o of offers) {
    const key = String(o.request);
    const c = map.get(key) || { offers: 0, donated: 0, myOffer: null };
    c.offers += 1;
    if (o.status === 'donated') c.donated += 1;
    if (String(o.donor) === String(userId)) c.myOffer = o.status;
    map.set(key, c);
  }
  return map;
}

function readRequest(b, user, { partial = false } = {}) {
  const out = {};
  const has = (k) => !partial || b[k] !== undefined;
  if (has('bloodGroup')) out.bloodGroup = pick(b.bloodGroup, BLOOD_GROUPS, 'blood group');
  if (has('district')) out.district = pick(b.district, DISTRICTS, 'district');
  if (has('hospital')) out.hospital = cleanString(b.hospital, { max: 120, required: true, field: 'Hospital' });
  if (b.patientName !== undefined) out.patientName = cleanString(b.patientName, { max: 60, field: 'Patient name' });
  if (b.component !== undefined) out.component = pick(b.component, COMPONENTS, 'blood component');
  if (b.urgency !== undefined) out.urgency = pick(b.urgency, URGENCY, 'urgency');
  if (b.note !== undefined) out.note = cleanString(b.note, { max: 500, field: 'Note' });
  if (has('units')) {
    const units = Number(b.units ?? 1);
    if (!Number.isInteger(units) || units < 1 || units > 20) throw new HttpError(400, 'Units must be a whole number from 1 to 20.');
    out.units = units;
  }
  if (has('neededBy')) {
    const d = new Date(b.neededBy);
    if (Number.isNaN(d.getTime())) throw new HttpError(400, 'Choose when the blood is needed.');
    if (d < new Date(Date.now() - 86400000)) throw new HttpError(400, "The date needed can't be in the past.");
    out.neededBy = d;
  }
  if (has('contactName')) out.contactName = cleanString(b.contactName ?? user.name, { max: 60, required: true, field: 'Contact name' });
  if (has('contactPhone')) out.contactPhone = cleanPhone(b.contactPhone ?? user.phone, 'Contact phone');
  return out;
}

async function loadRequest(id) {
  assertId(id, 'request');
  const r = await Request.findById(id);
  if (!r) throw new HttpError(404, "That request doesn't exist or was removed.");
  return r;
}

function assertOwner(r, user) {
  if (String(r.createdBy) !== String(user._id)) throw new HttpError(403, 'Only the person who posted this request can change it.');
}

async function detail(r, user) {
  const counts = (await offerCounts([r._id], user._id)).get(String(r._id));
  const out = serializeRequest(r, user, counts);

  // How many registered donors could help? A count only; no names or numbers are exposed.
  const cutoff = new Date(Date.now() - DONATION_GAP_DAYS * 86400000);
  const base = {
    isDonor: true,
    available: true,
    bloodGroup: { $in: donorsFor(r.bloodGroup) },
    _id: { $ne: r.createdBy },
    $or: [{ lastDonation: null }, { lastDonation: { $lte: cutoff } }],
  };
  const [inDistrict, nationwide] = await Promise.all([
    User.countDocuments({ ...base, district: r.district }),
    User.countDocuments(base),
  ]);
  out.matchingDonors = { inDistrict, nationwide };
  out.compatibleGroups = donorsFor(r.bloodGroup);

  if (out.isMine) {
    const offers = await Offer.find({ request: r._id, status: { $ne: 'withdrawn' } })
      .sort({ createdAt: 1 })
      .populate('donor', 'name phone bloodGroup district donations');
    out.offers = offers.map((o) => ({
      id: String(o._id),
      status: o.status,
      message: o.message,
      createdAt: o.createdAt,
      donatedAt: o.donatedAt,
      donor: o.donor
        ? {
            name: o.donor.name,
            phone: o.donor.phone,
            bloodGroup: o.donor.bloodGroup,
            district: o.donor.district,
            donations: o.donor.donations,
          }
        : null,
    }));
  }

  out.myEligibility = eligibility(user.lastDonation);
  return out;
}

// ---- Feed ----
router.get(
  '/',
  ah(async (req, res) => {
    const q = req.query;
    const filter = {};
    const status = ['open', 'fulfilled', 'cancelled'].includes(q.status) ? q.status : 'open';
    filter.status = status;
    if (status === 'open') filter.neededBy = { $gte: new Date(Date.now() - 3 * 86400000) };
    if (q.district && DISTRICTS.includes(q.district)) filter.district = q.district;
    if (q.bloodGroup && BLOOD_GROUPS.includes(q.bloodGroup)) filter.bloodGroup = q.bloodGroup;
    if (q.compatible === '1') {
      const can = BLOOD_GROUPS.filter((g) => canDonate(req.user.bloodGroup, g));
      filter.bloodGroup = filter.bloodGroup ? (can.includes(filter.bloodGroup) ? filter.bloodGroup : '__none__') : { $in: can };
    }

    const list = await Request.find(filter).sort({ neededBy: 1 }).limit(100);
    if (status === 'open') {
      list.sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || a.neededBy - b.neededBy);
    }
    const counts = await offerCounts(list.map((r) => r._id), req.user._id);
    res.json({ requests: list.map((r) => serializeRequest(r, req.user, counts.get(String(r._id)))) });
  })
);

// ---- Create ----
router.post(
  '/',
  ah(async (req, res) => {
    const fields = readRequest(req.body, req.user);
    const open = await Request.countDocuments({ createdBy: req.user._id, status: 'open' });
    if (open >= 5) throw new HttpError(429, 'You have 5 open requests. Close one before posting another.');
    const r = await Request.create({ ...fields, createdBy: req.user._id });
    res.status(201).json(await detail(r, req.user));
  })
);

// ---- One request ----
router.get(
  '/:id',
  ah(async (req, res) => {
    const r = await loadRequest(req.params.id);
    res.json(await detail(r, req.user));
  })
);

router.patch(
  '/:id',
  ah(async (req, res) => {
    const r = await loadRequest(req.params.id);
    assertOwner(r, req.user);
    Object.assign(r, readRequest(req.body, req.user, { partial: true }));
    if (req.body.status !== undefined) {
      r.status = pick(req.body.status, ['open', 'fulfilled', 'cancelled'], 'status');
      r.closedAt = r.status === 'open' ? null : new Date();
    }
    await r.save();
    res.json(await detail(r, req.user));
  })
);

// ---- Donor offers ----
router.post(
  '/:id/offer',
  ah(async (req, res) => {
    const r = await loadRequest(req.params.id);
    const u = req.user;
    if (String(r.createdBy) === String(u._id)) throw new HttpError(400, "You can't offer on your own request.");
    if (r.status !== 'open') throw new HttpError(400, 'This request is closed.');
    if (!u.isDonor) throw new HttpError(400, 'Turn on "I want to donate" in your profile first.');
    if (!canDonate(u.bloodGroup, r.bloodGroup)) {
      throw new HttpError(400, `${u.bloodGroup} blood can't be given to a ${r.bloodGroup} patient.`);
    }
    const el = eligibility(u.lastDonation);
    if (!el.eligible) {
      throw new HttpError(
        400,
        `You last donated less than 3 months ago. You can donate again from ${el.nextDate.toDateString()}.`
      );
    }
    const message = cleanString(req.body.message, { max: 300, field: 'Message' });
    await Offer.findOneAndUpdate(
      { request: r._id, donor: u._id },
      { $set: { status: 'offered', message } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(await detail(r, u));
  })
);

router.delete(
  '/:id/offer',
  ah(async (req, res) => {
    const r = await loadRequest(req.params.id);
    const offer = await Offer.findOne({ request: r._id, donor: req.user._id });
    if (!offer || offer.status === 'withdrawn') throw new HttpError(404, "You haven't offered on this request.");
    if (offer.status === 'donated') throw new HttpError(400, 'This donation is already recorded.');
    offer.status = 'withdrawn';
    await offer.save();
    res.json(await detail(r, req.user));
  })
);

router.post(
  '/:id/offers/:offerId/donated',
  ah(async (req, res) => {
    const r = await loadRequest(req.params.id);
    assertOwner(r, req.user);
    assertId(req.params.offerId, 'offer');
    const offer = await Offer.findOne({ _id: req.params.offerId, request: r._id });
    if (!offer || offer.status === 'withdrawn') throw new HttpError(404, "That offer doesn't exist.");
    if (offer.status !== 'donated') {
      offer.status = 'donated';
      offer.donatedAt = new Date();
      await offer.save();
      await User.updateOne({ _id: offer.donor }, { $set: { lastDonation: offer.donatedAt }, $inc: { donations: 1 } });

      const donated = await Offer.countDocuments({ request: r._id, status: 'donated' });
      if (donated >= r.units && r.status === 'open') {
        r.status = 'fulfilled';
        r.closedAt = new Date();
        await r.save();
      }
    }
    res.json(await detail(r, req.user));
  })
);

export default router;
