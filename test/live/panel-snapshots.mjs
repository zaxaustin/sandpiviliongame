/* ================================================================
   [THE GOLDEN MASTER] — every panel, recorded, so a move can be proved
   to be only a move. 2026-12-21, plans/HANDOFF-2026-12-21.md § E1.

   overlays.js is ~14,700 lines and is being cut into the modular monolith
   one region at a time (plans/OVERLAYS-INTO-THE-MONOLITH.md). A region moved
   VERBATIM must leave every panel the visitor can open exactly as it was.
   npm test cannot say that — it never renders a panel. This does: it opens
   every panel in the Pavilion on one fixed save, at one fixed moment, and
   compares the HTML each one renders against test/snapshots/panels.json.

     npm run build:beta
     npm run preview                                  (:4173, the live suites' port; or SNAP_URL)
     node test/live/panel-snapshots.mjs --record      write the master
     node test/live/panel-snapshots.mjs               compare; exit 1 on ANY difference

   Re-record ONLY when a change to what a panel shows is intended, and say so
   in the commit. A verbatim move that needs a re-record was not verbatim.

   THE PANEL LIST IS DERIVED, NEVER KEPT BY HAND (CLAUDE.md rule 4):
     · every place in data/places.js PLACES (its `door`), and
     · every `open*` name in overlays.js's `Object.assign(window, {…})` block,
   deduplicated by door. A door that throws, or opens nothing, when called
   with no arguments is SKIPPED — and every skip is printed with its reason
   AND kept in the master, so a door that starts throwing tomorrow is a
   difference, not a quiet shrink of the list (rule 5).

   ONE FIXED SAVE (rule 1 — the player's books, never an empty Pavilion):
   two _books.mjs books with notes (yours and a model's), a real course file
   through the real parser plus a hand-made one, a calendar with a timed, an
   untimed and a 🎯 kept-on block, a Log, a path and a note.

   ONE FIXED MOMENT: the page's Date is FROZEN at Monday 2026-12-21 08:30
   (UTC, emulated), and Math.random is a seeded PRNG, RE-SEEDED from the door's
   name before each door — the game loop draws randoms every frame for the
   NPCs, so a single seed at boot would hand each panel a different stream
   depending on how many frames had run. External network is refused.
   KNOWN LIMITS, said rather than hidden (rule 6):
     · Whitespace runs are collapsed (see normalise). A verbatim move made by
       copying bytes cannot change whitespace anyway; a re-typed one could,
       and this would not see it. Moves are made by script, never by hand.
     · 20 doors open nothing when called bare (they need an id) and are
       skipped; seven of them are reached through the EXTRA views below.
       The rest are covered only by their own behaviour suites.
     · innerHTML does not see listeners or closures. The window-export and
       inline-handler guards in npm test, and the behaviour suites, stay.
     · Doors share one page in a fixed order; state one door leaves behind
       can reach the next. The order is deterministic, so this is stable.
   ================================================================ */
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { inlineBook, A_BOOK } from './_books.mjs';
import { PLACES, PLACE_KEYS } from '../../src/game/data/places.js';
import { parseCourse, courseFromLesson } from '../../src/game/data/course-format.js';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = (process.env.SNAP_URL || 'http://localhost:4173').replace(/\/$/, '');
const RECORD = process.argv.includes('--record');
const MASTER = 'test/snapshots/panels.json';
const wait = ms => new Promise(r => setTimeout(r, ms));
const started = Date.now();

/* ---------------------------------------------------------------- the list */
/* CRLF-SAFE (the CLAUDE.md gotcha): a checkout with \r\n must not make the
   scrape find nothing — and finding nothing must never read as "no panels". */
const SRC = readFileSync('src/game/ui/overlays.js', 'utf8').replace(/\r\n/g, '\n');
const at = SRC.indexOf('\nObject.assign(window, {');
if (at < 0) { console.error('✗ could not find the Object.assign(window, {…}) block in src/game/ui/overlays.js — the scrape found NOTHING, which is not the same as no panels'); process.exit(1); }
const end = SRC.indexOf('\n});', at);
/* Comments stripped first: the block's comments name functions in prose
   ("openArchive was exported from this module and on NO window…"), and a
   name in a comment is not an export. */
const block = SRC.slice(at, end).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const exported = [...new Set(block.slice(block.indexOf('{') + 1).split(',').map(s => s.trim()).filter(s => /^[A-Za-z_$][\w$]*$/.test(s)))];
const openers = exported.filter(n => /^open[A-Z]/.test(n));
if (exported.length < 200 || openers.length < 20) {
  console.error(`✗ the export-block scrape looks broken: ${exported.length} exports, ${openers.length} open* names (expected hundreds and dozens)`);
  process.exit(1);
}
const DOORS = [...new Set([...PLACE_KEYS.map(k => PLACES[k].door), ...openers])];

/* ---------------------------------------------------------------- the save */
const T = '2026-12-21';
const EMMA = 'personal-emma';
const ee = courseFromLesson(parseCourse(readFileSync('courses/junior-electrical-engineer.course.md', 'utf8')).lesson,
  { id: 7002, today: '2026-12-01' });
const walden = { id: 7001, title: 'Walden, slowly', track: 'Nature writing', level: 101, begun: '2026-12-01',
  archived: false, category: 'personal', due: null, steps: [
    { title: 'Where I lived', reading: 'Walden', bookSlug: A_BOOK, done: true,
      body: '**Practice:** Write one page on where you live, and what you live for.' },
    { title: 'Reading', done: false, body: '**Practice:** Read for an hour with the phone in another room.' }] };
const SAVE = {
  saveVersion: 1, seenWelcome: true, aiConnections: [], pos: { scene: 'study', x: 5, y: 4 },
  personalLibrary: [inlineBook(), inlineBook(EMMA, 'Emma')],
  courses: [walden, ee],
  read: { [A_BOOK]: '2026-12-02', [EMMA]: '2026-12-10' },
  bookNotes: { [A_BOOK]: [
    { ts: '2026-12-03', text: 'He went to front only the essential facts.', by: { who: 'you', user: 'user 1' } },
    { ts: '2026-12-17', text: '"Deliberately" is the word doing the work.', by: { who: 'you', user: 'user 1' } },
    { ts: '2026-12-18', text: '✨ Summary (AI)\nThoreau lived simply by a pond.', by: { who: 'ai', user: 'user 1', model: 'llama3.1:8b' } }] },
  courseWork: { 7001: { 0: [{ at: '2026-12-04', text: 'A page on the flat.' }] } },
  notes: [{ id: 'n1', title: 'What I want the remote for', body: 'One thing to turn off everything at night.', created: '2026-12-08' }],
  calendar: [
    { id: 1, date: T, start: '09:00', end: '09:30', title: 'Stand-up', note: '', remind: true },
    { id: 2, date: T, start: '', end: '', title: 'Call the library about the hold', note: 'any time today', remind: false },
    { id: 3, date: T, start: '10:00', end: '11:30', title: 'Read Walden', note: '', remind: false, watch: true },
    { id: 4, date: '2026-12-23', start: '14:00', end: '', title: 'Dentist', note: '', remind: true },
  ],
  ideas: [
    { id: 501, text: 'A remote that turns everything off at night', ts: '2026-12-19', kind: 'idea' },
    { id: 502, text: 'Return the library books', ts: '2026-12-20', kind: 'task' },
  ],
  paths: [{ id: 'path-1', title: 'Learn to solder', seed: 'Learn to solder', created: '2026-12-10', updated: '2026-12-18', walked: false,
    steps: [{ ts: '2026-12-10', text: 'Bought an iron.' }, { ts: '2026-12-18', text: 'Tinned the tip.' }] }],
};

/* ---------------------------------------------------------------- the visits */
/* Every derived door is a visit of one press with no arguments. Then a SHORT
   list of views that only exist with something in them — the reader, a
   course, a path, a day on the calendar — reached the way a person reaches
   them (the room first, then the thing in it), with ids from the save above.
   This list is an ADDITION to the derived one, never a replacement for it:
   a door left off it is still pressed bare and still recorded or listed as a
   skip. It is hand-kept because "which id to open" is a fact about this save,
   not about the source — and a step naming a function that is no longer on
   window fails loudly as a skip that differs from the master. */
const WITH_CONTENT = [
  [['openReader', A_BOOK]],
  [['openReader', A_BOOK], ['openFullText', A_BOOK]],
  [['openCourses'], ['openCourse', 7001]],
  [['openCourses'], ['openCourse', 7001], ['openCourseModule', 7001, 0]],
  [['openPaths'], ['openPath', 'path-1']],
  [['openPlanner'], ['openNote', 'n1']],
  [['openCalendar'], ['calSelectDay', T]],
];
const label = steps => steps.map(([f, ...a]) => f + '(' + a.map(x => JSON.stringify(x).replace(/"/g, "'")).join(',') + ')').join(' → ');
const VISITS = [...DOORS.map(d => ({ key: d, steps: [[d]] })), ...WITH_CONTENT.map(s => ({ key: label(s), steps: s }))];

/* ---------------------------------------------------------------- normalise */
/* WHAT IS NOT NORMALISED, BECAUSE IT IS PINNED AT THE SOURCE INSTEAD: dates
   and times (the frozen clock + a UTC timezone + --lang=en-US), generated ids
   such as path-…/b… (Date.now() is frozen and Math.random re-seeded per door),
   and the system voice list (stubbed below). Pinning the cause keeps those
   values IN the master, where a change to them is still seen.

   KEEP THIS MINIMAL. Every rule here is a thing the master can no longer see;
   over-normalise and a real change slips through. Each rule names the
   volatility that forced it — found by recording twice and diffing, never by
   guessing.

   1. Whitespace runs collapse to one space. Indentation inside template
      literals is not something a visitor sees, and a verbatim move that
      re-indents a template must not fail. (Not trimmed inside <pre>/<textarea>
      — none of the panels' text there is volatile, and a collapsed run is
      still compared.)                                                        */
function normalise(html) {
  return html.replace(/\s+/g, ' ').trim();
}
/* Lines break before every tag so a difference is named by the line it is on,
   and panels.json diffs readably in git. */
const toLines = html => normalise(html).split(/(?=<)/).map(s => s.trim()).filter(Boolean);

/* ---------------------------------------------------------------- the page */
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
  args: ['--lang=en-US'], defaultViewport: { width: 1280, height: 900 } });
const p = await browser.newPage();
const pageErrors = [];
let currentDoor = '(boot)';
p.on('pageerror', e => pageErrors.push(currentDoor + ': ' + e.message));
p.on('dialog', d => d.dismiss().catch(() => {}));
await p.emulateTimezone('UTC');
const origin = new globalThis.URL(URL).origin;
const refused = [];
await p.setRequestInterception(true);
p.on('request', r => {
  const u = r.url();
  if (u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:')) r.continue();
  else { refused.push(currentDoor + ': ' + u); r.abort(); }
});
await p.evaluateOnNewDocument(() => {
  /* FROZEN, not advancing: nothing may drift during the run. */
  const Real = Date; const NOW = new Real(2026, 11, 21, 8, 30, 0).getTime();
  class Pinned extends Real {
    constructor(...a) { if (a.length) super(...a); else super(NOW); }
    static now() { return NOW; }
  }
  window.Date = Pinned;
  /* mulberry32 — small, deterministic, good enough for "which coffee line". */
  let s = 1;
  window.__seed = (n) => { s = n >>> 0; };
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.open = () => null;   // a door must not spawn a window the run cannot see
  /* THE MACHINE'S VOICES ARE NOT THE PAVILION'S. Voice Settings lists
     speechSynthesis.getVoices(), which is whatever this copy of Windows has
     installed (twenty-odd "Microsoft …" voices here) and arrives
     asynchronously — so the master would differ by machine and could race.
     Two fixed, plain voices keep the panel's real branch ("only the old
     robotic voices are installed") without recording the OS. Plain objects,
     not SpeechSynthesisVoice: nothing in this run speaks, and if a door ever
     does, assigning one to an utterance throws — a page error, loud. */
  if (window.speechSynthesis) {
    const V = [['Microsoft David - English (United States)', 'en-US'], ['Microsoft Zira - English (United States)', 'en-US']]
      .map(([name, lang], i) => ({ name, lang, voiceURI: name, localService: true, default: i === 0 }));
    window.speechSynthesis.getVoices = () => V.slice();
  }
});
await p.evaluateOnNewDocument(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify(SAVE));
await p.goto(URL + '/', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
await wait(1500);

const seedOf = name => { let h = 2166136261; for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const grab = () => p.evaluate(() => {
  const out = {};
  for (const el of document.querySelectorAll('.overlay.open')) out['#' + el.id] = el.innerHTML;
  const chat = document.getElementById('chatOv');
  if (chat && chat.classList.contains('open')) out['#chatOv'] = chat.innerHTML;
  const d = document.getElementById('dialog');
  if (d && d.style.display === 'block') out['#dialog'] = d.innerHTML;
  return out;
});
const snaps = {};
const skipped = {};
const unsettled = [];
for (const { key: door, steps } of VISITS) {
  currentDoor = door;
  const missing = await p.evaluate(ss => ss.map(s => s[0]).filter(f => typeof window[f] !== 'function'), steps);
  if (missing.length) { skipped[door] = 'not a function on window: ' + missing.join(', '); continue; }
  /* RESET, AND PROVE IT: a panel left up from the last door would be
     recorded as this door's. */
  await p.evaluate(() => { try { window.closeDialog(); } catch {} try { window.closeUI(); } catch {} });
  await wait(60);
  const left = await grab();
  if (Object.keys(left).length) { skipped[door] = 'could not clear the board first: ' + Object.keys(left).join('+'); continue; }
  let res;
  for (const [f, ...args] of steps) {
    res = await p.evaluate((f, args, seed) => {
      window.__seed(seed);
      try { const r = window[f](...args); if (r && typeof r.then === 'function') return Promise.race([   // an async door may never resolve; the settle loop below still reads what it drew
          r.then(() => ({ ok: true }), e => ({ ok: false, err: String(e && e.message || e) })),
          new Promise(ok => setTimeout(() => ok({ ok: true }), 3000))]);
        return { ok: true }; }
      catch (e) { return { ok: false, err: String(e && e.message || e) }; }
    }, f, args, seedOf(door + '/' + f));
    if (!res.ok) break;
    if (steps.length > 1) await wait(150);
  }
  if (!res.ok) { skipped[door] = 'throws' + (steps.length > 1 || steps[0].length > 1 ? '' : ' when called with no arguments') + ': ' + res.err; continue; }
  /* SETTLE: sample until three readings in a row agree (async renders, a
     probe that answers late), up to 3 s. A panel that never settles is
     recorded as it stood and named, because it will flicker. */
  let prev = null, same = 0, cur = null;
  for (let t = 0; t < 3000; t += 80) {
    await wait(80);
    cur = JSON.stringify(await grab());
    same = cur === prev ? same + 1 : 0;
    prev = cur;
    if (same >= 2) break;
  }
  if (same < 2) unsettled.push(door);
  const got = JSON.parse(cur);
  if (!Object.keys(got).length) { skipped[door] = 'opened nothing when called with no arguments'; continue; }
  snaps[door] = Object.fromEntries(Object.keys(got).sort().map(k => [k, toLines(got[k])]));
}
currentDoor = '(after)';
await browser.close();

/* ---------------------------------------------------------------- report */
const sortObj = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
const now = { _note: 'Golden master for test/live/panel-snapshots.mjs. Re-record only for an intended change, and say so in the commit.',
  skipped: sortObj(skipped), panels: sortObj(snaps) };
const secs = ((Date.now() - started) / 1000).toFixed(1);

console.log(`PANEL SNAPSHOTS — ${URL}`);
console.log(`  ${DOORS.length} doors (${PLACE_KEYS.length} places + ${openers.length} open* exports, deduplicated) + ${WITH_CONTENT.length} views with content`);
console.log(`  ${Object.keys(snaps).length} snapshotted · ${Object.keys(skipped).length} skipped`);
for (const [d, why] of Object.entries(now.skipped)) console.log(`    skip ${d} — ${why}`);
if (unsettled.length) console.log(`  ⚠ never settled within 3 s (will flicker): ${unsettled.join(', ')}`);
if (refused.length) console.log(`  external requests refused (${refused.length}):\n    ` + refused.slice(0, 20).join('\n    '));
if (pageErrors.length) console.log(`  ✗ page errors (${pageErrors.length}):\n    ` + pageErrors.join('\n    '));

if (RECORD) {
  mkdirSync('test/snapshots', { recursive: true });
  writeFileSync(MASTER, JSON.stringify(now, null, 1) + '\n');
  console.log(`\n✎ recorded ${MASTER} in ${secs}s`);
  process.exit(pageErrors.length ? 1 : 0);
}

let master;
try { master = JSON.parse(readFileSync(MASTER, 'utf8')); }
catch { console.error(`\n✗ no master at ${MASTER} — run with --record first`); process.exit(1); }

const diffs = [];
for (const d of [...new Set([...Object.keys(master.skipped), ...Object.keys(now.skipped)])].sort()) {
  if (master.skipped[d] !== now.skipped[d]) diffs.push(`${d}: skip changed\n      master: ${master.skipped[d] || '(not skipped)'}\n      now:    ${now.skipped[d] || '(not skipped)'}`);
}
for (const d of [...new Set([...Object.keys(master.panels), ...Object.keys(now.panels)])].sort()) {
  const a = master.panels[d], b = now.panels[d];
  if (!a || !b) { diffs.push(`${d}: ${a ? 'no longer snapshotted' : 'new door, not in the master'}`); continue; }
  for (const id of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    const x = a[id], y = b[id];
    if (!x || !y) { diffs.push(`${d} ${id}: ${x ? 'panel no longer opens' : 'panel newly opens'}`); continue; }
    let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
    if (i === x.length && i === y.length) continue;
    const ctx = x.slice(Math.max(0, i - 2), i).map(l => `        ${l.slice(0, 160)}`).join('\n');
    diffs.push(`${d} ${id}: first difference at line ${i + 1} of ${x.length} (now ${y.length})\n${ctx}\n      - ${(x[i] ?? '(end)').slice(0, 200)}\n      + ${(y[i] ?? '(end)').slice(0, 200)}`);
  }
}
if (diffs.length) {
  console.log(`\n✗ ${diffs.length} difference(s) from ${MASTER}:\n`);
  for (const x of diffs) console.log('  ' + x + '\n');
}
const bad = diffs.length || pageErrors.length;
console.log(bad ? `✗ FAILED in ${secs}s` : `✓ every panel identical to the master (${Object.keys(snaps).length} doors) in ${secs}s`);
process.exit(bad ? 1 : 0);
