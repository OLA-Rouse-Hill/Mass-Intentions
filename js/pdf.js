// Builds the printable layout (a pdfmake document definition).
// To change how the printed list looks, this is the file to edit.
import { CONFIG } from './config.js';
import { intentionColour } from './parser.js';
import { dayName, dayMonth, formatRange, formatTime, longDate, todayISO } from './dates.js';

const LINE = '#222';
const SOFT = '#9a9a9a';

export function pdfFileName(session) {
  return `Mass-Intentions_${session.start}_to_${session.end}.pdf`;
}

/** Days that will actually print, after applying the "unbooked Masses" setting. */
export function printableDays(session, settings) {
  return session.days
    .map((day) => ({
      ...day,
      masses: day.masses
        .map((m) => ({ ...m, intentions: m.intentions.filter((i) => i.name.trim()) }))
        .filter((m) => m.intentions.length || settings.unbooked !== 'omit'),
    }))
    .filter((day) => day.masses.length);
}

function intentionLine(it, settings, base) {
  const name = it.name.trim();
  const category = it.category.trim();
  const offeredBy = (it.offeredBy || '').trim();
  const text = {
    stack: [
      {
        text: settings.showCategory && category
          ? [{ text: name }, { text: `  (${category})`, fontSize: base - 1 }]
          : name,
      },
      settings.showOfferedBy && offeredBy
        ? { text: `Offered by ${offeredBy}`, fontSize: base - 2, italics: true, color: '#555' }
        : null,
    ].filter(Boolean),
  };
  if (!settings.showDots) return { ...text, margin: [0, 0, 0, 2] };
  const dot = base * 0.3;
  return {
    columns: [
      {
        width: dot * 2 + 5,
        canvas: [{ type: 'ellipse', x: dot, y: base * 0.62, r1: dot, r2: dot, color: CONFIG.colours[intentionColour(it)].colour }],
      },
      { width: '*', ...text },
    ],
    columnGap: 0,
    margin: [0, 0, 0, 2],
  };
}

function intentionCell(mass, settings, base) {
  if (!mass.intentions.length) {
    return settings.unbooked === 'available'
      ? { text: 'Available', italics: true, color: '#777' }
      : { text: '' };
  }
  return { stack: mass.intentions.map((it) => intentionLine(it, settings, base)) };
}

function dayBlock(day, settings, base, isLast) {
  const massRows = day.masses.map((m) => [
    { text: formatTime(m.time), noWrap: true, bold: true },
    intentionCell(m, settings, base),
  ]);

  const dayCell = {
    stack: [
      { text: dayName(day.date), bold: true, fontSize: base + 1 },
      { text: dayMonth(day.date) },
      day.note.trim()
        ? { text: day.note.trim(), italics: true, fontSize: base - 1.5, color: '#444', margin: [0, 2, 0, 0] }
        : null,
    ].filter(Boolean),
  };

  return {
    unbreakable: true, // never split one day across two pages
    table: {
      widths: [base * 10, '*'],
      body: [[dayCell, {
        table: { widths: [base * 5, '*'], body: massRows },
        layout: {
          hLineWidth: (i, node) => (i > 0 && i < node.table.body.length ? 0.5 : 0),
          hLineColor: () => SOFT,
          hLineStyle: () => ({ dash: { length: 1.5, space: 2 } }),
          vLineWidth: () => 0,
          paddingLeft: (i) => (i === 0 ? 0 : 6),
          paddingRight: () => 0,
          paddingTop: () => 3,
          paddingBottom: () => 3,
        },
      }]],
    },
    layout: {
      hLineWidth: (i) => (i === 0 || (isLast && i === 1) ? 1 : 0),
      hLineColor: () => LINE,
      vLineWidth: () => 0,
      paddingLeft: () => 0,
      paddingRight: (i) => (i === 0 ? 8 : 0),
      paddingTop: () => 5,
      paddingBottom: () => 5,
    },
  };
}

export function buildDocDefinition(session, settings, { generatedOn = todayISO() } = {}) {
  const base = Number(settings.fontSize) || 11;
  const days = printableDays(session, settings);
  const range = formatRange(session.start, session.end);

  return {
    pageSize: settings.paperSize || 'A4',
    pageMargins: [42, 40, 42, 52],
    info: { title: `${settings.title || 'Mass Intentions'} – ${range}` },
    defaultStyle: { fontSize: base, lineHeight: 1.15 },
    content: [
      settings.parishName?.trim()
        ? { text: settings.parishName.trim(), fontSize: base + 4, bold: true, alignment: 'center' }
        : null,
      { text: settings.title?.trim() || 'Mass Intentions', fontSize: base + 9, bold: true, alignment: 'center', margin: [0, 2, 0, 2] },
      { text: range, fontSize: base + 1, alignment: 'center', margin: [0, 0, 0, 14] },
      ...(days.length
        ? days.map((d, i) => dayBlock(d, settings, base, i === days.length - 1))
        : [{ text: 'No Masses found for these dates.', italics: true, alignment: 'center' }]),
    ].filter(Boolean),
    footer: (page, pages) => ({
      margin: [42, 18, 42, 0],
      fontSize: base - 3,
      color: '#666',
      columns: [
        { text: `Prepared ${longDate(generatedOn)}` },
        { text: `Page ${page} of ${pages}`, alignment: 'right' },
      ],
    }),
  };
}
