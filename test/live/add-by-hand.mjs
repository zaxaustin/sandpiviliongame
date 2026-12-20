/* [ADD BY HAND] — a book you add lands where you said, and has a door (S4).
   ======================================================================
   The usability scout added a book by hand and found it on the THERAVADA
   shelf. The form said "leave it Unfiled", the batch-drop comment said "the
   picker DEFAULTS to unfiled", and there was no Unfiled option: the first
   shelf won, for one book and for every batch drop alike. And the success
   line had no way to the book. plans/STREAMLINE-FINDINGS-2026-12-21.md S4.

   Needs `npm run preview` on :4173. */
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL = process.env.SNAP_URL || 'http://localhost:4173';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const TEXT = 'CHAPTER I.\n\n' + 'It was a bright cold day, and the pond was still. '.repeat(120);

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify({ seenWelcome: true, aiConnections: [] }));
await p.goto(URL, { waitUntil: 'networkidle2' });
await p.click('#startBtn'); await wait(800);
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const book = async (title) => ((await save()).personalLibrary || []).find(x => x.title === title);

console.log('\n1 · the form starts on Unfiled\n');
await p.evaluate(() => window.newReviewManualForm2()); await wait(300);
const pick = await p.evaluate(() => { const s = document.getElementById('rmTradition');
  return { value: s.value, first: s.options[0].textContent, chosen: s.options[s.selectedIndex].textContent }; });
ok('the shelf picker opens on Unfiled, not on the first shelf', pick.value === '' && /Unfiled/.test(pick.chosen), JSON.stringify(pick));

console.log('\n2 · add one by hand, by mouse\n');
await p.type('#rmTitle', 'A Pond Diary');
await p.evaluate((t) => { document.getElementById('rmBody').value = t; }, TEXT);
await p.click('#shelveNowBtn'); await wait(900);
const said = await p.evaluate(() => document.getElementById('reviewManualMsg').innerText);
ok('it says it went to the Unfiled pile', /in your Unfiled pile/.test(said) && !/Theravada|Personal shelf/.test(said), said);
const bk = await book('A Pond Diary');
ok('and that is where it is: not on Theravada', !!bk && bk.tradition !== 'Theravada' && (bk.tradition === 'Personal' || !bk.tradition), bk && bk.tradition);
if (SHOTS) await p.screenshot({ path: SHOTS + '/add-1-done.png' });
ok('with a door to it', await p.evaluate(() => !!document.getElementById('rmOpenNow')));
await p.click('#rmOpenNow'); await wait(800);
const opened = await p.evaluate(() => ({ reader: document.getElementById('readerOv').classList.contains('open'),
  text: document.getElementById('rdFullTextView').style.display === 'block',
  page: document.getElementById('rdFullTextPageNum').innerText }));
ok('📖 Open it now opens the book at its text', opened.reader && opened.text && /^Page 1 of/.test(opened.page), JSON.stringify(opened));

console.log('\n3 · a batch of two, with the picker left alone\n');
await p.evaluate(() => { window.closeUI(); window.newReviewManualForm2(); }); await wait(300);
await p.evaluate(async (t) => {
  const files = [new File([t], 'first-batch-book.txt', { type: 'text/plain' }), new File([t], 'second-batch-book.txt', { type: 'text/plain' })];
  window.handleBookFilePick({ target: { files, value: '' } });
}, TEXT);
for (let i = 0; i < 20; i++) { await wait(300); if (((await save()).personalLibrary || []).length >= 3) break; }
const batch = ((await save()).personalLibrary || []).filter(x => /batch book/i.test(x.title));
ok('both landed', batch.length === 2, batch.map(x => x.title).join(', '));
ok('and on NO named shelf: the batch is the sorter\'s pile', batch.length === 2 && batch.every(x => x.tradition === 'Personal' || !x.tradition), batch.map(x => x.tradition).join(', '));

ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ a hand-added book and a batch land Unfiled, said plainly, with a door to open it');
process.exit(failed ? 1 : 0);
