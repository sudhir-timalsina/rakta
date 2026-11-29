import { Router } from 'express';
import User from '../models/User.js';
import Request from '../models/Request.js';
import Offer from '../models/Offer.js';
import { ah } from '../utils/http.js';
import { BLOOD_GROUPS, DONATION_GAP_DAYS } from '../utils/blood.js';

const router = Router();

/** Public, aggregate-only numbers for the landing page. No personal data. */
router.get(
  '/',
  ah(async (req, res) => {
    const cutoff = new Date(Date.now() - DONATION_GAP_DAYS * 86400000);
    const [groups, readyNow, openRequests, fulfilled, donations] = await Promise.all([
      User.aggregate([{ $match: { isDonor: true } }, { $group: { _id: '$bloodGroup', n: { $sum: 1 } } }]),
      User.countDocuments({ isDonor: true, available: true, $or: [{ lastDonation: null }, { lastDonation: { $lte: cutoff } }] }),
      Request.countDocuments({ status: 'open', neededBy: { $gte: new Date(Date.now() - 3 * 86400000) } }),
      Request.countDocuments({ status: 'fulfilled' }),
      Offer.countDocuments({ status: 'donated' }),
    ]);
    const donorsByGroup = Object.fromEntries(BLOOD_GROUPS.map((g) => [g, 0]));
    for (const g of groups) donorsByGroup[g._id] = g.n;

    res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.json({ donorsByGroup, readyNow, openRequests, fulfilled, donations });
  })
);

export default router;
