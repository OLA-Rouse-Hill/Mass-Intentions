import { CONFIG } from './config.js';
import { buildDays, uid, intentionColour, offeredByFrom } from './parser.js';
import { buildDocDefinition, pdfFileName, printableDays } from './pdf.js';
import * as gcal from './calendar.js';
import { SAMPLE_EVENTS, SAMPLE_RANGE } from './sample-data.js';
import { initTutorial } from './tutorial.js';
import { weekRange, monthRange, formatRange, dayName, dayMonth } from './dates.js';

// ── Storage ────────────────────────────────────────────────────────────────
const KEYS = { session: 'mi.session.v1', settings: 'mi.settings.v1', prefs: 'mi.prefs.v1' };
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } };
const store = (k, v) => localStorage.setItem(k, JSON.stringify(v));

/** session = { source:'google'|'sample', calendarId, calendarName, timeZone, start, end, loadedAt, edited, days } */
let session = load(KEYS.session);
let settings = { ...CONFIG.printDefaults, ...load(KEYS.settings) };
if (settings.parishName === 'Parish Name') settings.parishName = CONFIG.printDefaults.parishName;

// Work saved by an older version kept the event description as "notes".
for (const it of (session?.days || []).flatMap((d) => d.masses).flatMap((m) => m.intentions)) {
  if (it.offeredBy == null) it.offeredBy = offeredByFrom(it.notes || '');
  delete it.notes;
}
let prefs = load(KEYS.prefs) || {};
let calendars = [];
let undoStack = [];

let saveTimer;
const saveSession = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => session && store(KEYS.session, session), 300);
};

// ── DOM helpers ────────────────────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

function notify(message, kind = '', action) {
  const box = $('#notice');
  box.className = `notice ${kind}`;
  box.replaceChildren(message);
  if (action) box.append(h('button', { class: 'btn', onclick: action.run }, action.label));
  box.hidden = !message;
}

function busy(button, isBusy, label) {
  if (isBusy) { button.dataset.label = button.textContent; button.textContent = label; button.disabled = true; }
  else { button.textContent = button.dataset.label || button.textContent; button.disabled = false; }
}

// ── Step 1: sign in, calendar, dates ───────────────────────────────────────
function setRange([from, to]) {
  $('#date-from').value = from;
  $('#date-to').value = to;
}

function updateAuthUI() {
  const signedIn = gcal.isSignedIn();
  $('#signin-btn').hidden = signedIn;
  $('#signin-btn').disabled = !gcal.isConfigured();
  $('#signout-btn').hidden = !signedIn;
  const primary = calendars.find((c) => c.primary);
  $('#user-label').textContent = signedIn && primary ? primary.id : '';
  $('#load-btn').disabled = !signedIn || !calendars.length;
}

function fillCalendarSelect() {
  const sel = $('#calendar-select');
  sel.replaceChildren(...calendars.map((c) => h('option', { value: c.id }, c.primary ? `${c.name} (main)` : c.name)));
  const wanted = [prefs.calendarId, CONFIG.defaultCalendarId].find((id) => id && calendars.some((c) => c.id === id));
  sel.value = wanted || calendars[0]?.id || '';
  sel.disabled = !calendars.length;
}

async function handleSignIn() {
  const btn = $('#signin-btn');
  try {
    busy(btn, true, 'Signing in…');
    await gcal.signIn();
    calendars = await gcal.listCalendars();
    fillCalendarSelect();
    notify('');
  } catch (err) {
    notify(err.message, 'error');
  } finally {
    busy(btn, false);
    updateAuthUI();
  }
}

function handleSignOut() {
  gcal.signOut();
  calendars = [];
  $('#calendar-select').replaceChildren(h('option', {}, 'Sign in to see your calendars'));
  $('#calendar-select').disabled = true;
  updateAuthUI();
}

function readRange() {
  const start = $('#date-from').value;
  const end = $('#date-to').value;
  if (!start || !end) throw new Error('Please choose both a From and a To date.');
  if (end < start) throw new Error('The To date is before the From date.');
  if ((new Date(end) - new Date(start)) / 864e5 > 92) throw new Error('Please choose at most 3 months at a time.');
  return [start, end];
}

function confirmDiscard() {
  return !session?.edited || confirm('This will replace the changes you made in step 2. Continue?');
}

async function loadFromCalendar({ reload = false } = {}) {
  const btn = reload ? $('#reload-btn') : $('#load-btn');
  try {
    const [start, end] = reload ? [session.start, session.end] : readRange();
    const calendarId = reload ? session.calendarId : $('#calendar-select').value;
    if (!confirmDiscard()) return;
    busy(btn, true, 'Loading…');
    if (!gcal.isSignedIn()) {
      await gcal.signIn();
      if (!calendars.length) { calendars = await gcal.listCalendars(); fillCalendarSelect(); }
    }
    const cal = calendars.find((c) => c.id === calendarId) || { id: calendarId, name: session?.calendarName };
    const { items, timeZone } = await gcal.listEvents(calendarId, start, end, cal.timeZone);
    prefs.calendarId = calendarId;
    store(KEYS.prefs, prefs);
    startSession({
      source: 'google', calendarId, calendarName: cal.name, timeZone: timeZone || cal.timeZone,
      start, end, days: buildDays(items, start, end),
    });
  } catch (err) {
    notify(err.message, 'error');
  } finally {
    busy(btn, false);
    updateAuthUI();
  }
}

function loadSample() {
  if (!confirmDiscard()) return;
  const [start, end] = SAMPLE_RANGE;
  setRange(SAMPLE_RANGE);
  startSession({ source: 'sample', calendarName: 'Sample data', start, end, days: buildDays(SAMPLE_EVENTS, start, end) });
}

function startSession(data) {
  session = { ...data, loadedAt: new Date().toISOString(), edited: false };
  undoStack = [];
  store(KEYS.session, session);
  const count = session.days.reduce((n, d) => n + d.masses.length, 0);
  notify(count ? '' : 'No timed events were found in that calendar for those dates.', count ? '' : 'error');
  renderSession();
  $('#step-organise').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Step 2: organise ───────────────────────────────────────────────────────
/** Call before any change to the structure (add, remove, move) so it can be undone. */
function snapshot() {
  undoStack.push(JSON.stringify(session.days));
  if (undoStack.length > 50) undoStack.shift();
  $('#undo-btn').disabled = false;
}

function changed({ rerender = true } = {}) {
  session.edited = true;
  saveSession();
  if (rerender) renderDays();
  else renderSummary();
  renderLoadedInfo();
  hidePreview();
}

function undo() {
  const prev = undoStack.pop();
  if (!prev) return;
  session.days = JSON.parse(prev);
  $('#undo-btn').disabled = !undoStack.length;
  changed();
}

function renderSession() {
  const has = Boolean(session);
  $('#step-organise').hidden = !has;
  $('#step-print').hidden = !has;
  if (!has) return;
  renderLoadedInfo();
  $('#reload-btn').textContent = session.source === 'sample' ? '⟳ Reload sample' : '⟳ Reload from calendar';
  $('#undo-btn').disabled = !undoStack.length;
  renderDays();
  hidePreview();
}

function renderLoadedInfo() {
  const loaded = new Date(session.loadedAt);
  $('#loaded-info').textContent =
    `${session.calendarName || 'Calendar'} · ${formatRange(session.start, session.end)} · ` +
    `read ${loaded.toLocaleString(CONFIG.locale, { dateStyle: 'medium', timeStyle: 'short' })}` +
    (session.edited ? ' · with your changes' : '');
}

function renderSummary() {
  let masses = 0, intentions = 0, unbooked = 0;
  for (const d of session.days) for (const m of d.masses) {
    masses++;
    const n = m.intentions.filter((i) => i.name.trim()).length;
    intentions += n;
    if (!n) unbooked++;
  }
  const byColour = Object.fromEntries(Object.keys(CONFIG.colours).map((k) => [k, 0]));
  for (const d of session.days) for (const m of d.masses) for (const it of m.intentions)
    if (it.name.trim()) byColour[intentionColour(it)]++;
  const pill = (n, label) => h('span', {}, h('strong', {}, String(n)), ` ${label}`);
  $('#summary').replaceChildren(
    pill(masses, masses === 1 ? 'Mass' : 'Masses'),
    pill(intentions, intentions === 1 ? 'intention' : 'intentions'),
    pill(unbooked, 'available'),
    h('span', { class: 'legend-gap' }),
    ...Object.entries(CONFIG.colours).map(([key, c]) =>
      h('span', { class: 'legend', title: `${c.label}: ${byColour[key]}` },
        h('i', { class: 'dot', style: `--dot:${c.colour}` }), ` ${c.label} `, h('strong', {}, String(byColour[key])))),
  );
}

function renderDays() {
  $('#days').replaceChildren(...session.days.map(renderDay));
  renderSummary();
}

function renderDay(day, di) {
  return h('div', { class: `day${day.masses.length ? '' : ' empty'}`, dataset: { di } },
    h('div', { class: 'day-head' },
      h('h3', {}, `${dayName(day.date)} ${dayMonth(day.date)}`),
      h('input', { type: 'text', class: 'day-note', value: day.note, placeholder: 'Feast day or note, e.g. Christmas Day (optional, printed under the date)', title: 'Optional. Printed in italics under the date.', dataset: { field: 'note' } }),
    ),
    day.masses.map((m, mi) => renderMass(m, di, mi)),
    h('button', { class: 'add', dataset: { action: 'add-mass' } }, day.masses.length ? '+ Add another Mass' : 'No Masses. + Add a Mass'),
  );
}

function renderMass(mass, di, mi) {
  return h('div', { class: 'mass', dataset: { di, mi } },
    h('div', { class: 'mass-time' },
      h('input', { type: 'time', value: mass.time, dataset: { field: 'time' }, 'aria-label': 'Mass time' }),
      h('button', { class: 'icon', title: 'Remove this Mass', dataset: { action: 'remove-mass' } }, '🗑'),
    ),
    h('div', { class: 'mass-body' },
      h('ul', { class: 'intentions' }, mass.intentions.map((it, ii) => renderIntention(it, ii))),
      mass.intentions.length ? null : h('div', { class: 'unbooked' }, 'Available (no intention booked)'),
      h('button', { class: 'add', dataset: { action: 'add-intention' } }, '+ Add intention'),
    ),
  );
}

function colourDot(it) {
  const key = intentionColour(it);
  const c = CONFIG.colours[key];
  return h('button', {
    class: 'dot-btn', style: `--dot:${c.colour}`, dataset: { action: 'cycle-colour' },
    title: `${c.label}${it.colour ? '' : ' (from category)'}. Click to change.`, 'aria-label': `Colour: ${c.label}. Click to change.`,
  });
}

function renderIntention(it, ii) {
  return h('li', { class: 'intention', dataset: { ii } },
    h('span', { class: 'handle', draggable: 'true', title: 'Drag to move to another Mass' }, '⠿'),
    colourDot(it),
    h('input', { type: 'text', class: 'name', value: it.name, placeholder: 'e.g. John Smith', dataset: { field: 'name' }, 'aria-label': 'Name' }),
    h('input', { type: 'text', class: 'category', value: it.category, placeholder: 'e.g. Deceased', list: 'category-list', dataset: { field: 'category' }, 'aria-label': 'Category' }),
    h('button', { class: 'icon', title: 'Remove this intention', dataset: { action: 'remove-intention' } }, '✕'),
    h('label', { class: 'offered' },
      h('span', {}, 'Offered by'),
      h('input', { type: 'text', value: it.offeredBy || '', placeholder: 'e.g. The Smith family (optional)', title: 'Who offered (requested) this Mass. Read from the calendar event description.', dataset: { field: 'offeredBy' } }),
    ),
  );
}

/** Locate the day / Mass / intention an element belongs to. */
function locate(el) {
  const di = Number(el.closest('[data-di]')?.dataset.di);
  const miAttr = el.closest('[data-mi]')?.dataset.mi;
  const iiAttr = el.closest('[data-ii]')?.dataset.ii;
  const day = session.days[di];
  const mi = miAttr == null ? null : Number(miAttr);
  const ii = iiAttr == null ? null : Number(iiAttr);
  const mass = mi == null ? null : day?.masses[mi];
  return { di, mi, ii, day, mass, intention: ii == null ? null : mass?.intentions[ii] };
}

let typingSnapshotTaken = false;
function onInput(e) {
  const field = e.target.dataset.field;
  if (!field || field === 'time') return;
  const { day, intention } = locate(e.target);
  if (!typingSnapshotTaken) { snapshot(); typingSnapshotTaken = true; }
  if (field === 'note') day.note = e.target.value;
  else if (intention) intention[field] = e.target.value;
  if (field === 'category') e.target.closest('.intention').querySelector('.dot-btn').replaceWith(colourDot(intention));
  changed({ rerender: false });
}

function onChange(e) {
  typingSnapshotTaken = false; // next round of typing gets its own undo step
  if (e.target.dataset.field !== 'time') return;
  const { day, mass } = locate(e.target);
  if (!e.target.value) { e.target.value = mass.time; return; }
  snapshot();
  mass.time = e.target.value;
  day.masses.sort((a, b) => a.time.localeCompare(b.time));
  changed();
}

function onClick(e) {
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  const { di, day, mass, mi, ii, intention } = locate(e.target);
  snapshot();
  if (action === 'cycle-colour') {
    const keys = Object.keys(CONFIG.colours);
    intention.colour = keys[(keys.indexOf(intentionColour(intention)) + 1) % keys.length];
    e.target.closest('.dot-btn').replaceWith(colourDot(intention));
    changed({ rerender: false });
  } else if (action === 'add-intention') {
    mass.intentions.push({ id: uid(), name: '', category: '', offeredBy: '', colour: '', eventId: '' });
    changed();
    document.querySelector(`.mass[data-di="${di}"][data-mi="${mi}"] li:last-child .name`)?.focus();
  } else if (action === 'remove-intention') {
    mass.intentions.splice(ii, 1);
    changed();
  } else if (action === 'remove-mass') {
    if (mass.intentions.length && !confirm('Remove this Mass and its intentions?')) { undoStack.pop(); return; }
    day.masses.splice(mi, 1);
    changed();
  } else if (action === 'add-mass') {
    const last = day.masses.at(-1)?.time;
    const time = last ? `${String(Math.min(23, Number(last.slice(0, 2)) + 1)).padStart(2, '0')}:00` : '09:00';
    day.masses.push({ id: uid(), time, intentions: [] });
    day.masses.sort((a, b) => a.time.localeCompare(b.time));
    changed();
  }
}

// Drag and drop: move an intention within or between Masses.
let drag = null;
function clearDropMarks() {
  document.querySelectorAll('.drop-target, .drop-before, .drop-end').forEach((el) =>
    el.classList.remove('drop-target', 'drop-before', 'drop-end'));
}
function dropIndex(massEl, clientY) {
  const items = [...massEl.querySelectorAll('.intention')];
  const i = items.findIndex((li) => {
    const r = li.getBoundingClientRect();
    return clientY < r.top + r.height / 2;
  });
  return i === -1 ? items.length : i;
}
function onDragStart(e) {
  if (!e.target.classList?.contains('handle')) return;
  const li = e.target.closest('.intention');
  const { di, mi, ii } = locate(li);
  drag = { di, mi, ii };
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', session.days[di].masses[mi].intentions[ii].name);
  e.dataTransfer.setDragImage(li, 12, 12);
  requestAnimationFrame(() => li.classList.add('dragging'));
}
function onDragOver(e) {
  const massEl = drag && e.target.closest('.mass');
  if (!massEl) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  clearDropMarks();
  massEl.classList.add('drop-target');
  const items = massEl.querySelectorAll('.intention');
  const idx = dropIndex(massEl, e.clientY);
  if (idx < items.length) items[idx].classList.add('drop-before');
  else massEl.querySelector('.intentions').classList.add('drop-end');
}
function onDrop(e) {
  const massEl = drag && e.target.closest('.mass');
  if (!massEl) return;
  e.preventDefault();
  const target = locate(massEl);
  let idx = dropIndex(massEl, e.clientY);
  const source = session.days[drag.di].masses[drag.mi];
  if (target.mass === source && (idx === drag.ii || idx === drag.ii + 1)) return onDragEnd();
  snapshot();
  const [moved] = source.intentions.splice(drag.ii, 1);
  if (target.mass === source && idx > drag.ii) idx--;
  target.mass.intentions.splice(idx, 0, moved);
  onDragEnd();
  changed();
}
function onDragEnd() {
  drag = null;
  clearDropMarks();
  document.querySelectorAll('.dragging').forEach((el) => el.classList.remove('dragging'));
}

// ── Step 3: print ──────────────────────────────────────────────────────────
const SETTING_FIELDS = ['parishName', 'title', 'paperSize', 'fontSize', 'unbooked', 'showCategory', 'showOfferedBy', 'showDots'];

function initSettingsForm() {
  for (const key of SETTING_FIELDS) {
    const el = $(`#set-${key}`);
    if (el.type === 'checkbox') el.checked = Boolean(settings[key]);
    else el.value = settings[key];
    el.addEventListener(el.type === 'text' ? 'input' : 'change', () => {
      settings[key] = el.type === 'checkbox' ? el.checked : el.value;
      store(KEYS.settings, settings);
      hidePreview();
    });
  }
}

function makePdf() {
  if (!window.pdfMake) throw new Error('The PDF tool could not be loaded. Check the internet connection and reload the page.');
  if (!printableDays(session, settings).length && !confirm('There is nothing to print for these dates. Create an empty page anyway?')) return null;
  return pdfMake.createPdf(buildDocDefinition(session, settings));
}

async function downloadPdf() {
  try {
    const pdf = makePdf();
    if (pdf) await pdf.download(pdfFileName(session));
  } catch (err) {
    notify(err.message, 'error');
  }
}

let previewUrl = null;
async function showPreview() {
  try {
    const pdf = makePdf();
    if (!pdf) return;
    const blob = await pdf.getBlob();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(blob);
    $('#preview').src = previewUrl;
    $('#preview-wrap').hidden = false;
    $('#preview-btn').textContent = 'Refresh preview';
    $('#preview-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    notify(err.message, 'error');
  }
}

function hidePreview() {
  if ($('#preview-wrap').hidden) return;
  $('#preview-wrap').hidden = true;
  $('#preview-btn').textContent = 'Preview';
}

// ── Start up ───────────────────────────────────────────────────────────────
function init() {
  // Info buttons: screen readers read the tip; a second click/tap closes it.
  document.querySelectorAll('.info').forEach((b) => {
    b.setAttribute('aria-label', `Help: ${b.dataset.tip}`);
    b.addEventListener('mousedown', (e) => { if (document.activeElement === b) { e.preventDefault(); b.blur(); } });
  });
  initTutorial($('#help-btn'));
  $('#category-list').replaceChildren(...CONFIG.categories.map((c) => h('option', { value: c.name })));
  setRange(session ? [session.start, session.end] : weekRange(1));
  initSettingsForm();

  $('#signin-btn').addEventListener('click', handleSignIn);
  $('#signout-btn').addEventListener('click', handleSignOut);
  $('#load-btn').addEventListener('click', () => loadFromCalendar());
  $('#demo-btn').addEventListener('click', loadSample);
  $('#reload-btn').addEventListener('click', () =>
    session.source === 'sample' ? loadSample() : loadFromCalendar({ reload: true }));
  $('#undo-btn').addEventListener('click', undo);
  $('#download-btn').addEventListener('click', downloadPdf);
  $('#preview-btn').addEventListener('click', showPreview);

  const ranges = { 'this-week': () => weekRange(0), 'next-week': () => weekRange(1), 'this-month': () => monthRange(0), 'next-month': () => monthRange(1) };
  document.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', () => setRange(ranges[b.dataset.range]())));

  const days = $('#days');
  days.addEventListener('input', onInput);
  days.addEventListener('change', onChange);
  days.addEventListener('click', onClick);
  days.addEventListener('dragstart', onDragStart);
  days.addEventListener('dragover', onDragOver);
  days.addEventListener('drop', onDrop);
  days.addEventListener('dragend', onDragEnd);

  if (!gcal.isConfigured()) {
    notify('Google sign-in has not been set up yet. Until it is, you can explore the app with “Try it with sample data”. (Setup steps are in README.md.)');
  } else if (session) {
    notify(`Showing your saved work for ${formatRange(session.start, session.end)}. Sign in to load fresh data from the calendar.`, 'ok', {
      label: 'Start over', run: () => { if (confirmDiscard()) { localStorage.removeItem(KEYS.session); session = null; renderSession(); notify(''); } },
    });
  }
  updateAuthUI();
  renderSession();
}

init();
