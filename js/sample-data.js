// Example events for "Try it with sample data" (and for testing).
// Same layout as the real parish calendar, but the names are made up.
export const SAMPLE_RANGE = ['2026-12-13', '2026-12-19'];

const ev = (date, time, summary, description = '') => ({
  id: `sample-${date}-${time}-${summary.length}`,
  status: 'confirmed',
  summary,
  description,
  start: { dateTime: `${date}T${time}:00+11:00` },
  end: { dateTime: `${date}T${time}:00+11:00` },
});

export const SAMPLE_EVENTS = [
  { id: 'sample-advent', status: 'confirmed', summary: 'Third Sunday of Advent',
    start: { date: '2026-12-13' }, end: { date: '2026-12-14' } },
  ev('2026-12-13', '08:30', 'Maria Santos (Ill Health)', 'The Santos family'),
  ev('2026-12-13', '10:00', 'Giuseppe Rossi (Deceased Anniversary)', 'Offered by: Rossi family'),
  ev('2026-12-13', '11:30', 'Thomas Byrne (Ill Health)'),
  ev('2026-12-13', '15:00', 'Pro Populo'),
  ev('2026-12-14', '07:00', 'Available'),
  ev('2026-12-14', '09:15', 'Special private intentions for Andrea'),
  ev('2026-12-15', '07:00', 'Ramon and Luz Reyes (Surgery)', 'Carmen Reyes'),
  ev('2026-12-15', '09:15', 'Sr Bernadette (Recently Deceased)'),
  ev('2026-12-16', '09:15', 'Rosario Dizon (Deceased Anniv)', 'Dizon children'),
  ev('2026-12-17', '05:00', 'Ana Kovač (Deceased)'),
  ev('2026-12-17', '09:15', 'Peter Novak (Deceased)'),
  ev('2026-12-18', '09:15', 'Marko Horvat (Deceased); Elena Horvat (Thanksgiving)', 'Horvat family'),
  ev('2026-12-19', '09:15', 'Available'),
  ev('2026-12-19', '18:00', 'Luca and Sofia Bianchi (Wedding Anniversary)', 'Their children')
];
