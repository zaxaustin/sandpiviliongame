/* [BOOK RESUME] — a book opens where you left it (S1, 2026-12-21).
   ======================================================================
   The usability scout, by mouse: read Walden to page 4, closed the book, went
   Shelf → Open → 📖 Read the full text, and landed on page 1. The page was
   only remembered while the book sat in the pocket, and an open with no page
   defaulted to 0. plans/STREAMLINE-FINDINGS-2026-12-21.md S1.

   This walks the same path by mouse, ACROSS A RELOAD (the save is the only
   memory that counts), and checks the two promises that came with the fix:
     · it SAYS it resumed, with one press back to page 1;
     · merely opening a book writes nothing to the save.

   Needs `npm run preview` on :4173. Uses the house fixture (CLAUDE.md rule 1). */
import puppeteer from 'puppeteer-core';
import { inlineBook, A_BOOK } from './_books.mjs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = process.env.SNAP_URL || 'http://localhost:4173';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
const errs = [];
const page1 = await b.newPage();
page1.on('pageerror', e => errs.push(e.message));
/* seeded ONCE: evaluateOnNewDocument re-fires on reload, and the reload is the
   point of this suite (CLAUDE.md gotcha) */
await page1.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify({ seenWelcome: true, aiConnections: [], personalLibrary: [inlineBook()] }));

const save = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const pageNum = (p) => p.evaluate(() => document.getElementById('rdFullTextPageNum').innerText.trim());
const clickText = async (p, sel, re) => {
  const h = (await p.evaluateHandle((sel, src) => [...document.querySelectorAll(sel)].find(x => x.offsetParent && new RegExp(src).test(x.textContent.trim())) || null, sel, re.source)).asElement();
  if (!h) return false;
  await h.click(); await wait(300); return true;
};
const openBook = async (p) => {
  await p.evaluate((s) => window.openReader(s), A_BOOK);   // the shelf's Open lands here
  await wait(400);
  await p.click('#rdFullTextBtn');                       // 📖 Read the full text, by mouse
  await wait(600);
};

console.log('\n1 · a book opened for the first time\n');
await page1.goto(URL, { waitUntil: 'networkidle2' });
await page1.click('#startBtn'); await wait(800);
await openBook(page1);
ok('it opens on page 1', /^Page 1 of \d+$/.test(await pageNum(page1)), await pageNum(page1));
ok('and opening it wrote nothing about where you are', !((await save(page1)).readingPos || {})[A_BOOK] && ((await save(page1)).readingPos || {})[A_BOOK] !== 0,
  JSON.stringify((await save(page1)).readingPos || {}));

console.log('\n2 · read to page 4 by mouse, close it, reload\n');
for (let i = 0; i < 3; i++) ok('Next → turns the page', await clickText(page1, '#readerOv button', /^Next →$/));
ok('on page 4', /^Page 4 of/.test(await pageNum(page1)), await pageNum(page1));
ok('the save knows page 4 (index 3) with the book NOT pocketed', ((await save(page1)).readingPos || {})[A_BOOK] === 3,
  JSON.stringify((await save(page1)).readingPos));
await page1.evaluate(() => window.closeUI()); await wait(300);
await page1.reload({ waitUntil: 'networkidle2' });
await page1.click('#startBtn'); await wait(800);

console.log('\n3 · open it again, the way the scout did\n');
await openBook(page1);
const back = await pageNum(page1);
ok('IT OPENS ON PAGE 4, where you left it', /^Page 4 of/.test(back), back);
/* ON SCREEN, not merely in the DOM: the first version put this beside the page
   number, below the fold, and every check passed while nobody could see it. */
const said = await page1.evaluate(() => { const el = document.getElementById('rdResumed'); if (!el || el.offsetParent === null) return null;
  const r = el.getBoundingClientRect(); return { text: el.innerText, onScreen: r.top >= 0 && r.bottom <= innerHeight }; });
ok('and SAYS so, above the text, on screen', !!said && said.onScreen && /Back where you left off: page 4/.test(said.text), JSON.stringify(said));
ok('with one press back to the start', await page1.evaluate(() => !!document.getElementById('rdFromStart')));
if (SHOTS) await page1.screenshot({ path: SHOTS + '/resume-1.png' });
await page1.click('#rdFromStart'); await wait(300);
ok('⏮ page 1 goes to page 1', /^Page 1 of \d+$/.test(await pageNum(page1)), await pageNum(page1));
ok('and the save follows you there', ((await save(page1)).readingPos || {})[A_BOOK] === 0);
await clickText(page1, '#readerOv button', /^Next →$/);
ok('once you turn a page, the "left off" line is gone', await page1.evaluate(() => document.getElementById('rdResumed').offsetParent === null));

console.log('\n4 · ☀ Today offers it to CONTINUE, never as unopened (S2)\n');
/* The scout's Today called Walden at page 4 "one of 2 you have not opened". */
await clickText(page1, '#readerOv button', /^Next →$/);
await clickText(page1, '#readerOv button', /^Next →$/);          // page 4 again
const at = ((await save(page1)).readingPos || {})[A_BOOK];
await page1.evaluate(() => { window.closeUI(); window.openTheDay(); }); await wait(400);
const rows = await page1.evaluate(() => [...document.querySelectorAll('#thedayPanel .card')].map(c => c.innerText.replace(/\s+/g, ' ').trim()));
const row = rows.find(r => /Walden/.test(r)) || '';
ok('Today names the book you are in the middle of, with its page', new RegExp('continue from page ' + (at + 1) + ', where you left off').test(row), row);
ok('and does NOT call it unopened', !rows.some(r => /not opened|never opened it/.test(r)), JSON.stringify(rows));
if (SHOTS) await page1.screenshot({ path: SHOTS + '/resume-2-today.png' });
await clickText(page1, '#thedayPanel .card', /Walden/);
await wait(600);
ok('one click on it opens the TEXT at that page, not the cover', /^Page 4 of/.test(await pageNum(page1))
  && await page1.evaluate(() => document.getElementById('rdFullTextView').style.display === 'block'), await pageNum(page1));

ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ a book opens where you left it, says so, and opening alone writes nothing');
process.exit(failed ? 1 : 0);
