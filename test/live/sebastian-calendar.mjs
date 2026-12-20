/* SEBASTIAN AND THE CALENDAR — slice 2, driven in the real build (2026-12-19).
   Needs `npm run preview` (dist/ on :4173). NO AI connection in the save.

   The steward's own problem: "managing a schedule … staying on topic". So:
     1. the NOW STRIP says what you are on and what is next, without asking
     2. "block 12-1pm for lunch" → a belled entry, after a card
     3. "move the dentist to 5pm" keeps its length; "push lunch back 30
        minutes" shifts it; Undo in the ledger puts a move back exactly
     4. "what's next" and "when am I free" answer in place, write nothing
     5. the calendar's day view marks ▶ now, names the free stretches, and
        "🎩 Tell Sebastian" there puts an undated entry on THAT day
     6. "Always" for calendar entries grants only that kind
     7. clicking the strip opens today

   THE PAGE'S CLOCK IS PINNED to Saturday 2026-12-19 10:00 local, so the suite
   means the same thing at any hour it is run (its first runs crossed
   midnight). Only Date is shifted; timers run at real speed. */
import puppeteer from 'file:///C:/Users/resto/Desktop/projects/sand%20pavilion%20game/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { readFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const BOOK = readFileSync(new URL('../fixtures/chapters/numerals-discourses.txt', import.meta.url), 'utf8');
const T = '2026-12-19';

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument(() => {
  const Real = Date, OFF = new Real(2026, 11, 19, 10, 0, 0).getTime() - Real.now();
  class Pinned extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + OFF); }
    static now() { return Real.now() + OFF; }
  }
  window.Date = Pinned;
});
await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify({ seenWelcome: true, aiConnections: [],
    personalLibrary: [{ slug: 'personal-discourses', title: 'Numerical Discourses', tradition: 'Personal', personal: true,
      license: '', added: '2026-08-03', category: 'personal', attribution: '', doc: { summary: '', sections: [], fullText: { text: BOOK } } }],
    calendar: [
      { id: 11, date: T, start: '09:30', end: '11:00', title: 'Deep work', note: '', remind: false },
      { id: 12, date: T, start: '14:30', end: '15:30', title: 'Dentist', note: '', remind: true },
      { id: 13, date: T, start: '16:00', end: '', title: 'Call with Sam', note: '', remind: false },
    ] }));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
await wait(800);

const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const out = () => p.evaluate(() => document.getElementById('butlerOut').innerText);
const ev = async (title) => (await save()).calendar.find(e => e.title === title);
const type = async (t) => { await p.evaluate(() => { document.getElementById('butlerInput').value = ''; }); await p.type('#butlerInput', t); await wait(120); };
const press = async (k) => { await p.keyboard.press(k); await wait(220); };
const doIt = async () => { await press('Enter'); if (await p.evaluate(() => !!document.getElementById('bbDo'))) await press('Enter'); };
const shot = async (n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/cal-' + n + '.png' }); };

console.log('\n1 · the now strip\n');
ok('the page clock is pinned (sanity)', await p.evaluate(() => new Date().getHours() === 10 && new Date().getDate() === 19));
const strip = await p.evaluate(() => { const e = document.getElementById('nowStrip'); return e.classList.contains('show') ? e.textContent : ''; });
ok('it says what you are on, until when, and what is next', strip === '▶ Now: Deep work · until 11:00 · then Dentist 14:30', strip);
await shot('1-strip');

console.log('\n2 · block time\n');
await p.evaluate(() => window.openButlerBar());
await type('block 12-1pm for lunch');
ok('the preview names the day, the hours and the bell', /On the calendar: “Lunch” · today 12:00–13:00 🔔/.test(await out()), (await out()).split('\n')[0]);
ok('typing wrote nothing', !(await ev('Lunch')));
await press('Enter');
ok('a card first', await p.evaluate(() => !!document.getElementById('bbDo')));
await press('Enter');
let e = await ev('Lunch');
ok('[Do it] writes 12:00–13:00, belled', e && e.start === '12:00' && e.end === '13:00' && e.remind === true, JSON.stringify(e));

console.log('\n3 · move, shift, undo\n');
await type('move the dentist to 5pm');
ok('the preview says from and to', /Move “Dentist” today 14:30 → today 17:00/.test(await out()), (await out()).split('\n')[0]);
await doIt();
e = await ev('Dentist');
ok('moved to 17:00, and still an hour long', e.start === '17:00' && e.end === '18:00', e.start + '–' + e.end);
await type('push lunch back 30 minutes');
await doIt();
e = await ev('Lunch');
ok('"push lunch back 30 minutes" → 12:30–13:30', e.start === '12:30' && e.end === '13:30', e.start + '–' + e.end);
await p.evaluate(() => window.butlerShowLedger(true));
await wait(150);
const rows = await p.evaluate(() => [...document.querySelectorAll('#butlerOut .bbLedgerRow')].map(r => r.innerText));
const dIdx = rows.findIndex(r => /Dentist/.test(r));
await p.evaluate((i) => document.querySelectorAll('#butlerOut .bbLedgerRow')[i].querySelector('button').click(), dIdx);
await wait(200);
e = await ev('Dentist');
ok('Undo puts the dentist back exactly: 14:30–15:30, belled', e.start === '14:30' && e.end === '15:30' && e.remind === true, e.start + '–' + e.end);
await shot('2-ledger');
await p.evaluate(() => window.butlerShowLedger(false));

console.log('\n4 · what now, and when am I free\n');
const before = JSON.stringify((await save()).calendar);
await type("what's next");
await press('Enter');
ok('"what\'s next" answers in place', /Now: Deep work · until 11:00 · then Lunch 12:30/.test(await out()), (await out()).split('\n')[0]);
await type('when am I free');
await press('Enter');
const free = await out();
ok('"when am I free" names the gaps from now', /Free today: 11:00–12:30 · 13:30–14:30 · 15:30–16:00 · 16:30–22:00/.test(free), free.split('\n')[0]);
ok('neither wrote anything', JSON.stringify((await save()).calendar) === before);
await shot('3-free');
await press('Escape');

console.log('\n5 · the calendar and Sebastian, one place\n');
await p.evaluate((d) => window.calSelectDay(d), T);
await wait(250);
const day = await p.evaluate(() => document.getElementById('calendarPanel').innerText);
ok('today\'s view marks ▶ now on Deep work', /▶ now\s+09:30–11:00\s+Deep work/.test(day));
ok('and names the free stretches', /Free from now: 11:00–12:30/.test(day));
await shot('4-day');
await p.evaluate(() => window.calSelectDay('2026-12-25'));
await wait(200);
await p.evaluate(() => document.getElementById('calTellSeb').click());
await wait(200);
ok('"🎩 Tell Sebastian" opens the bar over the day', await p.evaluate(() => document.getElementById('butlerBar').classList.contains('show') && document.activeElement.id === 'butlerInput'));
await type('block 2-3pm for wrapping gifts');
ok('an undated entry lands on the day being shown', /Friday 2026-12-25 14:00–15:00/.test(await out()), (await out()).split('\n')[0]);
await doIt();
e = await ev('Wrapping gifts');
ok('written on Friday', e && e.date === '2026-12-25');
ok('and the day view under the bar redrew to show it', await p.evaluate(() => document.getElementById('calendarPanel').innerText.includes('Wrapping gifts')));
await shot('5-friday');

console.log('\n6 · "Always" for calendar entries is one kind\n');
await type('block 4-5pm for reading');
await press('Enter');
await p.evaluate(() => document.getElementById('bbAlways').click());
await wait(200);
let s = await save();
ok('stores event only', s.settings.sebPermissions.event === true && Object.entries(s.settings.sebPermissions).filter(([, v]) => v).length === 1, JSON.stringify(s.settings.sebPermissions));
await type('block 6-7pm for a walk');
await press('Enter');
ok('the next entry needs no card', !!(await ev('A walk')) && !(await p.evaluate(() => !!document.getElementById('bbDo'))));
await type('move the walk to 8pm');
await press('Enter');
ok('a MOVE still asks (entries do not imply moves)', await p.evaluate(() => !!document.getElementById('bbDo')));
await press('Escape'); await press('Escape');
await p.evaluate(() => window.closeUI());

console.log('\n7 · the strip opens today\n');
await p.evaluate(() => window.refreshNowStrip(true));
await p.click('#nowStrip');
await wait(250);
ok('clicking the strip opens today in the calendar', await p.evaluate(() => getComputedStyle(document.getElementById('calendarOv')).display !== 'none'
  && /Saturday, December 19, 2026 · today/.test(document.getElementById('calendarPanel').innerText)));

console.log('\n8 · 🔔 and Remove, by mouse, and Remove has an Undo (P1)\n');
/* The census (2026-12-21) found nothing had ever clicked these two. They now
   go through Today.setRemind / Today.removeEvent, and Remove is undoable. */
/* the button in an entry's card whose words match: a real element, clicked by mouse */
const btnIn = async (id, re) => (await p.evaluateHandle((id, src) =>
  [...document.querySelectorAll(`[data-cal="${id}"] button`)].find(x => new RegExp(src).test(x.textContent.trim())) || null, id, re.source)).asElement();
let h = await btnIn(13, /Ring me at the start/);
ok('"Call with Sam" offers the bell', !!h);
await h.click(); await wait(200);
ok('🔔 by mouse rings the bell on it', (await ev('Call with Sam')).remind === true);
h = await btnIn(13, /Turn the bell off/);
await h.click(); await wait(200);
ok('and the same switch takes it off', (await ev('Call with Sam')).remind === false);
const order = async () => (await save()).calendar.map(x => x.id).join(',');
const was = await order();
const wasEntry = JSON.stringify(await ev('Dentist'));
h = await btnIn(12, /^Remove$/);
await h.click(); await wait(200);
ok('Remove by mouse takes the dentist off the day', !(await ev('Dentist')) && !(await p.evaluate(() => document.getElementById('calendarPanel').innerText.includes('Dentist\n'))));
const undoLine = await p.evaluate(() => { const el = document.getElementById('calRemoved'); return el ? el.innerText : ''; });
ok('and says so, with an Undo, at the top of the day', /Removed “Dentist”/.test(undoLine) && /Undo/.test(undoLine), undoLine);
await shot('6-removed');
await p.click('#calUndoRemove'); await wait(200);
ok('Undo puts it back exactly, in its old place', JSON.stringify(await ev('Dentist')) === wasEntry && (await order()) === was, await order());
ok('and the Undo line is gone', !(await p.evaluate(() => !!document.getElementById('calRemoved'))));
await p.evaluate(() => window.closeUI());

console.log('\n9 · ✎ Edit by mouse, with an Undo; ＋ Add reaches the form\n');
/* STREAMLINE-FINDINGS 2026-12-21: "calendar blocks have no ✎ edit by mouse;
   the add form is below the fold at 800 px". A time input is the browser's
   own widget, so its value is set directly; everything of ours is clicked. */
await p.evaluate(() => window.openCalendar());
await wait(250);
const deepWas = JSON.stringify(await ev('Deep work'));
h = await btnIn(11, /Edit/);
ok('every entry has ✎ Edit', !!h);
await h.click(); await wait(200);
ok('it becomes a form in place, holding what is there now', await p.evaluate(() =>
  document.getElementById('calEdTitle')?.value === 'Deep work' && document.getElementById('calEdStart').value === '09:30'
  && document.getElementById('calEdEnd').value === '11:00' && document.activeElement?.id === 'calEdTitle'));
await shot('7-edit-form');
await p.keyboard.type('Deep work on chapter 2');            // the title is selected: typing replaces it
await p.evaluate(() => { document.getElementById('calEdEnd').value = '12:00'; });
await p.click('#calEdSave'); await wait(200);
let dw = await ev('Deep work on chapter 2');
ok('Save changes the title and the end, and nothing else', !!dw && dw.end === '12:00' && dw.start === '09:30' && dw.id === 11 && dw.date === T, JSON.stringify(dw));
const chg = await p.evaluate(() => document.getElementById('calChanged')?.innerText || '');
ok('and says so, with an Undo, at the top of the day', /Changed “Deep work on chapter 2”/.test(chg) && /Undo/.test(chg), chg);
await shot('8-changed');
await p.click('#calUndoChange'); await wait(200);
ok('Undo puts it back exactly', JSON.stringify(await ev('Deep work')) === deepWas);

h = await btnIn(12, /Edit/); await h.click(); await wait(200);
await p.evaluate(() => { document.getElementById('calEdStart').value = '16:00'; });   // after its 15:30 end
await p.click('#calEdSave'); await wait(200);
const msg = await p.evaluate(() => document.getElementById('calEdMsg')?.innerText || '');
ok('an end before the start is refused in a sentence, the form stays open, nothing written',
  /end is before the start/.test(msg) && (await ev('Dentist')).start === '14:30', msg);
await p.evaluate(() => { document.getElementById('calEdStart').value = ''; document.getElementById('calEdEnd').value = ''; });
await p.click('#calEdSave'); await wait(200);
const den = await ev('Dentist');
const said = await p.evaluate(() => document.getElementById('calChanged')?.innerText || '');
ok('clearing its time takes the bell off AND SAYS SO (never silently)', den.start === '' && den.remind === false && /bell needs a start time/.test(said), said);
await p.click('#calUndoChange'); await wait(200);
ok('and Undo brings the time and the bell back', (await ev('Dentist')).start === '14:30' && (await ev('Dentist')).remind === true);
h = await btnIn(13, /Edit/); await h.click(); await wait(200);
await p.click('#calEdCancel'); await wait(200);
ok('Cancel closes the form and writes nothing', !(await p.evaluate(() => !!document.getElementById('calEdTitle'))) && (await ev('Call with Sam')).title === 'Call with Sam');

await p.click('#calAddJump'); await wait(400);
ok('＋ Add, at the top, puts you in the add form, on screen', await p.evaluate(() => {
  const t = document.getElementById('calEvTitle'), r = t.getBoundingClientRect();
  return document.activeElement === t && r.top >= 0 && r.bottom <= innerHeight; }));
await shot('9-add-jump');
ok('(the panel really is scrolled down now, or the next check proves nothing)', await p.evaluate(() => document.getElementById('calendarOv').scrollTop > 0));
await p.evaluate(() => window.closeUI());
/* ☀ Today's rows open their day through calSelectDay: a fresh open lands
   at the top of the day, not where the panel was last scrolled. */
await p.evaluate((d) => window.calSelectDay(d), T); await wait(250);
ok('opened again from outside (a ☀ Today row), it lands at the TOP of the day', await p.evaluate(() => document.getElementById('calendarOv').scrollTop === 0));
await p.evaluate(() => window.closeUI());
await p.evaluate(() => window.openCalendar()); await wait(150);
await p.click('#calAddJump'); await wait(300);
await p.evaluate(() => window.closeUI());
await p.evaluate(() => window.openCalendar()); await wait(250);
ok('and so does the desk pad (openCalendar)', await p.evaluate(() => document.getElementById('calendarOv').scrollTop === 0));
await p.evaluate(() => window.closeUI());

ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ Sebastian and the calendar: now, next, block, move, undo, free — with no model');
process.exit(failed ? 1 : 0);
