export const URGENCY = {
  critical: { label: 'Critical', hint: 'Needed within hours' },
  urgent: { label: 'Urgent', hint: 'Needed within a day or two' },
  planned: { label: 'Planned', hint: 'Scheduled surgery or treatment' },
};

export const COMPONENTS = {
  whole: 'Whole blood',
  'red-cells': 'Red cells',
  platelets: 'Platelets',
  plasma: 'Plasma',
};

/** Display "A+" as "A+" but with a proper minus sign for negatives. */
export const prettyGroup = (g = '') => g.replace('-', '−');

export function timeAgo(d) {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days} d ago`;
  return shortDate(d);
}

export function shortDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function longDate(d) {
  return new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
}

const timeOf = (d) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** "Needed by" in words: "in 3 h", "today, 6:00 PM", "tomorrow, 9:00 AM", "Dec 4". */
export function neededLabel(d) {
  const date = new Date(d);
  const now = new Date();
  const diffH = (date - now) / 3600000;
  if (diffH < 0) return diffH > -24 ? 'overdue' : `was due ${shortDate(d)}`;
  if (diffH < 6) return `in ${Math.max(1, Math.round(diffH))} h`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (date.toDateString() === now.toDateString()) return `today, ${timeOf(d)}`;
  if (date.toDateString() === tomorrow.toDateString()) return `tomorrow, ${timeOf(d)}`;
  return `${shortDate(d)}, ${timeOf(d)}`;
}

/** yyyy-mm-ddThh:mm in local time, for <input type="datetime-local"> */
export function dateTimeInput(d = new Date()) {
  const date = new Date(d);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function dateInput(d = new Date()) {
  return dateTimeInput(d).slice(0, 10);
}

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || '?';

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || name;

/** tel: link that works with Nepali numbers typed with spaces or dashes. */
export const telHref = (phone = '') => `tel:${phone.replace(/[^\d+]/g, '')}`;
