import mongoose from 'mongoose';
import { BLOOD_GROUPS, DISTRICTS, eligibility } from '../utils/blood.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    district: { type: String, enum: DISTRICTS, required: true },
    // Donor settings. Phone numbers are never listed publicly: a requester only sees a
    // donor's number after that donor offers to help with their request.
    isDonor: { type: Boolean, default: true },
    available: { type: Boolean, default: true },
    lastDonation: { type: Date, default: null },
    donations: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.index({ isDonor: 1, available: 1, bloodGroup: 1, district: 1 });

userSchema.methods.toPublic = function toPublic() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    phone: this.phone,
    bloodGroup: this.bloodGroup,
    district: this.district,
    isDonor: this.isDonor,
    available: this.available,
    lastDonation: this.lastDonation,
    donations: this.donations,
    eligibility: eligibility(this.lastDonation),
    createdAt: this.createdAt,
  };
};

export default mongoose.models.User || mongoose.model('User', userSchema);
