// ─────────────────────────────────────────────────────────────────────────────
//  Mass Intentions — settings
//  This is the only file you normally need to edit. See README.md → Setup.
// ─────────────────────────────────────────────────────────────────────────────

export const CONFIG = {
  // Google OAuth Client ID (Google Cloud Console → Google Auth Platform → Clients).
  // It is not a secret: it only works on the web addresses you allow there.
  googleClientId: '93237049847-40g91n8cchbbc6p6iqq196v912hmntnb.apps.googleusercontent.com',

  // Optional: the Calendar ID to select automatically (Google Calendar →
  // Settings → your calendar → "Integrate calendar" → Calendar ID).
  // Leave empty to choose from the list after signing in.
  defaultCalendarId: '',

  // Language/region used for day and month names.
  locale: 'en-AU',

  // 0 = weeks run Sunday–Saturday, 1 = Monday–Sunday.
  weekStartsOn: 0,

  // Event titles meaning "no intention booked for this Mass" (case-insensitive).
  unbookedTitles: ['available', 'free', 'open', 'vacant'],

  // Colour dots shown next to each intention. Staff can click a dot to change it.
  colours: {
    celebration: { label: 'Celebration / Anniversary', colour: '#E8B917' }, // yellow
    general:     { label: 'General intention',         colour: '#2E9E5B' }, // green
    sorrow:      { label: 'Death / Illness',           colour: '#7B4BA6' }, // violet
  },
  // Colour for intentions with no category, or a category not listed below
  // and not caught by the keywords.
  defaultColour: 'general',
  // Keywords used to colour categories that are not in the list below.
  colourKeywords: {
    sorrow: 'deceas|died|death|dead|rip|r\\.i\\.p|repose|soul|ill|sick|health|surgery|operation|hospital|cancer|recovery|healing',
    celebration: 'anniv|birthday|celebrat|thanks|wedding|jubilee|ordination|baptism|graduat|engage',
  },

  // Categories offered in the dropdown. The text in brackets in an event title,
  // e.g. "John Smith (Deceased)", is matched to one of these. "match" lists other
  // spellings (regular expressions, case-insensitive) that mean the same thing.
  // "colour" is the dot colour (celebration, general or sorrow).
  // Anything that doesn't match is kept exactly as typed.
  categories: [
    { name: 'Deceased', colour: 'sorrow', match: ['^(rip|r\\.i\\.p\\.?|dec\'?d|dead)$'] },
    { name: 'Recently Deceased', colour: 'sorrow', match: ['^recent(ly)?\\s+(deceased|dec\'?d|died)$'] },
    { name: 'Deceased Anniversary', colour: 'sorrow', match: ['^(deceased|dec\'?d)\\s+anniv', '^anniversary\\s+\\(?deceased'] },
    { name: 'Ill Health', colour: 'sorrow', match: ['^(ill|ill-health|illness|sick|sickness|health)$'] },
    { name: 'Surgery', colour: 'sorrow', match: ['^(operation|surgery\\s+recovery)$'] },
    { name: 'Thanksgiving', colour: 'celebration', match: ['^(thanks|thanks giving|in thanksgiving)$'] },
    { name: 'Birthday', colour: 'celebration', match: ['^(bday|b\'day|birthday blessings?)$'] },
    { name: 'Wedding Anniversary', colour: 'celebration', match: ['^wedding\\s+anniv'] },
    { name: 'Anniversary', colour: 'celebration', match: ['^anniv\\.?$'] },
    { name: 'Special Intention', colour: 'general', match: ['^special\\s+intentions?$'] },
  ],

  // Starting values for the Print settings (staff can change them in the app;
  // their changes are remembered on that computer).
  printDefaults: {
    parishName: 'Our Lady of the Angels Catholic Church',
    title: 'Mass Intentions',
    paperSize: 'A4',         // 'A4' | 'LETTER' | 'LEGAL'
    unbooked: 'available',   // 'available' | 'blank' | 'omit'
    showCategory: true,
    showOfferedBy: true,
    showDots: true,
    fontSize: 11,
  },
};
