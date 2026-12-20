/* AN UNREADABLE SAVE IS KEPT, NEVER OVERWRITTEN — in the real build.
   Needs `npm run build:beta && npm run preview` (dist/ on :4173).

   Found by the code-health audit (2026-12-20): Store.load() swallowed a
   JSON.parse failure, the game started fresh, and its first persist() wrote
   the empty Pavilion over the only copy of everything, with no word.

     1. a truncated save: the boot says so out loud ("NOTHING WAS DELETED"),
        the unreadable text is kept byte for byte under its own key, and the
        game carries on fresh
     2. the copy cannot be made (storage refuses it): the boot says so, and
        the original is NEVER written over, however much you do
     3. a good save: no alert, loads as before

   Each case is its own browser profile, so nothing leaks between them. */
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const KEY = 'sandPavilionSave.v2';
let failed = 0;
const ok = (name, cond, detail) => { console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : '')); if (!cond) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
/* a real save, cut off mid-note: the shape a crash or a full disk leaves */
const GOOD = JSON.stringify({ seenWelcome: true, aiConnections: [], notes: [{ id: 1, title: 'Mine', body: 'my own words', created: 1 }],
  calendar: [{ id: 5, date: '2026-12-21', start: '09:00', end: '10:00', title: 'Writing', note: '', remind: false }] });
const TRUNCATED = GOOD.slice(0, GOOD.length - 37);

async function boot({ seed, refuseCopies }) {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1200, height: 800 } });
  const p = await b.newPage();
  const errs = [], alerts = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', async d => { alerts.push(d.message()); await d.accept(); });
  await p.evaluateOnNewDocument((s, k) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', '1'); } }, seed, KEY);
  if (refuseCopies) await p.evaluateOnNewDocument(() => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (/unreadable/.test(k)) throw new Error('QuotaExceededError (simulated)'); return real.call(this, k, v); };
  });
  await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
  await wait(600);
  return { b, p, errs, alerts };
}
const store = (p) => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
const play = async (p) => {   // enter, and do things that persist
  await p.click('#startBtn'); await wait(900);
  await p.evaluate(() => { window.openCalendar && window.openCalendar(); }); await wait(200);
  await p.evaluate(() => { window.closeUI && window.closeUI(); }); await wait(200);
};

console.log('\n1 · a truncated save\n');
{
  const { b, p, errs, alerts } = await boot({ seed: TRUNCATED });
  ok('the boot says so, out loud, and that nothing was deleted', alerts.some(a => /could not be read/.test(a) && /NOTHING WAS DELETED/.test(a)), alerts.join(' | ').slice(0, 200));
  await play(p);
  const ls = await store(p);
  const kept = Object.keys(ls).filter(k => k.startsWith(KEY + '.unreadable-'));
  ok('the unreadable text is kept under its own key', kept.length === 1, Object.keys(ls).join(', '));
  ok('…byte for byte', kept.length === 1 && ls[kept[0]] === TRUNCATED);
  ok('…and the alert names that key', kept.length === 1 && alerts.some(a => a.includes(kept[0])));
  let fresh = null; try { fresh = JSON.parse(ls[KEY]); } catch (e) {}
  ok('the game carries on, saving a fresh Pavilion beside it', !!fresh && Array.isArray(fresh.notes) && fresh.notes.length === 0);
  ok('zero page errors', errs.length === 0, errs.join(' | '));
  await b.close();
}

console.log('\n2 · the copy cannot be made\n');
{
  const { b, p, errs, alerts } = await boot({ seed: TRUNCATED, refuseCopies: true });
  ok('the boot says the save will NOT be written over', alerts.some(a => /will NOT save over it/.test(a)), alerts.join(' | ').slice(0, 200));
  await play(p);
  await p.evaluate(() => { window.openCalendar && window.openCalendar(); window.closeUI && window.closeUI(); });
  await wait(300);
  const ls = await store(p);
  ok('THE ORIGINAL IS UNTOUCHED after playing', ls[KEY] === TRUNCATED, (ls[KEY] || '').slice(0, 60));
  ok('…and a failed save is said too, not silent', alerts.some(a => /Not saving/.test(a)), alerts.length + ' alerts');
  ok('zero page errors', errs.length === 0, errs.join(' | '));
  await b.close();
}

console.log('\n3 · a good save\n');
{
  const { b, p, errs, alerts } = await boot({ seed: GOOD });
  await play(p);
  const ls = await store(p);
  ok('no alert', alerts.length === 0, alerts.join(' | '));
  ok('no unreadable copy is made', !Object.keys(ls).some(k => /unreadable/.test(k)));
  ok('your note is still there', JSON.parse(ls[KEY]).notes.some(n => n.body === 'my own words'));
  ok('zero page errors', errs.length === 0, errs.join(' | '));
  await b.close();
}

if (failed) { console.log(`\n✗ ${failed} failed`); process.exit(1); }
console.log('\n✓ an unreadable save is kept and said, never written over; a good one loads as before');
