/* A NEWCOMER'S FIRST BOOK — by mouse, from an empty Library (2026-12-21).
   Needs `npm run preview` (dist/ on :4173). NO AI connection in the save.

   The library scout started where a newcomer starts — an empty shelf and no
   book file — and found the walk's first step a wall: where to get a book was
   1,900 px down a panel, as names that could not be pressed; the only file
   picker was a panel deeper; the book you were sent to fetch had no 🎒 where
   you landed; and "📖 Open it now" spent the walk's way back. This walks the
   fixed path, end to end, and fails by name on each of those.

   Uses real texts from library-sources/ and test/fixtures/chapters/, never a
   seed (CLAUDE.md rule 1), and starts from an EMPTY save on purpose: the
   empty shelf IS the case under test.

   SHOTS=<dir> writes the pictures. */
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
const BOOK_PATH = fileURLToPath(new URL('../../library-sources/with-the-kalamas-of-kesamutta.txt', import.meta.url));
const DROP_TEXT = readFileSync(new URL('../fixtures/chapters/first-sermon.txt', import.meta.url), 'utf8');
let failed = 0;
const ok = (name, cond, detail) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? '  — ' + detail : ''}`); if (!cond) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify({ seenWelcome: true, aiConnections: [] }));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
await wait(800);
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const shot = async (n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/first-book-' + n + '.png' }); };
const clickText = (sel, re) => p.evaluate((s, src) => {
  const x = [...document.querySelectorAll(s)].find(e => new RegExp(src).test(e.textContent.trim())); if (x) x.click(); return !!x; }, sel, re.source);
const isOpen = (id) => p.evaluate((i) => { const e = document.getElementById(i); return !!e && getComputedStyle(e).display !== 'none'; }, id);
const onScreen = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && r.height > 0; }, sel);

console.log('\n1 · the shelf is empty, and the walk says where a book comes from\n');
ok('(a fresh save: nothing on the shelf — the case under test)', await p.evaluate(() => !(JSON.parse(localStorage.getItem('sandPavilionSave.v2')).personalLibrary || []).length));
await p.click('#menuBtn'); await wait(250);
ok('the walk is in the menu, by mouse', await clickText('#menuPanel .menuItem', /A walk through the Pavilion/));
await wait(300);
const walk = await p.evaluate(() => document.getElementById('tutorialPanel').innerText);
ok('step one says where a free book is, in the same breath', /No book yet\?/.test(walk) && /free ones/.test(walk));
const door = await p.evaluate(() => { const x = [...document.querySelectorAll('#tutorialPanel button')].find(e => /tutorialGo\('openBookIntake'\)/.test(e.getAttribute('onclick') || '')); if (x) x.click(); return x ? x.textContent.trim() : ''; });
ok('and its door is pressable', !!door, door);
await wait(350);

console.log('\n2 · 📥 Bring a book in: where to get one, FIRST, as real links\n');
ok('the walk\'s door opens 📥 Bring a book in', await isOpen('intakeOv') || await p.evaluate(() => /Bring a Book In/i.test(document.getElementById('intakePanel')?.innerText || '')));
const firstCard = await p.evaluate(() => document.querySelector('#intakePanel .card')?.id || '');
ok('"No book yet?" is the FIRST card', firstCard === 'intakeWhere', firstCard);
ok('and it is on screen without scrolling', await onScreen('#intakeWhere'));
const links = await p.evaluate(() => [...document.querySelectorAll('#intakeWhere a[href]')].map(a => a.href + ' ' + a.target));
ok('the sources are real links that open outside (target=_blank)', links.length >= 4 && links.every(l => /^https:\/\//.test(l) && / _blank$/.test(l)), links.length + ' links');
ok('the 📁 Choose a file button is on the first card you act on, on screen', await onScreen('#intakePickBtn'));
await shot('1-intake');

console.log('\n3 · 📁 choose the file: it lands Unfiled, and offers to open it\n');
const [chooser] = await Promise.all([p.waitForFileChooser({ timeout: 5000 }), p.click('#intakePickBtn')]);
await chooser.accept([BOOK_PATH]);
await p.waitForFunction(() => /Added/.test(document.getElementById('intakePickMsg')?.innerText || ''), { timeout: 10000 }).catch(() => {});
const said = await p.evaluate(() => document.getElementById('intakePickMsg')?.innerText || '');
ok('it says it landed, on the card you pressed', /Added 1 book/.test(said) && /unfiled/i.test(said), said.slice(0, 90));
let s = await save();
const mine = (s.personalLibrary || []).find(x => /Kālāmas|Kalamas/.test(x.title));
ok('the book is on your shelf, Unfiled (stored as Personal)', !!mine && mine.tradition === 'Personal', mine && mine.tradition);
ok('with 📖 Open it now right there', await onScreen('#intakePickMsg #dropOpenNow'));
await shot('2-landed');
await p.click('#intakePickMsg #dropOpenNow'); await wait(600);

console.log('\n4 · the text, a 🎒 where you landed, and "By", not "Source"\n');
ok('Open it now opens the text itself', await isOpen('rdFullTextView'));
ok('🎒 is in the full-text view, on the book you were sent for', await p.evaluate(() => { const e = document.getElementById('rdFullCarryBtn'); return !!e && e.offsetParent !== null; }));
const meta = await p.evaluate(() => document.getElementById('rdMeta')?.innerText || '');
ok('the author reads "By", not "Source"', /By: Bhikkhu Sujato/.test(meta) && !/Source: Bhikkhu/.test(meta), meta.replace(/\s+/g, ' ').slice(0, 80));
if (await p.$('#rdFullCarryBtn')) await p.click('#rdFullCarryBtn');   // absent is already a FAIL above; keep going
await wait(250);
s = await save();
ok('🎒 by mouse puts it in your backpack', (s.carrying || []).some(c => JSON.stringify(c).includes(mine.slug)), JSON.stringify(s.carrying || []).slice(0, 80));
ok('and the button says so', /Carrying/.test(await p.evaluate(() => document.getElementById('rdFullCarryBtn')?.textContent || '')));
await shot('3-reading');

console.log('\n5 · Esc from that book goes back to the walk\n');
await p.keyboard.press('Escape'); await wait(400);
ok('Esc lands back on the walk you were on (Open it now kept the way back)', await isOpen('tutorialOv'));
await p.keyboard.press('Escape'); await wait(300);

console.log('\n6 · a book DROPPED anywhere offers its door too, and waits\n');
await p.evaluate((text) => {
  const dt = new DataTransfer();
  dt.items.add(new File([text], 'first-sermon.txt', { type: 'text/plain' }));
  for (const t of ['dragenter', 'dragover', 'drop']) document.body.dispatchEvent(new DragEvent(t, { dataTransfer: dt, bubbles: true, cancelable: true }));
}, DROP_TEXT);
await p.waitForFunction(() => /Added/.test(document.getElementById('dropToast')?.innerText || ''), { timeout: 10000 }).catch(() => {});
ok('the drop says it landed, with 📖 Open it now', await p.evaluate(() => /Added 1 book/.test(document.getElementById('dropToast')?.innerText || '') && !!document.querySelector('#dropToast #dropOpenNow')));
await shot('4-dropped');
await wait(9600);
ok('and the offer is still there after nine seconds (an offer that vanishes is a dead end)', await p.evaluate(() => document.getElementById('dropToast').classList.contains('on')));
await p.evaluate(() => [...document.querySelectorAll('#dropToast button')].find(x => /Later/.test(x.textContent))?.click()); await wait(200);
ok('"Later" puts it away', !(await p.evaluate(() => document.getElementById('dropToast').classList.contains('on'))));

console.log('\n7 · the welcome does not promise books that are not there\n');
await p.evaluate(() => window.openWelcome()); await wait(250);
const welcome = await p.evaluate(() => document.getElementById('welcomePanel').innerText);
ok('the welcome says the Library starts empty, and how it fills', /starts empty, on purpose/i.test(welcome) && !/real, readable books/.test(welcome));
await p.evaluate(() => window.closeUI());

ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ a newcomer\'s first book: told where, chosen, opened, carried, and back on the walk');
process.exit(failed ? 1 : 0);
