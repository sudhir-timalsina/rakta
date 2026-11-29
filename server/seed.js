// Fills an empty database with demo accounts and requests so you can try the app.
// Usage: npm run seed      (add --reset to delete previous demo data first)
// Every demo account uses the password: demo1234
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import User from './models/User.js';
import Request from './models/Request.js';
import Offer from './models/Offer.js';

const DEMO = /@demo\.rakta$/;
const days = (n) => new Date(Date.now() + n * 86400000);

const people = [
  ['Anisha Karki', 'O-', 'Kathmandu', null],
  ['Bikash Thapa', 'O+', 'Kathmandu', days(-200)],
  ['Sujata Rai', 'A+', 'Lalitpur', null],
  ['Prakash Adhikari', 'B+', 'Kathmandu', days(-30)],
  ['Nisha Tamang', 'AB+', 'Bhaktapur', null],
  ['Ramesh Yadav', 'A-', 'Kaski', days(-120)],
  ['Gita Poudel', 'B-', 'Chitwan', null],
  ['Suman Gurung', 'O+', 'Kaski', null],
];

await connectDB();

if (process.argv.includes('--reset')) {
  const ids = (await User.find({ email: DEMO }).select('_id')).map((u) => u._id);
  const reqs = (await Request.find({ createdBy: { $in: ids } }).select('_id')).map((r) => r._id);
  await Offer.deleteMany({ $or: [{ donor: { $in: ids } }, { request: { $in: reqs } }] });
  await Request.deleteMany({ _id: { $in: reqs } });
  await User.deleteMany({ _id: { $in: ids } });
  console.log('Removed previous demo data.');
}

const passwordHash = await bcrypt.hash('demo1234', 10);
const users = [];
for (const [i, [name, bloodGroup, district, lastDonation]] of people.entries()) {
  const email = `${name.split(' ')[0].toLowerCase()}@demo.rakta`;
  const user =
    (await User.findOne({ email })) ||
    (await User.create({
      name,
      email,
      passwordHash,
      phone: `98000000${String(i).padStart(2, '0')}`,
      bloodGroup,
      district,
      lastDonation,
      donations: lastDonation ? 2 + i : 0,
    }));
  users.push(user);
}

if (!(await Request.exists({ createdBy: users[2]._id }))) {
  await Request.create([
    {
      createdBy: users[2]._id,
      patientName: 'Hari B.',
      bloodGroup: 'A+',
      component: 'whole',
      units: 2,
      hospital: 'Bir Hospital',
      district: 'Kathmandu',
      neededBy: days(0.3),
      urgency: 'critical',
      contactName: 'Sujata Rai',
      contactPhone: users[2].phone,
      note: 'Surgery this evening. Please come to the blood bank on the ground floor.',
    },
    {
      createdBy: users[4]._id,
      patientName: '',
      bloodGroup: 'O-',
      component: 'red-cells',
      units: 1,
      hospital: 'Patan Hospital',
      district: 'Lalitpur',
      neededBy: days(1),
      urgency: 'urgent',
      contactName: 'Nisha Tamang',
      contactPhone: users[4].phone,
      note: 'For a newborn. Hospital blood bank has none in stock.',
    },
    {
      createdBy: users[7]._id,
      patientName: 'Maya G.',
      bloodGroup: 'B+',
      component: 'platelets',
      units: 1,
      hospital: 'Manipal Teaching Hospital',
      district: 'Kaski',
      neededBy: days(4),
      urgency: 'planned',
      contactName: 'Suman Gurung',
      contactPhone: users[7].phone,
      note: 'Dengue patient, platelet count dropping slowly.',
    },
  ]);
}

console.log(`Demo data ready. Log in as ${users[0].email} (password: demo1234).`);
await mongoose.disconnect();
