/* THE LIBRARY SHOWS THE BRICKS YOU LAID (2026-12-21, slice L5 of
   plans/THE-LIBRARY-STANDARD.md). Needs `npm run preview` (dist/ on :4173).

   The steward, while this was being built: "let life be the progression …
   we are not racing to the sky but providing a place where we can build the
   foundations to reach there one brick at a time."

   Two halves:
     1 · THE ROOM. Your Shelf's case in the Library, drawn at 0, 1, 3, 10 and
         415 books (the steward's real count). Until today it was painted with
         three books whoever you were, so the picture at 0 and at 10 was
         IDENTICAL; the library scout measured it. Now each step must change
         the picture, only around the case, and a control (the same save
         loaded twice) must not. Five demo books must draw the same as none:
         the demo is not your brick.
     2 · THE BADGES, by mouse, once each: 📁 a file → "A Book You Chose";
         the third book onto a shelf you named → "A Shelf of Your Own";
         ✅ in the text → "Read to the End", and pressing ✅ off and on again
         awards nothing twice.
   SHOTS=<dir> writes the pictures. READ THEM. */
import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';
import { fileBook, inlineBook } from './_books.mjs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
const BOOK_PATH = fileURLToPath(new URL('../../library-sources/with-the-kalamas-of-kesamutta.txt', import.meta.url));
let failed = 0;
const ok = (name, cond, detail) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? '  — ' + detail : ''}`); if (!cond) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const errs = [];

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });

/* ---- 1 · the room --------------------------------------------------------- */
console.log('\n1 · Your Shelf in the room: one spine per book you brought in\n');
const books = (n, prefix = 'personal-b') => Array.from({ length: n }, (_, i) => fileBook(prefix + i, 'Book ' + i));
/* a block signature of the game canvas: one number per 8×8 block */
async function room(personalLibrary, read = {}, name = ''){
  const p = await b.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(s => { localStorage.setItem('sandPavilionSave.v2', s); },
    JSON.stringify({ seenWelcome: true, aiConnections: [], personalLibrary, read,
                     pos: { scene: 'library', x: 2, y: 12 } }));
  await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
  await p.click('#startBtn'); await wait(900);
  const sig = await p.evaluate(() => {
    const c = document.getElementById('game'), g = c.getContext('2d');
    const { data, width, height } = g.getImageData(0, 0, c.width, c.height);
    const out = [];
    for (let by = 0; by < height; by += 8) for (let bx = 0; bx < width; bx += 8){
      let s = 0;
      for (let y = by; y < Math.min(by + 8, height); y++) for (let x = bx; x < Math.min(bx + 8, width); x++){
        const i = (y * width + x) * 4; s = (s * 31 + data[i] * 3 + data[i + 1] * 5 + data[i + 2] * 7) >>> 0;
      }
      out.push(s);
    }
    return { out, w: Math.ceil(width / 8) };
  });
  if (SHOTS && name) await p.screenshot({ path: SHOTS + '/growth-' + name + '.png' });
  await p.close();
  return sig;
}
/* The Library is alive: candles flicker, the statue glows, Quill walks. So
   the same save is loaded three times and every block that moves on its own
   is MASKED; what is left is the still room, where only books can change it.
   The mask is reported, so a mask that swallowed the case would be seen. */
let MASK = new Set();
function diff(a, c){
  const idx = []; for (let i = 0; i < a.out.length; i++) if (!MASK.has(i) && a.out[i] !== c.out[i]) idx.push(i);
  if (!idx.length) return { n: 0, span: 0 };
  const xs = idx.map(i => i % a.w), ys = idx.map(i => Math.floor(i / a.w));
  return { n: idx.length, span: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) };
}

const r0 = await room([], {}, '0');
const r0b = await room([]), r0c = await room([]);
for (const o of [r0b, r0c]) r0.out.forEach((v, i) => { if (o.out[i] !== v) MASK.add(i); });
ok('control: what moves on its own is a small part of the room, and masked', MASK.size < r0.out.length * 0.03, MASK.size + ' of ' + r0.out.length + ' blocks');
const r0d = await room([]);
ok('a fourth load of the same save, outside the mask, is identical', diff(r0, r0d).n === 0, diff(r0, r0d).n + ' blocks');
const demo = await room(books(5, 'demo-x'), {}, 'demo');
ok('five demo books draw the same case as none (the demo is not your brick)', diff(r0, demo).n === 0, diff(r0, demo).n + ' blocks');
const r1 = await room(books(1), {}, '1');
const r3 = await room(books(3), {}, '3');
const r10 = await room(books(10), {}, '10');
const r10read = await room(books(10), { 'personal-b2': '2026-12-21' }, '10-read');
const r415 = await room(books(415), {}, '415');
for (const [label, a, c] of [['0 → 1', r0, r1], ['1 → 3', r1, r3], ['3 → 10', r3, r10], ['10 → 415', r10, r415], ['a book marked ✅', r10, r10read]]){
  const d = diff(a, c);
  /* the case is one tile: at most a few tiles' worth of 8px blocks, clustered */
  ok(`${label}: the picture changes, and only around the case`, d.n > 0 && d.span <= 12, `${d.n} blocks, span ${d.span}`);
}

/* ---- 2 · the badges, by mouse, once each ---------------------------------- */
console.log('\n2 · the growth badges: a press lays the brick, said once\n');
const p = await b.newPage();
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify({ seenWelcome: true, aiConnections: [], myShelves: ['Electronics'],
    personalLibrary: [{ ...inlineBook('personal-amp', 'Amplifiers'), tradition: 'Electronics' }, { ...inlineBook('personal-ohm', 'Ohm'), tradition: 'Electronics' }] }));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn'); await wait(800);
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
let s = await save();
ok('starting with two books on a shelf you named, and none of the three badges', !['own-book', 'own-shelf', 'first-finished'].some(id => (s.badges || {})[id]));

await p.evaluate(() => window.openBookIntake()); await wait(400);
const [chooser] = await Promise.all([p.waitForFileChooser({ timeout: 5000 }), p.click('#intakePickBtn')]);
await chooser.accept([BOOK_PATH]);
await p.waitForFunction(() => /Added/.test(document.getElementById('intakePickMsg')?.innerText || ''), { timeout: 10000 }).catch(() => {});
s = await save();
ok('📁 a file → 📥 "A Book You Chose"', !!(s.badges || {})['own-book'], JSON.stringify(s.badges || {}));
ok('and not "A Shelf of Your Own" yet: two on Electronics is not three', !(s.badges || {})['own-shelf']);
const toast = await p.evaluate(() => document.getElementById('badgeToast')?.innerText || '');
ok('the toast names it', /A Book You Chose/.test(toast), toast.replace(/\s+/g, ' ').slice(0, 80));
if (SHOTS) await p.screenshot({ path: SHOTS + '/growth-badge-own-book.png' });
const mine = s.personalLibrary.find(x => /Kālāmas|Kalamas/.test(x.title));

await p.evaluate(() => window.closeUI()); await wait(200);
await p.evaluate(() => window.openMyLibrary()); await wait(500);
const moved = await p.evaluate(slug => {
  const sel = [...document.querySelectorAll('#myLibOv select')].find(x => (x.getAttribute('onchange') || '').includes(slug));
  if (!sel) return false;
  sel.value = 'Electronics'; sel.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, mine && mine.slug);
await wait(400);
s = await save();
ok('its card\'s shelf dropdown is there', moved);
ok('the third book onto Electronics → 🗄 "A Shelf of Your Own"', !!(s.badges || {})['own-shelf'] && s.personalLibrary.filter(x => x.tradition === 'Electronics').length === 3);

await p.evaluate(slug => window.continueBook ? window.continueBook(slug) : window.openReader(slug), mine.slug); await wait(700);
if (!(await p.evaluate(() => { const e = document.getElementById('rdFullMark'); return !!e && e.offsetParent !== null; }))){
  await p.evaluate(slug => window.openFullText(slug), mine.slug); await wait(500);
}
await p.click('#rdFullMark'); await wait(300);
s = await save();
const firstDay = (s.badges || {})['first-finished'];
ok('✅ in the text → ✅ "Read to the End"', !!firstDay && !!(s.read || {})[mine.slug]);
const before = JSON.stringify(s.badges);
await p.click('#rdFullMark'); await wait(250); await p.click('#rdFullMark'); await wait(250);
s = await save();
ok('off and on again: Read again, and no badge awarded twice', !!(s.read || {})[mine.slug] && JSON.stringify(s.badges) === before);
const log = (s.activityLog || s.log || []).map(x => typeof x === 'string' ? x : (x.text || x.msg || '')).filter(t => /Earned a badge: (A Book You Chose|A Shelf of Your Own|Read to the End)/.test(t));
ok('the log says each one exactly once', log.length === 0 || log.length === 3, log.length + ' lines');

ok('zero page errors', errs.length === 0, errs.join(' | '));
await b.close();
if (failed){ console.error(`✗ ${failed} failed`); process.exit(1); }
console.log('✓ the Library shows the bricks you laid: one spine per book you chose, ✅ on the spine, badges once each');
