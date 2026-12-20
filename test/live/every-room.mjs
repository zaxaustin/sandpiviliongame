/* ================================================================
   [ONE KEYSTROKE TO ANYWHERE] — 2026-08-10.

   The standing decision this suite is the proof of:

     "nothing may be a dead end ... ONE KEYSTROKE TO ANYWHERE beats a
      beautiful room you must walk to (built and unreachable is the same
      as unbuilt — learned with the Lab)."

   npm test holds the TABLE: every station in the world has a menu entry,
   every entry points at a station that is really there, and every door is
   really on window. What it cannot do is PRESS the button and see whether
   a room actually opens — and a button that does nothing is the house
   failure mode, because nobody reports it, they just stop using it.

   So this walks nowhere at all. It opens the pause menu once, and from
   there presses every room in the Pavilion in turn, checking each time
   that a real panel came up. That is the feature, stated as a test.
   (Since 2026-12-21 the rooms are on the menu's second page, 🚪 All rooms,
   and every press here goes through that button.)

     npm run build:beta && npm run preview
     node test/live/every-room.mjs

   NO AI, NO DATABASE, NO SAVE TO SEED. Every room here must open on a
   first-morning save with nothing in it — a room that needs content
   before it will open is a dead end with extra steps.
   ================================================================ */
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'fs';
import { PLACES, PLACE_KEYS, placesByScene } from '../../src/game/data/places.js';
import { scenes } from '../../src/game/scenes.js';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const R = [];
const check = (name, ok, detail) => R.push([name, !!ok, detail || '']);
const wait = ms => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
  defaultViewport: { width: 1200, height: 1000 } });
const p = await browser.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
/* A brand-new visitor, past the welcome and nothing else. */
await p.evaluateOnNewDocument(() =>
  localStorage.setItem('sandPavilionSave.v2', JSON.stringify({ saveVersion: 1, seenWelcome: true })));
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });
await wait(800);
await p.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => /Enter the Grounds/i.test(x.innerText));
  if (b) b.click();
});
await wait(900);

// ---- 1 · the menu names the rooms at all --------------------------------
/* TWO PAGES SINCE 2026-12-21. The rooms moved off the menu's first page onto
   "🚪 All rooms", one press below it, so every check here goes THROUGH that
   button — pressed, not called — exactly as a person would. A room that is
   on the second page with no working button to the page is unreachable. */
const ALL_ROOMS = () => {
  const b = [...document.querySelectorAll('#menuPanel button')]
    .find(x => (x.getAttribute('onclick') || '') === 'openAllRooms()');
  if (!b) return false;
  b.click(); return true;
};
await p.evaluate(() => window.openMenu());
await wait(400);
const firstPage = await p.evaluate(() => ({
  text: document.getElementById('menuPanel').innerText,
  sections: [...document.querySelectorAll('#menuPanel .menuSection')].map(e => e.textContent.trim().toLowerCase()),
  buttons: document.querySelectorAll('#menuPanel button').length,
}));
check('the pause menu opens', /Menu/.test(firstPage.text), firstPage.text.slice(0, 60));
const roomHeadsOnFirst = placesByScene(scenes).filter(g => firstPage.sections.includes(g.name.toLowerCase())).map(g => g.name);
check('the first page no longer carries the room sections (they are one press below)',
  roomHeadsOnFirst.length === 0, 'still on the first page: ' + roomHeadsOnFirst.join(', '));
console.log(`  (the menu's first page: ${firstPage.buttons} buttons, counting Resume and ✕)`);
await p.screenshot({ path: 'test/live/_every-room-menu.png' });

const pressed = await p.evaluate(ALL_ROOMS);
check('the first page has a 🚪 All rooms button, and it presses', pressed);
await wait(400);
const menuText = await p.evaluate(() => document.getElementById('menuPanel').innerText);
check('...and it opens the All rooms page in the same panel',
  /All rooms/.test(menuText) && await p.evaluate(() => document.getElementById('menuOv').classList.contains('open')),
  menuText.slice(0, 80));

/* THE ROOM HEADINGS ARE THE SCENES' OWN NAMES. If these came from a second
   spelling in places.js, a room renamed in scenes.js would silently keep its
   old name here — which is the drift the whole table exists to prevent.

   CASE-FOLDED, and that is not laziness: .menuSection is text-transform:
   uppercase, and Chrome's innerText returns RENDERED text, so "The Library"
   comes back as "THE LIBRARY". The first run of this suite reported eight
   missing headings that were all on screen. A check that reads the rendered
   text has to account for what rendering does to it. */
const flatMenu = menuText.toLowerCase();
for (const g of placesByScene(scenes)) {
  check(`the menu has a "${g.name}" section`, flatMenu.includes(g.name.toLowerCase()),
    'a whole room’s worth of doors filed under a heading that never rendered');
}

/* Every place, by the name a person actually reads. */
const missingLabels = PLACE_KEYS.filter(k => !flatMenu.includes(PLACES[k].label.toLowerCase()));
check('every room in the table is named in the menu', missingLabels.length === 0,
  'not listed: ' + missingLabels.map(k => PLACES[k].label).join(', '));

await p.screenshot({ path: 'test/live/_every-room-all-rooms.png' });

/* "IT IS IN THE DOM" AND "A PERSON CAN GET TO IT" ARE DIFFERENT THINGS.
   When every room was on the first page the menu was taller than the
   window, and this checked that it scrolled. The All rooms page may or may
   not fit, depending on the window, so the check is the one that was always
   meant: scrolled as far as it goes, the LAST room's button is on screen.

   #menuOv is the scroller, not #menuPanel — the panel is overflow:visible
   and sizes to its content. The first run of the old check scrolled the
   panel, which did nothing, and produced a "bottom" screenshot identical to
   the top. Measured rather than assumed. */
const scroll = await p.evaluate(() => {
  const ov = document.getElementById('menuOv');
  ov.scrollTop = ov.scrollHeight;
  const items = document.querySelectorAll('#menuPanel .menuItem');
  const last = items[items.length - 1];
  const r = last ? last.getBoundingClientRect() : null;
  return { scrollH: ov.scrollHeight, clientH: ov.clientHeight, lastText: last ? last.textContent.trim() : '',
           lastVisible: !!r && r.top >= 0 && r.bottom <= window.innerHeight + 1 };
});
check('scrolled to the bottom, the last room on the page is on screen',
  scroll.lastVisible, `"${scroll.lastText}" — ${scroll.scrollH}px of page in a ${scroll.clientH}px window`);
await wait(250);
await p.screenshot({ path: 'test/live/_every-room-menu-bottom.png' });

/* The way back, and the way out. A second page you can only leave by
   closing everything is a door that slams. */
await p.evaluate(() => {
  const b = [...document.querySelectorAll('#menuPanel button')].find(x => (x.getAttribute('onclick') || '') === 'openMenu()');
  if (b) b.click();
});
await wait(300);
check('← Back to the menu goes back to the first page',
  await p.evaluate(() => !!document.querySelector('#menuPanel button[onclick="openAllRooms()"]')
    && document.getElementById('menuOv').classList.contains('open')));
await p.evaluate(ALL_ROOMS); await wait(300);
await p.keyboard.press('Escape'); await wait(300);
check('Esc closes the All rooms page like every panel',
  await p.evaluate(() => !document.querySelectorAll('.overlay.open').length));

// ---- 2 · press every one of them ----------------------------------------
/* The real check. `.overlay.open` is how showOv() marks a panel as up, so
   "some overlay other than the menu is open" is the general form of "the
   button did something", with no per-room knowledge to drift. */
const opened = [];
const dud = [];
const wrongOv = [];   // the panel a place DECLARES (places.js `ov`) against the one its door opened
for (const k of PLACE_KEYS) {
  const place = PLACES[k];
  /* RESET FIRST, AND PROVE THE RESET WORKED. A dialog left up from the
     previous room would make every dialog check below pass without the
     button doing anything — the vacuous-test mistake of 2026-08-08, where a
     check reopened the thing it was about to inspect and so could never
     fail. If the board is not clear, say so and stop trusting the run. */
  await p.evaluate(() => { if (window.closeDialog) window.closeDialog(); });
  await wait(120);
  const clear = await p.evaluate(() => document.getElementById('dialog').style.display !== 'block');
  if (!clear) { dud.push(place.label + ' — could not clear the previous dialog, so this check is meaningless'); continue; }
  await p.evaluate(() => window.openMenu());
  await wait(150);
  /* Through the All rooms button, every time — the first page also carries
     a few daily doors (the Lab, Your Notes, the calendar, the Caravan Desk),
     and finding one THERE would prove nothing about the rooms page. */
  if (!(await p.evaluate(ALL_ROOMS))) { dud.push(place.label + ' — the menu has no 🚪 All rooms button to press'); continue; }
  await wait(150);
  const res = await p.evaluate((door) => {
    const btn = [...document.querySelectorAll('#menuPanel button')]
      .find(b => (b.getAttribute('onclick') || '') === door + '()');
    if (!btn) return { found: false };
    btn.click();
    return { found: true };
  }, place.door);
  if (!res.found) { dud.push(place.label + ' (no button calling ' + place.door + '())'); continue; }
  await wait(320);
  const up = await p.evaluate(() => ({
    panels: [...document.querySelectorAll('.overlay.open')].map(el => el.id),
    dialog: document.getElementById('dialog').style.display === 'block',
    dName: (document.getElementById('dName') || {}).textContent || '',
  }));
  const real = up.panels.filter(id => id !== 'menuOv');

  if (place.dialog) {
    /* A SCRIPTED ROOM MUST CLEAR THE PANEL IT WAS OPENED FROM. This is the
       exact bug of 2026-08-10: the dialog opened BEHIND the pause menu, so
       the button read as dead and the dialog was unreachable — state.ui was
       still 'menu', so E returned early and could not advance it. */
    if (!up.dialog) dud.push(place.label + ' — pressed ' + place.door + '() and no dialog came up');
    else if (up.panels.includes('menuOv')) {
      dud.push(place.label + ' — the dialog opened UNDERNEATH the still-open pause menu; '
        + 'from a visitor’s side that button did nothing');
    } else opened.push([place.label, 'dialog: ' + up.dName]);
  } else if (real.length) opened.push([place.label, real.join('+')]);
  else dud.push(place.label + ' — pressed ' + place.door + '() and NOTHING opened');
  /* WHICH PANEL, NOT ONLY WHETHER ONE (slice C2b): Sebastian reads "which
     room do you have open" off places.js `ov`, so a door that opens a panel
     other than the one its place declares, or opens one and declares none,
     would make him say you are away from a desk you are sitting at. */
  if (!place.dialog && JSON.stringify(real) !== JSON.stringify(place.ov ? [place.ov] : [])) {
    wrongOv.push(k + ' declares ' + (place.ov ? '#' + place.ov : 'no panel') + ' but its door opened ' + (real.length ? real.map(x => '#' + x).join('+') : 'nothing'));
  }
}
check('every room opens the panel places.js says it does (the drift line reads it)', wrongOv.length === 0, wrongOv.join('\n      '));

check('every room opens when you press it', dud.length === 0, dud.join('\n      '));
check('all ' + PLACE_KEYS.length + ' rooms were reached without walking a single step',
  opened.length === PLACE_KEYS.length, opened.length + ' of ' + PLACE_KEYS.length);

/* And one room, looked at properly — the Archive Desk, which until today had
   no clickable door anywhere in the application at all. */
await p.evaluate(() => window.openMenu());
await wait(150);
await p.evaluate(() => window.openArchive());
await wait(400);
const archive = await p.evaluate(() => {
  const el = document.querySelector('.overlay.open');
  return el ? el.innerText : '(nothing open)';
});
check('the Archive Desk really opens from a click', /archive/i.test(archive), archive.slice(0, 120));
await p.screenshot({ path: 'test/live/_every-room-archive.png' });

check('no page errors', errs.length === 0, errs.join(' | '));

// ---- report --------------------------------------------------------------
const lines = R.map(([n, ok, d]) => `  ${ok ? '✓' : '✗'} ${n}${ok || !d ? '' : '\n      ' + d}`);
const detail = opened.map(([l, ids]) => `  · ${l}  →  ${ids}`).join('\n');
const out = `ONE KEYSTROKE TO ANYWHERE — ${new Date().toISOString()}\n\n`
  + lines.join('\n') + '\n\nrooms opened from the menu, walking nowhere:\n' + detail + '\n';
writeFileSync('test/live/_every-room.txt', out);
console.log(out);
const bad = R.filter(r => !r[1]).length;
console.log(bad ? `✗ ${bad} failure(s)` : `✓ all ${R.length} checks passed`);
await browser.close();
process.exit(bad ? 1 : 0);
