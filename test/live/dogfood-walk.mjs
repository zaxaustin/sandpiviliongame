/* THE STEWARD'S MORNING — a usability walk, every step photographed (2026-12-20).
   Needs `npm run preview` (dist/ on :4173). NO AI connection in the save.

   Not a feature test — butler-bar.mjs and sebastian-calendar.mjs hold the
   behaviour. This asks the question those cannot: CAN A PERSON FIND IT?
   So it goes by MOUSE wherever a person would (the 🎩 button, the ☰ menu,
   the ✕), never by window.openX(), and it fails when a door is missing from
   where a person would look for it.

   Asked for by the steward the day they started living in beta.8: "make sure
   I can use the game myself and that these features … are sensible and easy
   to access and streamline". The pictures are the point: SHOTS=<dir> writes
   them, and a person reads every one (CLAUDE.md rule 2).

   The clock is pinned to Monday 2026-12-21 08:30 local — a real morning. A
   player's book is on the shelf (rule 1: never an empty save). */
import puppeteer from 'file:///C:/Users/resto/Desktop/projects/sand%20pavilion%20game/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { withBooks, inlineBook } from './_books.mjs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const D = '2026-12-21';

const SAVE = withBooks({ seenWelcome: true, aiConnections: [],
  calendar: [
    { id: 20, date: D, start: '08:00', end: '08:25', title: 'Inbox to zero', note: '', remind: false, watch: true },   // 🎯 ended before you sat down
    { id: 21, date: D, start: '10:00', end: '10:30', title: 'Stand-up', note: '', remind: true },
    { id: 22, date: D, start: '13:00', end: '14:00', title: 'Lunch with Ana', note: '', remind: false },
  ] }, inlineBook());

async function boot(width, height) {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width, height } });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  /* Every request that came back missing. favicon.ico 404'd on every load
     until 2026-12-21 — harmless, and a red line in the console of anyone who
     opens it, which is where a real error then hides. */
  const missing = [];
  p.on('response', r => { if (r.status() >= 400) missing.push(r.status() + ' ' + r.url()); });
  p.on('requestfailed', r => missing.push('failed ' + r.url()));
  await p.evaluateOnNewDocument(() => {
    const Real = Date, OFF = new Real(2026, 11, 21, 8, 30, 0).getTime() - Real.now();
    class Pinned extends Real {
      constructor(...a) { if (a.length) super(...a); else super(Real.now() + OFF); }
      static now() { return Real.now() + OFF; }
    }
    window.Date = Pinned;
  });
  await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(SAVE));
  await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
  return { b, p, errs, missing };
}
const visible = (p, sel) => p.evaluate((s) => {
  const e = document.querySelector(s); if (!e) return false;
  const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
  return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0
    && r.right <= innerWidth && r.bottom <= innerHeight && r.left >= 0 && r.top >= 0;
}, sel);
const ovOpen = (p, id) => p.evaluate((i) => { const e = document.getElementById(i); return !!e && getComputedStyle(e).display !== 'none'; }, id);

const { b, p, errs, missing } = await boot(1280, 800);
const shot = async (n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/walk-' + n + '.png' }); };
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const out = () => p.evaluate(() => document.getElementById('butlerOut').innerText);
const type = async (t) => { await p.evaluate(() => { document.getElementById('butlerInput').value = ''; }); await p.type('#butlerInput', t); await wait(150); };
const clickText = (sel, re) => p.evaluate((s, src) => {
  const r = new RegExp(src, "i"); const e = [...document.querySelectorAll(s)].find(x => r.test(x.textContent) && x.offsetParent);
  if (e) e.click(); return !!e;
}, sel, re.source);

console.log('\n1 · arriving\n');
ok('the page asked for nothing that is not there (favicon.ico included)', missing.length === 0, missing.slice(0, 3).join(' | '));
ok('and the tab has the Pavilion\'s own icon', await p.evaluate(async () => {
  const l = document.querySelector('link[rel="icon"]'); if (!l) return false;
  const r = await fetch(l.href); return r.ok && (await r.arrayBuffer()).byteLength > 0;
}));
await shot('0-title');
await p.click('#startBtn');
await wait(900);
ok('the 🎩 is on screen without hunting', await visible(p, '#butlerBtn'));
ok('the ☰ menu is on screen', await visible(p, '#menuBtn'));
ok('the now strip says what is next (nothing is on yet at 08:30)',
  /Stand-up 10:00/.test(await p.evaluate(() => document.getElementById('nowStrip').textContent)),
  await p.evaluate(() => document.getElementById('nowStrip').textContent));
await shot('1-arrived');
/* 🎯 (C2) the block you asked him to keep you on ended before you sat down:
   he asks once, and the answer is a press. */
let asked = false;
for (let i = 0; i < 12 && !asked; i++) { await wait(250); asked = await p.evaluate(() => document.getElementById('butlerPing').classList.contains('show')); }
const askText = await p.evaluate(() => document.getElementById('butlerPingText').innerText);
ok('🎯 he asks about the block that ended before you arrived: "How did it go?"', asked && /How did it go/.test(askText) && /Inbox to zero/.test(askText), askText.replace(/\n/g, ' / '));
ok('…as a card; nothing opened', !(await p.evaluate(() => document.getElementById('butlerBar').classList.contains('show') || !!document.querySelector('.overlay.open'))));
await shot('1a-asked');
await p.click('#ciKept'); await wait(250);
ok('[Kept it], by mouse, is kept on the block', (await save()).calendar.find(e => e.id === 20).kept === 'kept');
ok('…and said back as a fact, with an Undo', /Noted, as a fact about the day: kept it/.test(await p.evaluate(() => document.getElementById('butlerPingText').innerText)) && await p.$('#ciUndo') !== null);
await shot('1b-answered');
await p.click('#butlerPing .pingDismiss'); await wait(200);
ok('the card goes by its ✕', !(await p.evaluate(() => document.getElementById('butlerPing').classList.contains('show'))));

console.log('\n2 · the 🎩, by mouse\n');
await p.click('#butlerBtn');
await wait(300);
ok('the bar opened and the cursor is in it', await p.evaluate(() => document.getElementById('butlerBar').classList.contains('show') && document.activeElement.id === 'butlerInput'));
const empty = await out();
ok('the empty bar shows the day', /Stand-up/.test(empty) && /Lunch with Ana/.test(empty), empty.split('\n').slice(0, 3).join(' / '));
ok('and teaches what to type (an example, not a blank box)', await p.evaluate(() => {
  const i = document.getElementById('butlerInput'); return /\w+ \w+/.test(i.placeholder || '') || /e\.g\.|try/i.test(document.getElementById('butlerOut').innerText);
}), await p.evaluate(() => document.getElementById('butlerInput').placeholder));
await shot('2-bar-empty');

console.log('\n3 · put the morning down\n');
await type('block 8:45-9:45 for writing');
ok('the preview says what it will do before anything is written', /Writing/.test(await out()) && /08:45/.test(await out()), (await out()).split('\n')[0]);
await shot('3-preview');
await p.keyboard.press('Enter'); await wait(250);
ok('a card asks first', await p.evaluate(() => !!document.getElementById('bbDo')));
await shot('4-card');
await p.click('#bbDo'); await wait(250);
ok('the done line says what was done', /Writing/.test(await out()), (await out()).split('\n')[0]);
ok('and it is in the save', (await save()).calendar.some(e => e.title === 'Writing' && e.start === '08:45'));
await shot('5-done');
await type('call mum at 4pm for an hour');
await p.keyboard.press('Enter'); await wait(250);
const ambiguous = await p.evaluate(() => document.querySelectorAll('#butlerOut .bbReading').length);
if (await p.evaluate(() => !!document.getElementById('bbDo'))) await p.click('#bbDo');
await wait(250);
const mum = (await save()).calendar.find(e => /mum/i.test(e.title));
ok('"call mum at 4pm for an hour" lands 16:00–17:00', mum && mum.start === '16:00' && mum.end === '17:00', mum ? JSON.stringify(mum) : 'not written; readings: ' + ambiguous + ' / ' + (await out()).split('\n')[0]);
await shot('6-mum');

console.log('\n4 · the strip, after closing the bar\n');
await p.keyboard.press('Escape'); await wait(250);
ok('Esc closes the bar', !(await p.evaluate(() => document.getElementById('butlerBar').classList.contains('show'))));
await p.evaluate(() => window.refreshNowStrip(true));
const strip = await p.evaluate(() => document.getElementById('nowStrip').textContent);
ok('the strip now leads with the writing block', /Writing/.test(strip), strip);
await shot('7-strip');

console.log('\n5 · finding the calendar by MENU\n');
await p.click('#menuBtn'); await wait(300);
ok('☰ opens the menu', await ovOpen(p, 'menuOv'));
const sections = await p.evaluate(() => {
  const out = []; let cur = '';
  for (const e of document.querySelectorAll('#menuPanel .menuSection, #menuPanel .menuItem')) {
    if (e.classList.contains('menuSection')) cur = e.textContent.trim(); else out.push([cur, e.textContent.trim()]);
  }
  return out;
});
const calIn = sections.filter(([, t]) => /calendar/i.test(t)).map(([s]) => s);
ok('the calendar is under "Your day", where a person looking for their schedule looks', calIn.some(s => /your day/i.test(s)), 'found under: ' + (calIn.join(', ') || 'nowhere'));
const sebIn = sections.filter(([, t]) => /sebastian/i.test(t) || /🎩/.test(t)).map(([s]) => s);
ok('Sebastian-at-a-word is in "Your day" too (a door for those who never notice the hat)', sebIn.some(s => /your day/i.test(s)), 'found under: ' + (sebIn.join(', ') || 'nowhere'));
/* 📜 (2026-12-20, B2) The direction sentence is a thing you read in the
   morning, so the record lives where the morning starts. */
const trIn = sections.filter(([, t]) => /track record/i.test(t)).map(([s]) => s);
ok('📜 Your track record is in "Your day" too', trIn.some(s => /your day/i.test(s)), 'found under: ' + (trIn.join(', ') || 'nowhere'));
await shot('8-menu');
const opened = await clickText('#menuPanel .menuItem', /calendar/i);
await wait(350);
ok('pressing it opens the calendar', opened && await ovOpen(p, 'calendarOv'));
await shot('9-calendar-month');
const dayView = await p.evaluate(() => document.getElementById('calendarPanel').innerText);
const onToday = /today/i.test(dayView) && /Writing/.test(dayView);
if (!onToday) { await p.evaluate((d) => window.calSelectDay(d), D); await wait(250); }
ok('the calendar opens ON today, not a month you must click into', onToday, onToday ? '' : 'had to select the day');
const day = await p.evaluate(() => document.getElementById('calendarPanel').innerText);
ok('today lists the writing block at 08:45 (▶ now comes when it starts)', /08:45[\s\S]{0,20}Writing/.test(day));
ok('and the free stretches', /Free from now/.test(day));
ok('and 🎩 Tell Sebastian', await p.evaluate(() => !!document.getElementById('calTellSeb')));
await shot('10-calendar-day');
/* 🎯 (C2) can a person find "keep me on it"? On the block itself, by mouse. */
ok('🎯 the block you answered says what you said', /You said: kept it/.test(await p.evaluate(() => document.querySelector('[data-cal="20"]').innerText)));
ok('every block with an end offers 🎯 Keep me on it, on the block itself', await p.$('#calWatch-21') !== null && await p.$('#calWatch-22') !== null);
await p.click('#calWatch-21'); await wait(250);
const su = (await save()).calendar.find(e => e.id === 21);
ok('one press: Sebastian will check in on Stand-up, and the day says when', su.watch === true && /checks in at 10:00 and 10:30/.test(await p.evaluate(() => document.querySelector('[data-cal="21"]').innerText)));
await p.evaluate(() => document.querySelector('[data-cal="21"]').scrollIntoView());
await shot('10b-keep-me-on-it');

console.log('\n6 · change of plan, from the calendar\n');
await p.click('#calTellSeb'); await wait(250);
await type('push the call back 30 minutes');
await p.keyboard.press('Enter'); await wait(250);
if (await p.evaluate(() => !!document.getElementById('bbDo'))) await p.click('#bbDo');
await wait(250);
const moved = (await save()).calendar.find(e => /mum/i.test(e.title));
ok('the call moved to 16:30–17:30', moved && moved.start === '16:30' && moved.end === '17:30', moved && moved.start + '–' + moved.end);
ok('and the day underneath redrew', await p.evaluate(() => /16:30/.test(document.getElementById('calendarPanel').innerText)));
await type('when am I free');
await p.keyboard.press('Enter'); await wait(250);
ok('"when am I free" answers in place', /Free today/.test(await out()), (await out()).split('\n')[0]);
await shot('11-free-over-calendar');

console.log('\n7 · friction, in one breath\n');
await type('fix: I could not find the calendar in the menu');
await p.keyboard.press('Enter'); await wait(250);
if (await p.evaluate(() => !!document.getElementById('bbDo'))) await p.click('#bbDo');
await wait(800); // the 600 ms note autosave
ok('a friction note exists', (await save()).notes.some(n => /could not find the calendar/.test(n.body || '') && (n.tags || []).includes('friction')));
await shot('12-friction');

console.log('\n8 · what he did, and taking it back\n');
const ledgerBtn = await clickText('#butlerBar button, #butlerBar a', /What Sebastian has done|has done/i);
await wait(250);
ok('"What Sebastian has done" is a visible button in the bar', ledgerBtn);
const before = (await save()).calendar.length;
const undone = await p.evaluate(() => {
  const row = [...document.querySelectorAll('#butlerOut .bbLedgerRow')].find(r => /Writing/.test(r.innerText));
  const btn = row && row.querySelector('button'); if (btn) btn.click(); return !!btn;
});
await wait(300);
ok('[Undo] on the writing block takes it off the calendar', undone && (await save()).calendar.length === before - 1 && !(await save()).calendar.some(e => e.title === 'Writing'));
await shot('13-ledger');
await p.keyboard.press('Escape'); await wait(200);
await p.keyboard.press('Escape'); await wait(200);

console.log('\n8½ · ☀ Today says when, and a calendar row opens its day\n');
/* Found by the scout, 2026-12-21: Today's calendar rows had no times, and
   pressing one opened Upcoming (everything dated) instead of the day. */
await p.click('#menuBtn'); await wait(250);
ok('☀ Today is in the menu, by mouse', await clickText('#menuPanel .menuItem', /☀ Today/));
await wait(300);
ok('☀ Today opened', await ovOpen(p, 'thedayOv'));
/* the waiting items only: "Written today" below them is cursor:default, a record and not a door */
const rows = await p.evaluate(() => [...document.querySelectorAll('#thedayPanel .card[onclick] .t')].map(e => e.innerText.trim()));
ok('a timed calendar row shows its start and end: "13:00–14:00 Lunch with Ana"', rows.some(r => /13:00–14:00\s+Lunch with Ana/.test(r)), rows.join(' / '));
ok('every calendar row today carries its time', ['Stand-up', 'Lunch with Ana', 'Inbox to zero'].every(t => rows.some(r => new RegExp('\\d\\d:\\d\\d–\\d\\d:\\d\\d\\s+' + t).test(r))));
ok('the cap of five and its reason are untouched', rows.length <= 5 && /Five at most, on purpose/.test(await p.evaluate(() => document.getElementById('thedayPanel').innerText)), rows.length + ' rows');
await shot('13c-today');
await clickText('#thedayPanel .card', /Lunch with Ana/); await wait(350);
ok('pressing the calendar row opens the CALENDAR, not Upcoming', await ovOpen(p, 'calendarOv') && !(await ovOpen(p, 'upcomingOv')));
const dayOf = await p.evaluate(() => document.getElementById('calendarPanel').innerText);
ok('…on THAT day (its own add form says so), with the entry in it', !!(await p.$('#calEvTitle')) && /Lunch with Ana/.test(dayOf) && new RegExp('Add to ' + D).test(dayOf), (/Add to [\d-]+/.exec(dayOf) || ['no day form'])[0]);
await shot('13d-today-to-day');
await p.evaluate(() => document.querySelector('#calendarPanel .xbtn').click()); await wait(200);
await p.click('#menuBtn'); await wait(250);
await clickText('#menuPanel .menuItem', /☀ Today/); await wait(300);
const bookRow = await clickText('#thedayPanel .card', /📚/);
await wait(400);
ok('a row that is NOT a calendar entry still goes where it went (📚 → the reader)', bookRow && await ovOpen(p, 'readerOv') && !(await ovOpen(p, 'calendarOv')));
await p.keyboard.press('Escape'); await wait(250);

console.log('\n8¾ · the walk brings you back\n');
/* Found by the scout, 2026-12-21: Walk → a step → ✕ landed you in the open
   world, and the walk was three presses away. Every door of the stage in
   front of you, by mouse; closed by ✕ on the first, by Esc on the rest. */
await p.click('#menuBtn'); await wait(250);
ok('🚶 the walk is in the menu', await clickText('#menuPanel .menuItem', /A walk through the Pavilion/));
await wait(300);
const stageOf = () => p.evaluate(() => { const c = [...document.querySelectorAll('#tutorialPanel .card .t')].find(e => /·/.test(e.textContent) && /[A-Z]{3}/.test(e.textContent)); return c ? c.innerText.trim() : ''; });
const stage = await stageOf();
const doorButtons = await p.evaluate(() => [...document.querySelectorAll('#tutorialPanel button')].filter(x => /^tutorialGo\(/.test(x.getAttribute('onclick') || '')).map(x => x.textContent.trim()));
ok('the walk offers doors to press', doorButtons.length >= 2, doorButtons.join(' / '));
let doorN = 0;
for (const label of doorButtons) {
  if (!(await ovOpen(p, 'tutorialOv'))) { await p.click('#menuBtn'); await wait(200); await clickText('#menuPanel .menuItem', /A walk through the Pavilion/); await wait(250); }
  await p.evaluate(() => { document.getElementById('tutorialOv').scrollTop = 120; });
  const pressed = await p.evaluate((l) => { const x = [...document.querySelectorAll('#tutorialPanel button')].find(e => e.textContent.trim() === l && /^tutorialGo\(/.test(e.getAttribute('onclick') || '')); if (x) x.click(); return !!x; }, label);
  await wait(350);
  const left = !(await ovOpen(p, 'tutorialOv')) && await p.evaluate(() => !!document.querySelector('.overlay.open'));
  if (doorN === 0) await shot('13e-walk-door');
  const byX = doorN === 0 && await p.evaluate(() => { const x = document.querySelector('.overlay.open .xbtn'); if (x) x.click(); return !!x; });
  if (!byX) await p.keyboard.press('Escape');
  await wait(300);
  const back = await ovOpen(p, 'tutorialOv');
  ok(`"${label}" → ${byX ? '✕' : 'Esc'} lands back on the walk`, pressed && left && back, pressed ? (left ? '' : 'the door opened no room') : 'button gone');
  if (back) {
    ok(`  …at the same stage, scrolled where you were, and it says so`, (await stageOf()) === stage
      && await p.evaluate(() => document.getElementById('tutorialOv').scrollTop) > 0
      && await visible(p, '#tutBack'));
  }
  if (doorN === 0) await shot('13f-walk-back');
  doorN++;
}
/* Room to room inside the visit keeps the way back: the shelf → a book → Esc. */
await clickText('#tutorialPanel button', /Your Shelf/); await wait(300);
const toBook = await p.evaluate(() => { const x = [...document.querySelectorAll('#myLibOv [onclick*="openReader"]')][0]; if (x) x.click(); return !!x; });
await wait(400);
ok('walk → 📕 Your Shelf → a book: the reader is up', toBook && await ovOpen(p, 'readerOv'));
await p.keyboard.press('Escape'); await wait(300);
ok('…and Esc from the BOOK still lands back on the walk', await ovOpen(p, 'tutorialOv'));
/* A press that hands you on (closeUI();talkTo(…)) lands where it points.
   Stage 2's "👥 Who to ask" door is not on this save's stage, so the door
   press is the function the button runs; the resident is pressed by mouse. */
await p.evaluate(() => window.tutorialGo('openRoster')); await wait(300);
await clickText('#rosterOv [onclick]', /Sebastian/); await wait(400);
ok('walk → 👥 Who to ask → Sebastian: the chat is up and the walk did NOT jump over it',
  await p.evaluate(() => getComputedStyle(document.getElementById('chatOv')).display !== 'none') && !(await ovOpen(p, 'tutorialOv')));
await p.keyboard.press('Escape'); await wait(300);
if (!(await ovOpen(p, 'tutorialOv'))) { await p.click('#menuBtn'); await wait(200); await clickText('#menuPanel .menuItem', /A walk through the Pavilion/); await wait(250); }
await p.evaluate(() => document.querySelector('#tutorialPanel .xbtn').click()); await wait(250);
ok('✕ on the walk itself is the open world, as always', !(await p.evaluate(() => !!document.querySelector('.overlay.open'))));
await p.click('#menuBtn'); await wait(250);
await clickText('#menuPanel .menuItem', /All rooms/); await wait(250);   // the rooms are the menu's second page (menu-all-rooms)
await clickText('#menuPanel .menuItem', /Your Shelf/); await wait(300);
ok('a room opened NOT from the walk…', await ovOpen(p, 'myLibOv'));
await p.evaluate(() => document.querySelector('#myLibOv .xbtn').click()); await wait(300);
ok('…closes to the open world exactly as before', !(await p.evaluate(() => !!document.querySelector('.overlay.open'))));

console.log('\n9 · every panel the walk opened closes by its ✕\n');
await p.click('#menuBtn'); await wait(250);
await p.evaluate(() => document.querySelector('#menuPanel .xbtn').click()); await wait(250);
ok('the menu closes by ✕', !(await ovOpen(p, 'menuOv')));
await p.evaluate(() => window.openCalendar()); await wait(250);
await p.evaluate(() => document.querySelector('#calendarPanel .xbtn, #calendarOv .xbtn').click()); await wait(250);
ok('the calendar closes by ✕', !(await ovOpen(p, 'calendarOv')));
await p.click('#menuBtn'); await wait(250);
await clickText('#menuPanel .menuItem', /Your track record/); await wait(350);
ok('📜 the track record opens from the menu, by mouse', await ovOpen(p, 'trackRecordOv'));
await shot('13b-track-record');
await p.evaluate(() => document.querySelector('#trackRecordPanel .xbtn').click()); await wait(250);
ok('📜 the track record closes by ✕', !(await ovOpen(p, 'trackRecordOv')));
await p.click('#butlerBtn'); await wait(200);
const bx = await p.evaluate(() => { const x = document.querySelector('#butlerBar .xbtn, #butlerBar [onclick*="closeButlerBar"]'); if (x) x.click(); return !!x; });
await wait(200);
ok('the bar has a ✕ of its own (not only Esc)', bx && !(await p.evaluate(() => document.getElementById('butlerBar').classList.contains('show'))));
ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();

console.log('\n10 · small and large screens\n');
for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  const r = await boot(w, h);
  await r.p.click('#startBtn'); await wait(800);
  await r.p.click('#butlerBtn'); await wait(250);
  const fits = await visible(r.p, '#butlerBar');
  const coversHat = await r.p.evaluate(() => {
    const a = document.getElementById('butlerBar').getBoundingClientRect(), h = document.getElementById('nowStrip').getBoundingClientRect();
    return h.width > 0 && !(a.right < h.left || a.left > h.right || a.bottom < h.top || a.top > h.bottom);
  });
  ok(`${w}×${h}: the bar fits on screen`, fits);
  ok(`${w}×${h}: the bar does not cover the now strip`, !coversHat);
  if (SHOTS) await r.p.screenshot({ path: `${SHOTS}/walk-14-bar-${w}.png` });
  await r.p.keyboard.press('Escape'); await wait(150);
  await r.p.click('#menuBtn'); await wait(250);
  ok(`${w}×${h}: the menu's Resume is reachable`, await visible(r.p, '#menuPanel .menuResume'));
  if (SHOTS) await r.p.screenshot({ path: `${SHOTS}/walk-15-menu-${w}.png` });
  ok(`${w}×${h}: zero page errors`, r.errs.length === 0, r.errs.slice(0, 2).join(' | '));
  await r.b.close();
}

console.log(failed ? `\n✗ ${failed} failed — each FAIL is a place a person would get lost` : '\n✓ the morning walks: found by mouse, said what it did, one way back');
process.exit(failed ? 1 : 0);
