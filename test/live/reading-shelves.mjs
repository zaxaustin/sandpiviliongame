/* TO READ · READING · READ — by mouse (2026-12-21, slice L2 of
   plans/THE-LIBRARY-STANDARD.md). Needs `npm run preview` (dist/ on :4173).

   Open Library's three reading shelves, copied, except that here nobody
   files a book onto one: a page turned or a note of your own makes it
   Reading, and only your own ✅ Mark as read makes it Read. This walks
   three real books (test/live/_books.mjs, the player's shape, never a seed)
   through all three, and checks the room says the same thing the save does:
     - Your Shelf counts each shelf, and each is a view that narrows the list
     - "📖 Reading now" sits at the top, one press from the page you left
     - the reader's header moves the moment a page turns or a note lands
     - Mark as read is a press, and the same press takes it back
   SHOTS=<dir> writes the pictures. */
import puppeteer from 'puppeteer-core';
import { inlineBook, withBooks } from './_books.mjs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? '  — ' + detail : ''}`); if (!cond) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const A = 'personal-walden', B = 'personal-emma', C = 'personal-meditations';

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify(withBooks({ seenWelcome: true, aiConnections: [] }, inlineBook(A, 'Walden'), inlineBook(B, 'Emma'), inlineBook(C, 'Meditations'))));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
await wait(800);
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const shot = async (n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/reading-' + n + '.png' }); };
const clickText = (sel, re) => p.evaluate((s, src) => {
  const x = [...document.querySelectorAll(s)].find(e => new RegExp(src).test(e.textContent.trim())); if (x) x.click(); return !!x; }, sel, re.source);
const yourShelf = async () => {
  await p.evaluate(() => window.closeUI()); await wait(150);
  await p.click('#menuBtn'); await wait(200);
  await clickText('#menuPanel .menuItem', /All rooms/); await wait(200);
  await clickText('#menuPanel .menuItem', /Your Shelf/); await wait(350);
};
const chipCount = (label) => p.evaluate((l) => {
  const x = [...document.querySelectorAll('#myLibReading button')].find(e => e.textContent.includes(l));
  return x ? Number((x.querySelector('b') || {}).textContent) : null; }, label);
const openFromShelf = (title) => p.evaluate((t) => {
  const card = [...document.querySelectorAll('#myLibPanel .card')].find(c => (c.querySelector('.t')?.textContent || '').includes(t));
  const btn = card && [...card.querySelectorAll('button')].find(x => x.textContent.trim() === 'Open'); if (btn) btn.click(); return !!btn; }, title);
const shelfWord = () => p.evaluate(() => document.getElementById('rdShelfState')?.textContent || '');

console.log('\n1 · three books on the shelf, none started\n');
await yourShelf();
ok('Your Shelf, by mouse through 🚪 All rooms', await p.evaluate(() => /Your Shelf/.test(document.getElementById('myLibPanel')?.innerText || '')));
ok('Your reading: 📚 To read 3 · 📖 Reading 0 · ✅ Read 0', (await chipCount('To read')) === 3 && (await chipCount('Reading')) === 0 && (await chipCount('Read')) === 0);
ok('no "Reading now" row while nothing is started', !(await p.$('#myLibReadingNow')));
ok('each book says where you are with it', await p.evaluate(() => [...document.querySelectorAll('#myLibPanel .myLibReadingOf')].filter(e => /📚 To read/.test(e.textContent)).length === 3));

console.log('\n2 · a page turned makes it Reading, at once\n');
ok('Open Walden from its card', await openFromShelf('Walden'));
await wait(300);
ok('the reader says 📚 To read', /📚 To read/.test(await shelfWord()), await shelfWord());
await p.click('#rdFullTextBtn'); await wait(400);
await clickText('#rdFullTextView button', /^Next →$/); await wait(300);
ok('one page on, the header says 📖 Reading, without reopening', /📖 Reading/.test(await shelfWord()), await shelfWord());
ok('and the save agrees: a page kept', ((await save()).readingPos || {})[A] === 1);

console.log('\n3 · Mark as read is your press, and the same press takes it back\n');
ok('✅ Mark as read is on screen where you finish a book: in the text', await p.evaluate(() => { const e = document.getElementById('rdFullMark'); return !!e && e.offsetParent !== null; }));
await p.click('#rdFullMark'); await wait(250);
let s = await save();
ok('✅ Mark as read: Read, on today', !!(s.read || {})[A] && /✅ Read on \d{4}-\d{2}-\d{2}/.test(await shelfWord()), await shelfWord());
ok('both buttons say so, and how to undo it', await p.evaluate(() => ['rdMark', 'rdFullMark'].every(id => { const m = document.getElementById(id); return m.textContent === 'Read ✓' && /Press again/.test(m.title); })));
await p.click('#rdFullMark'); await wait(250);
s = await save();
ok('pressed again: off Read, back to 📖 Reading (the page is still kept)', !(s.read || {})[A] && /📖 Reading/.test(await shelfWord()));
await p.click('#rdFullMark'); await wait(250);
await shot('1-reader');

console.log('\n4 · a note of your own makes it Reading\n');
await yourShelf();
await openFromShelf('Emma'); await wait(300);
await p.type('#rdNoteInput', 'A heroine whom no one but myself will much like.');
await clickText('#readerOv button', /Add note/); await wait(300);
ok('your note moves Emma to 📖 Reading', /📖 Reading/.test(await shelfWord()), await shelfWord());

console.log('\n5 · back on the shelf: the counts, the views, and Reading now\n');
await yourShelf();
ok('To read 1 · Reading 1 · Read 1', (await chipCount('To read')) === 1 && (await chipCount('Reading')) === 1 && (await chipCount('Read')) === 1,
  [await chipCount('To read'), await chipCount('Reading'), await chipCount('Read')].join(' · '));
const now = await p.evaluate(() => document.getElementById('myLibReadingNow')?.innerText || '');
ok('"📖 Reading now" at the top names Emma, and only Emma', /Emma/.test(now) && !/Walden|Meditations/.test(now), now.replace(/\s+/g, ' '));
await shot('2-shelf');
await clickText('#myLibReading button', /Reading/); await wait(300);
const shown = await p.evaluate(() => [...document.querySelectorAll('#myLibPanel .card .t')].map(t => t.textContent).filter(t => /Walden|Emma|Meditations/.test(t)).join(' | '));
ok('the 📖 Reading view shows Emma alone (a view: nothing moved)', /Emma/.test(shown) && !/Walden|Meditations/.test(shown), shown.replace(/\s+/g, ' ').slice(0, 90));
ok('and moving through views wrote nothing', JSON.stringify((await save()).personalLibrary.map(x => x.tradition)) === JSON.stringify(['Non-fiction', 'Non-fiction', 'Non-fiction']));
await clickText('#myLibReadingNow button', /Emma/); await wait(600);
ok('pressing Emma in "Reading now" opens her text', await p.evaluate(() => getComputedStyle(document.getElementById('rdFullTextView')).display !== 'none' && /Emma/.test(document.getElementById('rdTitle').textContent)));
await p.evaluate(() => window.closeUI());

ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ To read · Reading · Read: derived from what you did, said in the room, and Read is your press');
process.exit(failed ? 1 : 0);
