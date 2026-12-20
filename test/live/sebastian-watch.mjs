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

   🎯 CHECK-INS (slice C2), on a second save:
     8. a block that ended while you were away asks "done?" once, in the app;
        Kept it / Undo / Partly land on the entry as a fact, never a grade
     9. with the clock on: a 🎯 block's check-ins are handed over and its bell
        is not (one tap, not two); a fired start check-in waits as a card and
        NOTHING MOVES YOU
    10. "Change the plan", pressed, opens the bar with the block named
    11. a clicked check-in notification opens the bar ON the question; Back to
        it and its Undo (the path where the point was not yet marked asked —
        the Undo once read as "changed since" there)
    12. the day: 🎯 Keep me on it by mouse, the times it will ask, the bell
        switch steps aside, an unanswered ended block offers the three answers
        in place; the hand-add form refuses 🎯 without an end time
    13. "Quiet for today" from the card: nothing handed over, one press undoes

   📍 WHERE AND DRIFT (slice C2b), on a third save:
    14. a 🎯 block shows its room (guessed from the title, labelled a guess);
        ten minutes in another room puts "you are away from …" and Back to it
        in the now strip, and NOTHING ELSE moves; Back to it, pressed, opens
        the room; his calendar and his bar are not drift; "Anywhere" and
        Quiet for today silence it; "keep me on …" said in the bar always
        asks first, and its Undo is one press

   THE PAGE'S CLOCK IS PINNED to Monday 2026-12-21 08:30 local, and
   window.__advance(ms) moves it forward (drift is measured in minutes). */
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

async function page({ bridge, save = SAVE }) {
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(() => {
    const Real = Date; let OFF = new Real(2026, 11, 21, 8, 30, 0).getTime() - Real.now();
    window.__advance = (ms) => { OFF += ms; };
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
  await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } }, save);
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

/* ================= 🎯 check-ins (slice C2) ================= */
{
  const SAVE_C2 = JSON.stringify({ seenWelcome: true, aiConnections: [],
    calendar: [
      { id: 11, date: T, start: '08:00', end: '08:20', title: 'Morning pages', note: '', remind: false, watch: true },   // ended 10 min ago
      { id: 15, date: T, start: '07:00', end: '07:30', title: 'Early run', note: '', remind: false, watch: true,
        rung: { start: 1, end: 1 } },                                                                                 // asked, never answered
      { id: 12, date: T, start: '08:30', end: '09:30', title: 'Writing', note: '', remind: true, watch: true },       // starts now
      { id: 13, date: T, start: '10:00', end: '11:00', title: 'Reading', note: '', remind: false },
      { id: 14, date: T, start: '12:00', end: '', title: 'Lunch with Ana', note: '', remind: true },                  // no end: no 🎯
    ] });
  const { p, errs } = await page({ bridge: true, save: SAVE_C2 });
  const H = helpers(p);
  const entry = async (id) => (await H.save()).calendar.find(e => e.id === id);
  const kinds = async () => p.evaluate(() => (window.__pushed[window.__pushed.length - 1] || []).map(i => i.kind + ':' + i.entryId));
  const moved = () => p.evaluate(() => [document.querySelector('.overlay.open') && document.querySelector('.overlay.open').id, document.getElementById('butlerBar').classList.contains('show')]);
  /* the log as the lines a person reads (JSON.stringify would escape the
     quotes these lines carry, and a search for them would never match) */
  const logText = async () => ((await H.save()).activityLog || []).map(x => x.text).join('\n');
  const JUDGING = /fail|score|streak|points|\d+\s*(of|\/)\s*\d+|%|well done|great job|missed/i;

  /* 8 · a block that ended while you were away */
  let shown = false;
  for (let i = 0; i < 16 && !shown; i++) { await wait(250); shown = await H.pingShown(); }
  let text = await H.pingText();
  ok('🎯 an ended block asks once: "How did it go?" with its name and times', shown && /How did it go/.test(text) && /Morning pages/.test(text) && /08:00–08:20/.test(text), text);
  let e11 = await entry(11);
  ok('…the start it superseded is let go quietly, both marked asked', !!(e11.rung && e11.rung.start && e11.rung.end), JSON.stringify(e11.rung));
  ok('…and it opened nothing', JSON.stringify(await moved()) === JSON.stringify([null, false]), JSON.stringify(await moved()));
  ok('the question carries no score and no judging word', !JUDGING.test(text), text);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/watch-5-done.png' });
  await p.click('#ciKept'); await wait(200);
  e11 = await entry(11);
  ok('Kept it, pressed, lands on the entry as a fact', e11.kept === 'kept' && e11.checkins.length === 1 && e11.checkins[0].point === 'end' && e11.checkins[0].answer === 'kept', JSON.stringify(e11));
  text = await H.pingText();
  ok('…said back plainly, with an Undo', /Noted, as a fact about the day: kept it/.test(text) && await p.$('#ciUndo') !== null, text);
  ok('…and logged in your words', (await logText()).includes('You told Sebastian about "Morning pages": kept it'));
  await p.click('#ciUndo'); await wait(200);
  e11 = await entry(11);
  ok('Undo takes the answer back, exactly (still marked asked: it was)', !e11.kept && !(e11.checkins || []).length && !!(e11.rung && e11.rung.end), JSON.stringify(e11));
  ok('…and the question is asked again', /How did it go/.test(await H.pingText()) && await p.$('#ciPartly') !== null);
  await p.click('#ciPartly'); await wait(200);
  ok('Partly is kept as partly', (await entry(11)).kept === 'partly');
  await p.evaluate(() => window.dismissButlerPing());

  /* 9 · the clock on: check-ins handed over, the bell superseded */
  await p.click('#butlerBtn'); await wait(200);
  await H.clickText(/What Sebastian has done/); await wait(150);
  await p.click('#bbWatchOn'); await wait(250);
  await p.keyboard.press('Escape'); await wait(150);
  let k = await kinds();
  ok('the clock is handed Writing\'s three check-ins, soonest first', JSON.stringify(k.filter(x => x.endsWith(':12'))) === '["start:12","checkin:12","end:12"]', JSON.stringify(k));
  ok('…and NOT its bell: one tap, not two', !k.includes('remind:12'), JSON.stringify(k));
  ok('…nothing for an answered block, an unwatched one, or one already asked', !k.some(x => /:(11|13|15)$/.test(x)), JSON.stringify(k));
  ok('…while an ordinary bell is handed over as before', k.includes('remind:14'), JSON.stringify(k));
  const before9 = await moved();
  await p.evaluate(() => window.__fire({ id: 'start:12:2026-12-21T08:30', entryId: 12, kind: 'start', os: true, front: false }));
  await wait(200);
  text = await H.pingText();
  ok('a start check-in fired outside the window waits as a card', await H.pingShown() && /starts now/.test(text) && /Writing/.test(text) && await p.$('#ciChange') !== null, text);
  ok('…NOTHING MOVED YOU', JSON.stringify(await moved()) === JSON.stringify(before9), JSON.stringify(await moved()));
  ok('…it is marked asked, and the log says it went out as a notification', !!(await entry(12)).rung.start && (await logText()).includes('checked in on "Writing", as a Windows notification'));
  ok('…and the next hand-over leaves it out', !(await kinds()).includes('start:12'), JSON.stringify(await kinds()));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/watch-6-start.png' });

  /* 10 · Change the plan: a press that opens the bar with the block named */
  await p.click('#ciChange'); await wait(250);
  const bar = await p.evaluate(() => ({ show: document.getElementById('butlerBar').classList.contains('show'), val: document.getElementById('butlerInput').value, focus: document.activeElement && document.activeElement.id }));
  ok('"Change the plan" opens the bar, the block named, ready for the new time', bar.show && bar.val === 'move Writing to ' && bar.focus === 'butlerInput', JSON.stringify(bar));
  ok('…the answer is kept (a start check-in has no "kept")', (await entry(12)).checkins.some(c => c.point === 'start' && c.answer === 'change') && !(await entry(12)).kept);
  ok('…and nothing was moved: a new time needs its own press', (await entry(12)).start === '08:30');
  await p.keyboard.press('Escape'); await wait(150);

  /* 11 · a clicked check-in notification opens the bar ON the question */
  await p.evaluate(() => window.__click({ id: 'checkin:12:2026-12-21T09:00', entryId: 12, kind: 'checkin' }));
  await wait(250);
  let out = await H.out();
  ok('clicking a check-in notification opens the bar on the question', await p.evaluate(() => document.getElementById('butlerBar').classList.contains('show')) && /Halfway/.test(out) && await p.$('#bbCiBack') !== null, out.slice(0, 200));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/watch-7-bar.png' });
  await p.click('#bbCiBack'); await wait(200);
  out = await H.out();
  ok('Back to it, pressed: said in the bar, with an Undo', /Back to it, until 09:30/.test(out) && await p.$('#bbCiUndo') !== null, out.slice(0, 200));
  let e12 = await entry(12);
  ok('…kept on the entry, and the halfway point now marked asked', e12.checkins.some(c => c.point === 'mid' && c.answer === 'back') && !!e12.rung.mid, JSON.stringify(e12));
  await p.click('#bbCiUndo'); await wait(200);
  e12 = await entry(12);
  out = await H.out();
  ok('Undo works where the point was NOT yet asked (it once read "changed since" here)', !e12.checkins.some(c => c.point === 'mid') && !/changed that block since/.test(out), out.slice(0, 200));
  ok('…and the bar asks again', /Halfway/.test(out) && await p.$('#bbCiOn') !== null);
  await p.keyboard.press('Escape'); await wait(150);

  /* 12 · the day */
  await p.evaluate(() => window.openCalendar()); await wait(250);
  await p.evaluate(() => window.calSelectDay('2026-12-21')); await wait(200);
  const card = (id) => p.evaluate((id) => { const c = document.querySelector('[data-cal="' + id + '"]'); return c ? c.innerText : ''; }, id);
  let c12 = await card(12);
  ok('the day marks a 🎯 block and says when he will ask', /🎯/.test(c12) && /checks in at 08:30, 09:00 and 09:30/.test(c12) && /Stop checking in/.test(c12), c12);
  ok('…and the bell switch steps aside (its start check-in IS the bell)', !/Turn the bell off|Ring me at the start/.test(c12), c12);
  ok('an answered block says what you said, plainly', /You said: partly/.test(await card(11)), await card(11));
  ok('an entry with no end has no 🎯 switch', await p.$('#calWatch-14') === null && /Turn the bell off/.test(await card(14)));
  let c15 = await card(15);
  ok('an ended, unanswered block offers the three answers in place', /How did it go/.test(c15) && await p.$('#calKept-15-not') !== null, c15);
  if (SHOTS) { await p.evaluate(() => document.querySelector('[data-cal="12"]').scrollIntoView()); await p.screenshot({ path: SHOTS + '/watch-8-day.png' }); }
  await p.click('#calKept-15-not'); await wait(250);
  ok('Not today, pressed from the day: kept, and the day redraws to say so', (await entry(15)).kept === 'not' && /You said: not today/.test(await card(15)), await card(15));
  ok('…with the Undo on the card', await p.$('#ciUndo') !== null);
  await p.click('#ciUndo'); await wait(250);
  ok('…which works from the day too, and the answers come back', !(await entry(15)).kept && await p.$('#calKept-15-not') !== null, JSON.stringify(await entry(15)));
  await p.evaluate(() => window.dismissButlerPing());
  await p.click('#calWatch-13'); await wait(250);
  ok('🎯 Keep me on it, by mouse: Reading is watched', (await entry(13)).watch === true && /Stop checking in/.test(await card(13)));
  ok('…logged as your request', (await logText()).includes('Asked Sebastian to keep you on "Reading"'));
  ok('…and handed to the clock at once', JSON.stringify((await kinds()).filter(x => x.endsWith(':13'))) === '["start:13","checkin:13","end:13"]', JSON.stringify(await kinds()));
  await p.click('#calWatch-13'); await wait(250);
  ok('pressed again, it stops (the field is gone, not false)', !('watch' in (await entry(13))) && !(await kinds()).some(x => x.endsWith(':13')));
  /* the hand-add form */
  await p.type('#calEvTitle', 'Sketching');
  await p.evaluate(() => { document.getElementById('calEvStart').value = '14:00'; });
  await p.click('#calEvWatch');
  await H.clickText(/^Add to /); await wait(200);
  ok('🎯 without an end time is refused, and says why', !(await H.save()).calendar.some(e => e.title === 'Sketching') && /needs a start and an end/.test(await p.evaluate(() => document.getElementById('calEvMsg').textContent)));
  await p.evaluate(() => { document.getElementById('calEvEnd').value = '15:00'; });
  await H.clickText(/^Add to /); await wait(250);
  const sk = (await H.save()).calendar.find(e => e.title === 'Sketching');
  ok('…with one, it goes on the day watched', !!sk && sk.watch === true && sk.end === '15:00', JSON.stringify(sk));
  await p.evaluate(() => window.closeUI()); await wait(150);

  /* 13 · Quiet for today, from the card */
  await p.evaluate(() => { window.calSelectDay('2026-12-21'); }); await wait(150);
  await p.click('#calWatch-13'); await wait(200);
  await p.evaluate(() => window.closeUI()); await wait(150);
  await p.evaluate(() => window.__fire({ id: 'start:13:2026-12-21T10:00', entryId: 13, kind: 'start', os: true, front: false }));
  await wait(200);
  await p.click('#ciQuiet'); await wait(250);
  let st = await H.save();
  ok('"Quiet for today" on the card holds until tomorrow and empties the clock', st.settings.sebWatch.mutedUntil === T && JSON.stringify((await kinds())) === '[]', JSON.stringify(st.settings.sebWatch));
  ok('…the card says so, with one press to undo it', /Quiet for the rest of today/.test(await H.pingText()) && await p.$('#ciQuietUndo') !== null);
  await p.click('#ciQuietUndo'); await wait(250);
  ok('"Ring again today" hands the check-ins back', !(await H.save()).settings.sebWatch.mutedUntil && (await kinds()).length > 0, JSON.stringify(await kinds()));

  ok('zero page errors (check-ins)', errs.length === 0, errs.slice(0, 3).join(' | '));
  await p.close();
}

/* ================= 📍 where, and drift (slice C2b) ================= */
{
  const SAVE_C2B = JSON.stringify({ seenWelcome: true, aiConnections: [],
    calendar: [
      /* three hours: the suite advances the clock ~70 min in all, and drift needs a block still running */
      { id: 31, date: T, start: '08:30', end: '11:30', title: 'Writing', note: '', remind: false, watch: true, rung: { start: 1, mid: 1 } },
      { id: 32, date: T, start: '12:00', end: '13:00', title: 'Read Walden', note: '', remind: false },
    ] });
  const { p, errs } = await page({ bridge: false, save: SAVE_C2B });
  const H = helpers(p);
  const entry = async (id) => (await H.save()).calendar.find(e => e.id === id);
  const strip = () => p.evaluate(() => { const el = document.getElementById('nowStrip'); return { text: el.innerText, drift: el.classList.contains('drift'), back: !!document.getElementById('nowBack') }; });
  const tick = async (min) => { if (min) await p.evaluate((ms) => window.__advance(ms), min * 60000); await p.evaluate(() => window.refreshNowStrip(true)); await wait(80); };
  const openOv = () => p.evaluate(() => [...document.querySelectorAll('.overlay.open')].map(o => o.id).join(','));
  const logText = async () => ((await H.save()).activityLog || []).map(x => x.text).join('\n');

  /* the day shows the room */
  await p.evaluate(() => window.calSelectDay('2026-12-21')); await wait(250);
  const sel = await p.evaluate(() => { const s = document.getElementById('calWhere-31'); return s ? s.options[s.selectedIndex].text : null; });
  ok('📍 a 🎯 block shows its room, labelled a guess', /Writing Desk \(my guess, from the title\)/.test(sel || ''), sel);
  ok('…and says what that does, in minutes', /somewhere else in the Pavilion for 10 minutes/.test(await p.evaluate(() => document.querySelector('[data-cal="31"]').innerText)));
  ok('…while a block he is not keeping you on has no room picker', await p.$('#calWhere-32') === null);
  if (SHOTS) { await p.evaluate(() => document.querySelector('[data-cal="31"]').scrollIntoView()); await p.screenshot({ path: SHOTS + '/watch-9-where.png' }); }
  await p.evaluate(() => window.closeUI()); await wait(150);

  /* drift */
  await p.evaluate(() => window.openMyLibrary()); await wait(250);
  await tick(0);
  ok('in another room, at first: nothing (it takes ten minutes)', !(await strip()).drift, JSON.stringify(await strip()));
  await tick(9);
  ok('…nine minutes: still nothing', !(await strip()).drift);
  await tick(2);
  let st = await strip();
  ok('…eleven minutes: the strip says you are away from the Writing Desk, with Back to it', st.drift && /away from the Writing Desk/.test(st.text) && st.back, JSON.stringify(st));
  ok('…and NOTHING ELSE moved: Your Shelf is still open, no card, no bar', await openOv() === 'myLibOv' && !(await H.pingShown()) && !(await p.evaluate(() => document.getElementById('butlerBar').classList.contains('show'))), await openOv());
  ok('…and nothing was written: drift is never saved', !JSON.stringify(await H.save()).includes('away') && !/away from/.test(await logText()));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/watch-10-drift.png' });
  await p.click('#nowBack'); await wait(300);
  ok('Back to it, pressed: the Writing Desk opens', await openOv() === 'planOv', await openOv());
  ok('…logged as your press', /Back to "Writing", at The Writing Desk, at your press/.test(await logText()));
  await tick(0);
  ok('…and the strip is plain again', !(await strip()).drift);
  await tick(11);
  ok('at the desk for eleven minutes: never drift', !(await strip()).drift);

  /* not drift: his calendar, his bar */
  await p.evaluate(() => window.openCalendar()); await wait(200);
  await tick(11);
  ok('eleven minutes in his calendar is not drift (deciding the day is not leaving it)', !(await strip()).drift);
  await p.evaluate(() => window.closeUI()); await wait(120);
  await p.click('#butlerBtn'); await wait(150);
  await tick(11);
  ok('…nor is his bar', !(await strip()).drift);
  await p.keyboard.press('Escape'); await wait(150);

  /* Anywhere silences it; back to the guess restores it */
  await p.evaluate(() => window.calSelectDay('2026-12-21')); await wait(200);
  await p.select('#calWhere-31', ''); await wait(250);
  ok('📍 "Anywhere", chosen: kept as where = ""', (await entry(31)).where === '' && /will not mention where you are/.test(await p.evaluate(() => document.querySelector('[data-cal="31"]').innerText)));
  await p.evaluate(() => window.closeUI()); await p.evaluate(() => window.openMyLibrary()); await wait(200);
  await tick(0); await tick(11);
  ok('…and then no drift, however long', !(await strip()).drift);
  await p.evaluate(() => window.calSelectDay('2026-12-21')); await wait(200);
  await p.select('#calWhere-31', '__guess'); await wait(250);
  ok('📍 back to my guess: the field is gone', !('where' in (await entry(31))));
  await p.evaluate(() => window.closeUI()); await p.evaluate(() => window.openMyLibrary()); await wait(200);
  await tick(0); await tick(11);
  ok('…and drift comes back', (await strip()).drift);

  /* Quiet for today silences it */
  await p.click('#butlerBtn'); await wait(150);
  await H.clickText(/What Sebastian has done/); await wait(150);
  await p.evaluate(() => window.butlerQuiet(true)); await wait(150);
  await p.keyboard.press('Escape'); await wait(120);
  await tick(0);
  ok('"Quiet for today" quiets the strip\'s drift too', !(await strip()).drift);
  await p.evaluate(() => window.butlerQuiet(false)); await wait(120);

  /* said in the bar: always asks first */
  await p.click('#butlerBtn'); await wait(150);
  await p.type('#butlerInput', 'keep me on read walden'); await wait(150);
  await p.keyboard.press('Enter'); await wait(200);
  ok('"keep me on read walden" shows a card, and the card offers no "always"', await p.$('#bbDo') !== null && await p.$('#bbAlways') === null && /Keep you on “Read Walden”/.test(await H.out()), (await H.out()).slice(0, 160));
  await p.click('#bbDo'); await wait(200);
  ok('Do it, pressed: Read Walden is kept-on', (await entry(32)).watch === true);
  ok('…and one Undo takes it back', await H.clickText(/^Undo$/) && (await wait(200), !('watch' in (await entry(32)))));
  await p.evaluate(() => { document.getElementById('butlerInput').value = ''; });
  await p.type('#butlerInput', 'block 2-3pm for sketching and keep me on it'); await wait(150);
  await p.keyboard.press('Enter'); await wait(200);
  ok('"block 2-3pm for sketching and keep me on it": the card says 🎯', /🎯 he checks in/.test(await H.out()) && await p.$('#bbAlways') !== null, (await H.out()).slice(0, 160));
  await p.click('#bbDo'); await wait(200);
  const sk = (await H.save()).calendar.find(e => e.title === 'Sketching');
  ok('…Do it: one entry, 🎯 on it', !!sk && sk.watch === true && sk.start === '14:00' && sk.end === '15:00', JSON.stringify(sk));
  await p.keyboard.press('Escape');

  ok('zero page errors (where and drift)', errs.length === 0, errs.slice(0, 3).join(' | '));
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
console.log('\n✓ Sebastian keeps watch: off until you say, your own bells only, a card that never moves you, one decider, quiet in one press; 🎯 check-ins answered by press, kept as facts, undone exactly');
