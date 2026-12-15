// First-time tutorial, shown as a pop-up. Opens automatically on the first visit
// to this computer, and any time from the "How to use" button.
// To change the wording, edit the SLIDES below.
import { CONFIG } from './config.js';

const SEEN_KEY = 'mi.tutorialSeen.v1';

const dot = (key) => `<i class="dot" style="--dot:${CONFIG.colours[key].colour}"></i>`;

const SLIDES = [
  {
    title: 'Welcome to Mass Intentions',
    art: `
      <div class="mock-steps">
        <div><span class="step">1</span>Choose dates</div>
        <span class="mock-arrow">→</span>
        <div><span class="step">2</span>Check &amp; organise</div>
        <span class="mock-arrow">→</span>
        <div><span class="step">3</span>Print</div>
      </div>`,
    body: `
      <p>This app reads the Mass intentions from the parish Google Calendar and turns them into a
      list that is ready to print.</p>
      <p>It takes three steps. This short tour shows you how. It takes about two minutes.</p>
      <p class="tut-note">You can open this tour again at any time with the <strong>How to use</strong> button at the top of the page.</p>`,
  },
  {
    title: 'Sign in with Google',
    art: `
      <div class="mock-bar"><span class="mock-title">Mass Intentions</span><span class="mock-signin">Sign in with Google</span></div>
      <div class="mock-mail"><span class="mock-envelope">✉</span><div><strong>Your login details</strong><br>are sent to you by email</div></div>`,
    body: `
      <ol>
        <li>Click <strong>Sign in with Google</strong> at the top right.</li>
        <li><strong>Your login details are sent to you through email.</strong> Use the Google account and password from that email.
          Can't find it? Check your spam or junk folder, or ask the parish office.</li>
        <li>Google may show <em>“Google hasn't verified this app”</em>. This is expected for our parish app.
          Click <strong>Continue</strong>, then allow access to the calendar.</li>
      </ol>
      <p class="tut-note">🔒 The app can only <strong>read</strong> the calendar. It cannot change or delete anything.</p>`,
  },
  {
    title: 'Step 1: Choose the calendar and dates',
    art: `
      <div class="mock-form">
        <div class="mock-field wide"><small>Calendar</small><span>Mass Intentions ▾</span></div>
        <div class="mock-chips"><span>This week</span><span class="on">Next week</span><span>Next month</span></div>
        <span class="mock-btn">Load intentions</span>
      </div>`,
    body: `
      <ol>
        <li>Pick the <strong>Mass intentions calendar</strong> from the list.</li>
        <li>Choose the dates, or use a <strong>Quick pick</strong> such as <em>Next week</em>.</li>
        <li>Click <strong>Load intentions</strong>.</li>
      </ol>
      <p class="tut-note">Calendar not in the list? Ask the parish office to share it with your Google account.</p>`,
  },
  {
    title: 'Step 2: Check and organise',
    art: `
      <div class="mock-row">
        <span class="mock-handle">⠿</span>${dot('sorrow')}
        <span class="mock-input grow">Maria Santos</span><span class="mock-input">Ill Health</span>
      </div>
      <div class="mock-offered">Offered by <span class="mock-input grow">The Santos family</span></div>
      <div class="mock-legend">
        <span>${dot('celebration')} ${CONFIG.colours.celebration.label}</span>
        <span>${dot('general')} ${CONFIG.colours.general.label}</span>
        <span>${dot('sorrow')} ${CONFIG.colours.sorrow.label}</span>
      </div>`,
    body: `
      <ul>
        <li><strong>Fix spelling</strong> by typing in any box. Choose a <strong>category</strong> from its list.</li>
        <li><strong>Offered by</strong> shows who offered the Mass (from the event's description).</li>
        <li>The <strong>coloured dot</strong> follows the category. Click a dot to change its colour.</li>
        <li><strong>Drag</strong> ⠿ to move an intention to another Mass. Use <strong>+ Add intention</strong>, <strong>+ Add another Mass</strong>, ✕ or 🗑 to add or remove.</li>
        <li>Made a mistake? Click <strong>↶ Undo</strong>.</li>
      </ul>
      <p class="tut-note">Your changes are saved automatically on this computer. They do <strong>not</strong> change Google Calendar,
      so correct the calendar too if an entry there is wrong.</p>`,
  },
  {
    title: 'Step 3: Print',
    art: `
      <div class="mock-print">
        <div class="mock-paper"><b></b><i></i><i></i><i class="short"></i><i></i><i class="short"></i></div>
        <div class="mock-print-btns"><span class="mock-btn">⤓ Download PDF</span><span class="mock-btn ghost">Preview</span></div>
      </div>`,
    body: `
      <ol>
        <li>Check the print options: parish name, heading, paper size and what to show. Your choices are remembered.</li>
        <li>Click <strong>Preview</strong> to see the page, or <strong>Download PDF</strong> to save it.</li>
        <li>Open the downloaded PDF and print it, or attach it to an email.</li>
      </ol>
      <p class="tut-note">Look for the <span class="info static">i</span> buttons next to options. Point at one, or tap it, for a short tip.</p>`,
  },
  {
    title: 'Tip: entering intentions in Google Calendar',
    art: `
      <div class="mock-cal">
        <div class="ev sorrow"><b>Michael Cascio (Deceased)</b><small>9:15 – 10:15am</small></div>
        <div class="ev free"><b>Available</b><small>7 – 8am</small></div>
      </div>`,
    body: `
      <p>The app understands calendar events entered like this:</p>
      <table class="tut-table">
        <tr><th>Event title</th><td><code>Name (Category)</code>, e.g. <code>Michael Cascio (Deceased)</code></td></tr>
        <tr><th>Two at one Mass</th><td>Separate with a semicolon: <code>A Smith (Deceased); B Jones (Ill Health)</code></td></tr>
        <tr><th>No intention</th><td><code>Available</code></td></tr>
        <tr><th>Start time</th><td>The Mass time</td></tr>
        <tr><th>Description</th><td>Who offered the Mass, e.g. <code>The Smith family</code></td></tr>
      </table>
      <p class="tut-note">That's it. Click <strong>Get started</strong> to begin.</p>`,
  },
];

export function initTutorial(openButton) {
  let index = 0;

  const dialog = document.createElement('dialog');
  dialog.className = 'tutorial';
  dialog.setAttribute('aria-labelledby', 'tut-title');
  dialog.innerHTML = `
    <button class="tut-x" type="button" aria-label="Close the tutorial">✕</button>
    <div class="tut-art" aria-hidden="true"></div>
    <div class="tut-content">
      <p class="tut-count"></p>
      <h2 id="tut-title"></h2>
      <div class="tut-body"></div>
    </div>
    <div class="tut-nav">
      <div class="tut-dots" role="tablist" aria-label="Tutorial pages"></div>
      <div class="tut-buttons">
        <button type="button" class="btn link" data-tut="skip">Skip tour</button>
        <button type="button" class="btn" data-tut="back">← Back</button>
        <button type="button" class="btn primary" data-tut="next">Next →</button>
      </div>
    </div>`;
  document.body.append(dialog);

  const $ = (sel) => dialog.querySelector(sel);
  const dots = SLIDES.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `Page ${i + 1}: ${s.title}`);
    b.addEventListener('click', () => show(i));
    $('.tut-dots').append(b);
    return b;
  });

  function show(i) {
    index = Math.max(0, Math.min(SLIDES.length - 1, i));
    const s = SLIDES[index];
    const last = index === SLIDES.length - 1;
    $('.tut-art').innerHTML = s.art;
    $('#tut-title').textContent = s.title;
    $('.tut-body').innerHTML = s.body;
    $('.tut-count').textContent = `${index + 1} of ${SLIDES.length}`;
    $('[data-tut="back"]').disabled = index === 0;
    $('[data-tut="next"]').textContent = last ? 'Get started ✓' : 'Next →';
    $('[data-tut="skip"]').hidden = last;
    dots.forEach((d, j) => d.setAttribute('aria-selected', String(j === index)));
    $('.tut-content').scrollTop = 0;
  }

  function open() {
    show(0);
    dialog.showModal();
    $('[data-tut="next"]').focus();
  }

  $('[data-tut="next"]').addEventListener('click', () => (index === SLIDES.length - 1 ? dialog.close() : show(index + 1)));
  $('[data-tut="back"]').addEventListener('click', () => show(index - 1));
  $('[data-tut="skip"]').addEventListener('click', () => dialog.close());
  $('.tut-x').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // click outside
  dialog.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });
  dialog.addEventListener('close', () => localStorage.setItem(SEEN_KEY, new Date().toISOString()));

  openButton?.addEventListener('click', open);
  if (!localStorage.getItem(SEEN_KEY)) open();
}
