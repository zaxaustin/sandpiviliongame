/* SEBASTIAN KEEPS WATCH — slice C1, the renderer half, in the real build.
   Needs `npm run preview` (dist/ on :4173). NO AI connection in the save.

   The desktop bridge is a STUB here (a browser has none): it records every
   schedule handed to it and lets the suite play the main process's part
   (a bell fired, a notification clicked). The main process itself, with a
   real minimized window, is test/live/watch.cjs.

     1. off by default: the in-app bell rings exactly as before, and the clock
        is handed nothing
     2. "Let them reach me outside the Pavilion", by mouse → your own bells
        are handed over, and only the ones not yet rung
     3. a bell fired outside the window: the card waits, the entry is marked,
        the log says so, and NOTHING MOVES YOU
     4. one decider: with the clock on, the in-app sweep does not ring a bell
        the clock will ring
     5. clicking the notification opens Sebastian's bar
     6. "Quiet for today" hands over nothing until tomorrow; one press undoes it
     7. the web build says plainly that this is the desktop app's

   THE PAGE'S CLOCK IS PINNED to Monday 2026-12-21 08:30 local. */
import puppeteer from 'file:///C:/Users/resto/Desktop/projects/sand%20pavilion%20game/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const T = '2026-12-21', TOMORROW = '2026-12-22';
const SAVE = JSON.stringify({ seenWelcome: true, aiConnections: [],
  calendar: [
    { id: 1, date: T, start: '09:00', end: '09:30', title: 'Stand-up', note: '', remind: true },
    { id: 2, date: T, start: '08:00', end: '', title: 'Water the plants', note: '', remind: true },   // 30 min past: still news
    { id: 3, date: T, start: '07:00', end: '', title: 'Long past', note: '', remind: true },          // 90 min past: let go
    { id: 7, date: TOMORROW, start: '08:00', end: '', title: 'Tomorrow walk', note: '', remind: true },
  ] });

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });

async function page({ bridge }) {
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(() => {
    const Real = Date, OFF = new Real(2026, 11, 21, 8, 30, 0).getTime() - Real.now();
    class Pinned extends Real {
      constructor(...a) { if (a.length) super(...a); else super(Real.now() + OFF); }
      static now() { return Real.now() + OFF; }
    }
    window.Date = Pinned;
  });
  if (bridge) await p.evaluateOnNewDocument(() => {
    window.__pushed = [];
    window.desktopBridge = {
      watchSchedule: (items) => { window.__pushed.push(items); return Promise.resolve({ ok: true, count: items.length, supported: true, next: null, lastFire: null }); },
      watchState: () => Promise.resolve({ ok: true }),
      onWatchFired: (cb) => { window.__fire = cb; return () => {}; },
      onWatchClicked: (cb) => { window.__click = cb; return () => {}; },
      fetchJSON: () => Promise.reject(new Error('no network in this suite')),
    };
  });
  await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } }, SAVE);
  await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
  await p.click('#startBtn');
  await wait(900);
  return { p, errs };
}
const helpers = (p) => ({
  save: () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2'))),
  pushed: () => p.evaluate(() => window.__pushed.map(list => list.map(i => i.entryId))),
  out: () => p.evaluate(() => document.getElementById('butlerOut').innerText),
  pingShown: () => p.evaluate(() => document.getElementById('butlerPing').classList.contains('show')),
  pingText: () => p.evaluate(() => document.getElementById('butlerPingText').innerText),
  clickText: async (re) => {
    const h = await p.evaluateHandle((src) => [...document.querySelectorAll('#butlerOut button, button')].find(x => new RegExp(src, 'i').test(x.textContent) && x.offsetParent), re.source);
    const el = h.asElement(); if (!el) return false; await el.click(); return true;
  },
});

/* ================= the desktop app (stub bridge) ================= */
{
  const { p, errs } = await page({ bridge: true });
  const H = helpers(p);
  await wait(1200);   // the first hand-over waits 1.5 s for the page to settle

  /* 1 · off by default */
  let pushed = await H.pushed();
  ok('off by default: the clock is handed nothing', pushed.length >= 1 && pushed.every(l => l.length === 0), JSON.stringify(pushed));
  let pinged = false;
  for (let i = 0; i < 12 && !pinged; i++) { await wait(250); pinged = await H.pingShown(); }
  ok('…and the in-app bell rings exactly as before (the 08:00 bell, half an hour late)', pinged && /Water the plants/.test(await H.pingText()), await H.pingText());
  let s = await H.save();
  /* (the 07:00 bell is not reached yet: the sweep rings one bell per pass and
     waits while its card shows. It is checked in step 4, with the clock ON.) */
  await p.evaluate(() => window.dismissButlerPing());

  /* 2 · turned on, by mouse */
  await p.click('#butlerBtn'); await wait(200);
  ok('"What Sebastian has done" is one press from the bar', await H.clickText(/What Sebastian has done/));
  await wait(150);
  let out = await H.out();
  ok('it says how he reaches you, and that it is off', /How he reaches you/i.test(out) && /only while the Pavilion is in front of you/.test(out), out.slice(0, 300));
  ok('…and that he never looks at other apps, sites or your screen', /never looks at other apps, sites or your screen/.test(out));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/watch-1-off.png' });
  await p.click('#bbWatchOn'); await wait(250);
  s = await H.save();
  ok('one press turns it on, and it is saved', s.settings.sebWatch && s.settings.sebWatch.notify === true, JSON.stringify(s.settings.sebWatch));
  pushed = await H.pushed();
  ok('the clock is handed your bells not yet rung, soonest first: Stand-up, then tomorrow', JSON.stringify(pushed[pushed.length - 1]) === '[1,7]', JSON.stringify(pushed[pushed.length - 1]));
  out = await H.out();
  ok('the line now says they reach you outside, with Quiet for today beside it', /reach you as Windows notifications/.test(out) && /Quiet for today/.test(out));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/watch-2-on.png' });
  await p.keyboard.press('Escape'); await wait(150);

  /* 3 · a bell fired outside the window: a card, the bookkeeping, no move */
  const uiBefore = await p.evaluate(() => [document.querySelector('.open') && document.querySelector('.open').id, document.getElementById('butlerBar').classList.contains('show')]);
  await p.evaluate(() => window.__fire({ id: 'remind:1:2026-12-21T09:00', entryId: 1, kind: 'remind', os: true, front: false }));
  await wait(200);
  s = await H.save();
  ok('the entry is marked rung (nothing rings twice)', !!s.calendar.find(e => e.id === 1).reminded);
  ok('the card waits for you when you come back', await H.pingShown() && /Stand-up/.test(await H.pingText()));
  ok('the log says it went out as a Windows notification', JSON.stringify(s.activityLog || []).includes('Stand-up') && JSON.stringify(s.activityLog || []).includes('Windows notification'));
  const uiAfter = await p.evaluate(() => [document.querySelector('.open') && document.querySelector('.open').id, document.getElementById('butlerBar').classList.contains('show')]);
  ok('NOTHING MOVED YOU: no panel opened, the bar did not open', JSON.stringify(uiBefore) === JSON.stringify(uiAfter), JSON.stringify(uiAfter));
  const logLen = (s.activityLog || []).length;
  await p.evaluate(() => window.__fire({ id: 'remind:1:2026-12-21T09:00', entryId: 1, kind: 'remind', os: true, front: false }));
  await wait(150);
  ok('the same bell reported twice is logged once', ((await H.save()).activityLog || []).length === logLen);
  pushed = await H.pushed();
  ok('the next hand-over leaves the rung bell out', JSON.stringify(pushed[pushed.length - 1]) === '[7]', JSON.stringify(pushed[pushed.length - 1]));
  await p.evaluate(() => window.dismissButlerPing());

  /* 4 · one decider: with the clock on, the in-app sweep leaves a due bell to it */
  await p.evaluate(() => window.openCalendar()); await wait(250);
  const label = await p.evaluate(() => document.getElementById('calEvRemind').parentElement.innerText);
  ok('the bell\'s checkbox says what it will really do now (no "never a popup" once you let it out)',
    /Windows notification when it is minimized/.test(label) && !/never a popup/.test(label), label.trim());
  const hm = await p.evaluate(() => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); });
  await p.type('#calEvTitle', 'Stretch');
  await p.evaluate((t) => { const el = document.getElementById('calEvStart'); el.value = t; }, hm);
  await p.click('#calEvRemind');
  await H.clickText(/^Add to /); await wait(300);
  s = await H.save();
  const stretch = s.calendar.find(e => e.title === 'Stretch');
  ok('a bell added by hand for right now', !!stretch && stretch.remind && stretch.start === hm, JSON.stringify(stretch));
  await p.evaluate(() => window.closeUI()); await wait(100);
  await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await wait(200);
  pushed = await H.pushed();
  ok('…is handed to the clock at once (it rings it, in or out of the window)', (pushed[pushed.length - 1] || []).includes(stretch && stretch.id), JSON.stringify(pushed[pushed.length - 1]));
  await wait(22000);   // past the sweep's 20 s throttle
  s = await H.save();
  ok('ONE DECIDER: the in-app sweep did not ring it as well', !(await H.pingShown()) && !s.calendar.find(e => e.title === 'Stretch').reminded);
  ok('…while still letting a long-past bell go quietly (07:00: marked, never rung, never handed over)',
    !!s.calendar.find(e => e.id === 3).reminded && !(await H.pushed()).some(l => l.includes(3)));

  /* 5 · clicking the notification is a press: the bar opens */
  await p.evaluate(() => window.__click({ id: 'remind:7:2026-12-22T08:00', entryId: 7, kind: 'remind' }));
  await wait(200);
  ok('clicking the notification opens Sebastian\'s bar', await p.evaluate(() => document.getElementById('butlerBar').classList.contains('show')));

  /* 6 · quiet for today */
  await H.clickText(/What Sebastian has done/); await wait(150);
  await p.click('#bbQuietOn'); await wait(250);
  s = await H.save();
  pushed = await H.pushed();
  ok('"Quiet for today" holds until the end of today', s.settings.sebWatch.mutedUntil === T, JSON.stringify(s.settings.sebWatch));
  ok('…and the clock is handed nothing', JSON.stringify(pushed[pushed.length - 1]) === '[]');
  ok('the line says so, with one press to undo it', /Quiet for the rest of today/.test(await H.out()) && await p.$('#bbQuietOff') !== null);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/watch-3-quiet.png' });
  await p.click('#bbQuietOff'); await wait(250);
  pushed = await H.pushed();
  ok('"Ring again today" hands the bells back', (pushed[pushed.length - 1] || []).length > 0, JSON.stringify(pushed[pushed.length - 1]));
  await p.click('#bbWatchOff'); await wait(250);
  s = await H.save(); pushed = await H.pushed();
  ok('"Only inside the Pavilion" turns it off and empties the clock', s.settings.sebWatch.notify === false && JSON.stringify(pushed[pushed.length - 1]) === '[]');
  ok('zero page errors (desktop)', errs.length === 0, errs.slice(0, 3).join(' | '));
  await p.close();
}

/* ================= the web build: absent, never degraded ================= */
{
  const { p, errs } = await page({ bridge: false });
  const H = helpers(p);
  await p.click('#butlerBtn'); await wait(200);
  await H.clickText(/What Sebastian has done/); await wait(150);
  const out = await H.out();
  ok('the web build says reaching you outside is the desktop app\'s', /desktop app's/.test(out) && await p.$('#bbWatchOn') === null, out.slice(0, 240));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/watch-4-web.png' });
  ok('zero page errors (web)', errs.length === 0, errs.slice(0, 3).join(' | '));
  await p.close();
}

await b.close();
if (failed) { console.log(`\n✗ ${failed} failed`); process.exit(1); }
console.log('\n✓ Sebastian keeps watch: off until you say, your own bells only, a card that never moves you, one decider, quiet in one press');
