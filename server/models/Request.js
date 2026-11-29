import mongoose from 'mongoose';
import { BLOOD_GROUPS, DISTRICTS } from '../utils/blood.js';

export const URGENCY = ['critical', 'urgent', 'planned'];
export const COMPONENTS = ['whole', 'red-cells', 'platelets', 'plasma'];

const requestSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    patientName: { type: String, trim: true, maxlength: 60, default: '' },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    component: { type: String, enum: COMPONENTS, default: 'whole' },
    units: { type: Number, min: 1, max: 20, default: 1 },
    hospital: { type: String, required: true, trim: true, maxlength: 120 },
    district: { type: String, enum: DISTRICTS, required: true },
    neededBy: { type: Date, required: true },
    urgency: { type: String, enum: URGENCY, default: 'urgent' },
    contactName: { type: String, required: true, trim: true, maxlength: 60 },
    contactPhone: { type: String, required: true, trim: true, maxlength: 20 },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: ['open', 'fulfilled', 'cancelled'], default: 'open' },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

requestSchema.index({ status: 1, district: 1, bloodGroup: 1, neededBy: 1 });
requestSchema.index({ createdBy: 1, createdAt: -1 });

export default mongoose.models.Request || mongoose.model('Request', requestSchema);
