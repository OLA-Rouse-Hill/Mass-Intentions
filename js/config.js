// ─────────────────────────────────────────────────────────────────────────────
//  Mass Intentions — settings
//  This is the only file you normally need to edit. See README.md → Setup.
// ─────────────────────────────────────────────────────────────────────────────

export const CONFIG = {
  // Google OAuth Client ID (Google Cloud Console → Google Auth Platform → Clients).
  // It is not a secret: it only works on the web addresses you allow there.
  // Looks like: '1234567890-abcdefg.apps.googleusercontent.com'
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

  // Categories offered in the dropdown. The text in brackets in an event title,
  // e.g. "John Smith (Deceased)", is matched to one of these. "match" lists other
  // spellings (regular expressions, case-insensitive) that mean the same thing.
  // Anything that doesn't match is kept exactly as typed.
  categories: [
    { name: 'Deceased', match: ['^(rip|r\\.i\\.p\\.?|dec\'?d|dead)$'] },
    { name: 'Recently Deceased', match: ['^recent(ly)?\\s+(deceased|dec\'?d|died)$'] },
    { name: 'Deceased Anniversary', match: ['^(deceased|dec\'?d)\\s+anniv', '^anniversary\\s+\\(?deceased'] },
    { name: 'Ill Health', match: ['^(ill|ill-health|illness|sick|sickness|health)$'] },
    { name: 'Surgery', match: ['^(operation|surgery\\s+recovery)$'] },
    { name: 'Thanksgiving', match: ['^(thanks|thanks giving|in thanksgiving)$'] },
    { name: 'Birthday', match: ['^(bday|b\'day|birthday blessings?)$'] },
    { name: 'Wedding Anniversary', match: ['^wedding\\s+anniv'] },
    { name: 'Special Intention', match: ['^special\\s+intentions?$'] },
  ],

  // Starting values for the Print settings (staff can change them in the app;
  // their changes are remembered on that computer).
  printDefaults: {
    parishName: 'Parish Name',
    title: 'Mass Intentions',
    paperSize: 'A4',         // 'A4' | 'LETTER' | 'LEGAL'
    unbooked: 'available',   // 'available' | 'blank' | 'omit'
    showCategory: true,
    fontSize: 11,
  },
};
