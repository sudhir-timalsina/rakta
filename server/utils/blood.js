/**
 * Red-cell compatibility and donor eligibility rules.
 * Eligibility follows Nepal Red Cross Society guidance: age 18–60, weight above 45 kg,
 * and at least three months between whole-blood donations. The blood bank always does
 * the final screening; the app only helps people find each other.
 */

export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export const DONATION_GAP_DAYS = 90;

// For each recipient group, which donor groups are compatible for red cells.
const RECEIVES_FROM = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

export function donorsFor(recipient) {
  return RECEIVES_FROM[recipient] ? [...RECEIVES_FROM[recipient]] : [];
}

export function recipientsFor(donor) {
  return BLOOD_GROUPS.filter((r) => RECEIVES_FROM[r].includes(donor));
}

export function canDonate(donor, recipient) {
  return Boolean(RECEIVES_FROM[recipient]?.includes(donor));
}

/** When can someone donate again? */
export function eligibility(lastDonation, now = new Date()) {
  if (!lastDonation) return { eligible: true, nextDate: null, daysLeft: 0 };
  const next = new Date(new Date(lastDonation).getTime() + DONATION_GAP_DAYS * 86400000);
  const daysLeft = Math.ceil((next - now) / 86400000);
  return { eligible: daysLeft <= 0, nextDate: next, daysLeft: Math.max(0, daysLeft) };
}

export const DISTRICTS = [
  // Koshi
  'Bhojpur', 'Dhankuta', 'Ilam', 'Jhapa', 'Khotang', 'Morang', 'Okhaldhunga', 'Panchthar', 'Sankhuwasabha',
  'Solukhumbu', 'Sunsari', 'Taplejung', 'Terhathum', 'Udayapur',
  // Madhesh
  'Bara', 'Dhanusha', 'Mahottari', 'Parsa', 'Rautahat', 'Saptari', 'Sarlahi', 'Siraha',
  // Bagmati
  'Bhaktapur', 'Chitwan', 'Dhading', 'Dolakha', 'Kathmandu', 'Kavrepalanchok', 'Lalitpur', 'Makwanpur', 'Nuwakot',
  'Ramechhap', 'Rasuwa', 'Sindhuli', 'Sindhupalchok',
  // Gandaki
  'Baglung', 'Gorkha', 'Kaski', 'Lamjung', 'Manang', 'Mustang', 'Myagdi', 'Nawalpur', 'Parbat', 'Syangja', 'Tanahun',
  // Lumbini
  'Arghakhanchi', 'Banke', 'Bardiya', 'Dang', 'Eastern Rukum', 'Gulmi', 'Kapilvastu', 'Parasi', 'Palpa', 'Pyuthan',
  'Rolpa', 'Rupandehi',
  // Karnali
  'Dailekh', 'Dolpa', 'Humla', 'Jajarkot', 'Jumla', 'Kalikot', 'Mugu', 'Salyan', 'Surkhet', 'Western Rukum',
  // Sudurpashchim
  'Achham', 'Baitadi', 'Bajhang', 'Bajura', 'Dadeldhura', 'Darchula', 'Doti', 'Kailali', 'Kanchanpur',
].sort();
