// Turns Google Calendar events into days → Masses → intentions.
//
// Event conventions (from the parish calendar):
//   "Michael Cascio (Deceased)"      → name "Michael Cascio", category "Deceased"
//   "Densil and Neng Iligan (Surgery)"
//   "Pro Populo"                     → name only, no category
//   "Available"                      → a Mass with no intention booked
//   "A Smith (Deceased); B Jones (Ill Health)" → two intentions at one Mass
// The event's start time is the Mass time; its description is who offered the Mass.
// All-day events become a note on that day.
import { CONFIG } from './config.js';
import { eachDay, addDays } from './dates.js';

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;

const tidy = (s) => (s || '').replace(/\s+/g, ' ').trim();

export function normaliseCategory(raw) {
  const text = tidy(raw);
  if (!text) return '';
  const lower = text.toLowerCase();
  for (const c of CONFIG.categories) {
    if (c.name.toLowerCase() === lower) return c.name;
    if ((c.match || []).some((p) => new RegExp(p, 'i').test(text))) return c.name;
  }
  return text;
}

/** Dot colour key (celebration / general / sorrow) for a category. */
export function colourFor(category) {
  const text = tidy(category);
  if (!text) return CONFIG.defaultColour;
  const known = CONFIG.categories.find((c) => c.name.toLowerCase() === text.toLowerCase());
  if (known?.colour) return known.colour;
  for (const [key, pattern] of Object.entries(CONFIG.colourKeywords || {})) {
    if (new RegExp(`\\b(${pattern})`, 'i').test(text)) return key;
  }
  return CONFIG.defaultColour;
}

/** Colour shown for an intention: the one picked by staff, else from its category. */
export const intentionColour = (it) =>
  (it.colour && CONFIG.colours[it.colour] ? it.colour : colourFor(it.category));

/** The event description holds who offered the Mass; drop a leading label like "Offered by:". */
export function offeredByFrom(description) {
  return plainText(description)
    .split('\n')
    .join(', ')
    .replace(/^(mass\s+)?(offered|requested|req\.?|from|donor)(\s+by)?(?=[\s:\-–]|$)\s*[:\-–]?\s*/i, '')
    .trim();
}

/** Parse one event title into intentions. Returns { unbooked, intentions:[{name, category}] }. */
export function parseTitle(title) {
  const text = tidy(title);
  if (!text || CONFIG.unbookedTitles.includes(text.toLowerCase())) {
    return { unbooked: true, intentions: [] };
  }
  const intentions = text
    .split(/\s*;\s*/)
    .filter(Boolean)
    .map((piece) => {
      // Greedy name so "John (Jack) Smith (Deceased)" keeps "(Jack)" in the name.
      const m = piece.match(/^(.*\S)\s*\(([^()]*)\)$/);
      return m
        ? { name: tidy(m[1]), category: normaliseCategory(m[2]) }
        : { name: piece, category: '' };
    });
  return { unbooked: false, intentions };
}

/** Event descriptions may contain HTML; keep plain text only. */
export function plainText(html) {
  return (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Build the editable structure for every day in [start, end] (inclusive).
 * Each event's dateTime must already be expressed in the calendar's time zone
 * (the Calendar API does this when called with the timeZone parameter).
 */
export function buildDays(events, start, end) {
  const days = eachDay(start, end).map((date) => ({ date, note: '', masses: [] }));
  const byDate = new Map(days.map((d) => [d.date, d]));
  const notes = new Map();

  for (const ev of events) {
    if (ev.status === 'cancelled') continue;

    // All-day events (feasts, closures…) → note on each day they cover.
    if (ev.start?.date) {
      const last = addDays(ev.end?.date || addDays(ev.start.date, 1), -1);
      for (const date of eachDay(ev.start.date, last)) {
        if (!byDate.has(date) || !tidy(ev.summary)) continue;
        notes.set(date, [...(notes.get(date) || []), tidy(ev.summary)]);
      }
      continue;
    }

    const dt = ev.start?.dateTime;
    if (!dt) continue;
    const day = byDate.get(dt.slice(0, 10));
    if (!day) continue;
    const time = dt.slice(11, 16);

    let mass = day.masses.find((m) => m.time === time);
    if (!mass) {
      mass = { id: uid(), time, intentions: [] };
      day.masses.push(mass);
    }
    const offeredBy = offeredByFrom(ev.description);
    for (const it of parseTitle(ev.summary).intentions) {
      mass.intentions.push({ id: uid(), ...it, offeredBy, colour: '', eventId: ev.id || '' });
    }
  }

  for (const day of days) {
    day.masses.sort((a, b) => a.time.localeCompare(b.time));
    day.note = (notes.get(day.date) || []).join(' · ');
  }
  return days;
}
