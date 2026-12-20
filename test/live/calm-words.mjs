/* ================================================================
   test/live/calm-words.mjs — the badge popup, and Sebastian's line.
   Stage 1, item 4 (2026-12-21): "Address the badge popup and Sebastian's
   judgemental-sounding line."

   1 · A badge earned with a panel open does not cover the panel's title or
       its close button. (It sat top-centre, over every heading: seen by the
       morning walk and by the usability scout, in six pictures.)
   2 · A badge earned while the cursor is in a box waits until you leave it,
       and then says itself.
   3 · The calendar's line is a plain fact, never a verdict; when it asks for
       an answer, the press to give it is right there.

   Needs `npm run preview` (:4173). SHOTS=<dir> for the pictures.
   ================================================================ */
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || 'test/live';
let failed = 0;
const ok = (name, cond, detail) => { console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : '')); if (!cond) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

const d = new Date();
const TODAY = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
/* Three entries today, a 🎯 block in the small hours with no answer (ended
   unless this runs before 00:10), and nothing else: the old line said
   "Something may have to give" about exactly this. */
const SAVE = { seenWelcome: true, aiConnections: [], pos: { scene: 'study', x: 5, y: 4 },
  calendar: [
    { id: 501, date: TODAY, start: '00:00', end: '00:10', title: 'Morning pages', note: '', remind: false, watch: true },
    { id: 502, date: TODAY, start: '23:00', end: '23:30', title: 'Wind down', note: '', remind: false },
    { id: 503, date: TODAY, start: '', end: '', title: 'Post the parcel', note: '', remind: false } ] };

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(SAVE));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
await wait(1200);
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2') || '{}'));
const toastShown = () => p.evaluate(() => document.getElementById('badgeToast').classList.contains('show'));
const toastText = () => p.evaluate(() => document.getElementById('badgeToast').innerText);
const rect = (sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, sel);
const meets = (a, c) => a && c && a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b;

console.log('\n1 · a badge earned with a panel open covers neither its title nor its close\n');
await p.click('#menuBtn');                       // ☰ by mouse: "Knowing the Way Out"
let shown = false;
for (let i = 0; i < 10 && !shown; i++) { await wait(80); shown = await toastShown(); }
ok('the badge is said', shown && /Knowing the Way Out/.test(await toastText()), await toastText());
await wait(400);                                  // the slide-in finishes
const toast = await rect('#badgeToast');
ok('★ it does not cover the panel\'s title', !meets(toast, await rect('#menuPanel h2')), JSON.stringify(toast));
ok('★ …nor its close button', !meets(toast, await rect('#menuPanel .xbtn')));
ok('it sits in the bottom-left corner', toast && toast.l < 40 && toast.b > 860 - 40);
ok('it does not take the mouse', await p.evaluate(() => getComputedStyle(document.getElementById('badgeToast')).pointerEvents === 'none'));
await p.screenshot({ path: SHOTS + '/_calm-1-toast.png' });
await wait(2600);
ok('and it is gone in under three seconds', !(await toastShown()));

console.log('\n2 · earned while you are typing: it waits until you leave the box\n');
await p.evaluate(() => { window.closeUI(); window.openWaypoints(); });
await wait(300);
await p.type('#wpTitle', 'OpenStax');
await p.click('#wpUrl');
await p.type('#wpUrl', 'https://openstax.org');
await p.evaluate(() => window.addWaypoint());     // as if submitted with the cursor still in the box
await p.evaluate(() => document.getElementById('wpUrl')?.focus());
await wait(500);
ok('the waypoint was kept, and the badge earned', ((await save()).badges || {})['first-waypoint'] !== undefined);
ok('★ but it is NOT said while the cursor is in a box', !(await toastShown()));
await p.evaluate(() => { document.activeElement && document.activeElement.blur(); });
shown = false;
for (let i = 0; i < 10 && !shown; i++) { await wait(80); shown = await toastShown(); }
ok('★ leaving the box says it', shown && /A Trail Marked/.test(await toastText()), await toastText());
await wait(2800);

console.log('\n3 · the calendar\'s line: a plain fact, and the press to answer\n');
await p.evaluate(() => { window.closeUI(); window.openCalendar(); });
await wait(400);
const line = await p.evaluate(() => (document.querySelector('#calendarPanel .card .s') || {}).innerText || '');
ok('★ it asks about the 🎯 block that has no answer yet', /“Morning pages” ended at 00:10 and has no answer yet/.test(line), line);
ok('★ no verdict on your day', !/have to give|slipped|well done|good order|no judgement|blank page|\bshould\b|overdue/i.test(line));
ok('the press to answer is beside it', await p.evaluate(() => !!document.getElementById('calLineAnswer')));
await p.screenshot({ path: SHOTS + '/_calm-2-line.png' });
await p.click('#calLineAnswer');
await wait(400);
ok('★ pressing it brings you to the three answers', await p.evaluate(() => {
  const e = document.getElementById('calKept-501-kept'); if (!e) return false;
  const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight;
}));
await p.click('#calKept-501-kept');
await wait(400);
ok('your answer is kept on the block', (await save()).calendar.find(e => e.id === 501)?.kept === 'kept');
const after = await p.evaluate(() => (document.querySelector('#calendarPanel .card .s') || {}).innerText || '');
ok('and the line moves on to a plain fact about the day', !/no answer yet/.test(after) && /on the calendar today/.test(after), after);

ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ calm words: the badge covers no title and waits while you type; the calendar says facts, and its question has a press');
process.exit(failed ? 1 : 0);
