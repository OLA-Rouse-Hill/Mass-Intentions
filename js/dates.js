// Date helpers. Dates are plain 'YYYY-MM-DD' strings and times 'HH:MM' strings,
// always already in the calendar's own time zone, so no time-zone maths is needed.
import { CONFIG } from './config.js';

const pad = (n) => String(n).padStart(2, '0');

const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const addDays = (s, n) => {
  const d = fromISO(s);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function eachDay(start, end) {
  const out = [];
  for (let d = start; d <= end && out.length < 400; d = addDays(d, 1)) out.push(d);
  return out;
}

/** [start, end] of the week containing today, shifted by `offset` weeks. */
export function weekRange(offset = 0) {
  const today = todayISO();
  const back = (fromISO(today).getUTCDay() - CONFIG.weekStartsOn + 7) % 7;
  const start = addDays(today, -back + 7 * offset);
  return [start, addDays(start, 6)];
}

/** [first, last] day of the month, shifted by `offset` months from this one. */
export function monthRange(offset = 0) {
  const now = new Date();
  const first = new Date(Date.UTC(now.getFullYear(), now.getMonth() + offset, 1));
  const last = new Date(Date.UTC(now.getFullYear(), now.getMonth() + offset + 1, 0));
  return [first.toISOString().slice(0, 10), last.toISOString().slice(0, 10)];
}

const part = (s, opts) =>
  new Intl.DateTimeFormat(CONFIG.locale, { timeZone: 'UTC', ...opts }).format(fromISO(s));

export const dayName = (s) => part(s, { weekday: 'long' });
const monthName = (s) => part(s, { month: 'long' });
const dayNum = (s) => fromISO(s).getUTCDate();
const year = (s) => fromISO(s).getUTCFullYear();

/** "13 December" */
export const dayMonth = (s) => `${dayNum(s)} ${monthName(s)}`;
/** "Sunday 13 December 2026" */
export const longDate = (s) => `${dayName(s)} ${dayMonth(s)} ${year(s)}`;

/** "Sunday 13 – Saturday 19 December 2026", shortened where month/year repeat. */
export function formatRange(a, b) {
  if (a === b) return longDate(a);
  if (year(a) !== year(b)) return `${longDate(a)} – ${longDate(b)}`;
  if (monthName(a) !== monthName(b))
    return `${dayName(a)} ${dayMonth(a)} – ${dayName(b)} ${dayMonth(b)} ${year(b)}`;
  return `${dayName(a)} ${dayNum(a)} – ${dayName(b)} ${dayNum(b)} ${monthName(b)} ${year(b)}`;
}

/** '09:15' → '9:15am' */
export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)}${h < 12 ? 'am' : 'pm'}`;
}
