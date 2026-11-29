import mongoose from 'mongoose';

/** A donor saying "I can give blood for this request". */
const offerSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', required: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['offered', 'donated', 'withdrawn'], default: 'offered' },
    message: { type: String, trim: true, maxlength: 300, default: '' },
    donatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

offerSchema.index({ request: 1, donor: 1 }, { unique: true });
offerSchema.index({ donor: 1, createdAt: -1 });

export default mongoose.models.Offer || mongoose.model('Offer', offerSchema);
