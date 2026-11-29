import { Router } from 'express';
import Request from '../models/Request.js';
import Offer from '../models/Offer.js';
import { requireAuth } from '../middleware/auth.js';
import { ah } from '../utils/http.js';
import { offerCounts, serializeRequest } from './requests.js';

const router = Router();
router.use(requireAuth);

/** Everything on the "My activity" screen: requests I posted and offers I made. */
router.get(
  '/activity',
  ah(async (req, res) => {
    const mine = await Request.find({ createdBy: req.user._id }).sort({ createdAt: -1 }).limit(50);
    const counts = await offerCounts(mine.map((r) => r._id), req.user._id);

    const offers = await Offer.find({ donor: req.user._id, status: { $ne: 'withdrawn' } })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('request');

    res.json({
      requests: mine.map((r) => serializeRequest(r, req.user, counts.get(String(r._id)))),
      offers: offers
        .filter((o) => o.request)
        .map((o) => ({
          id: String(o._id),
          status: o.status,
          createdAt: o.createdAt,
          donatedAt: o.donatedAt,
          request: serializeRequest(o.request, req.user, { myOffer: o.status }),
        })),
    });
  })
);

export default router;
