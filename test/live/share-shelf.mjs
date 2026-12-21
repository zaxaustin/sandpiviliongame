/* SHARE A SHELF, BY MOUSE, BETWEEN TWO PAVILIONS (2026-12-21, slice L6 of
   plans/THE-LIBRARY-STANDARD.md). Needs `npm run preview` (dist/ on :4173).

   The steward: "Shared shelf can be anything as long as it's declared ahead
   of time … if it is copyright safe then it should be more publicly
   available than something that can be just shared privately … cover our
   ass liability wise but also as freely as possible."

   Pavilion A has a shelf it named, "Electronics", with four real shapes of
   book on it: a Gutenberg text, a Creative Commons one, an "All rights
   reserved" one, and a text that says nothing about itself.
     1 · 🤝 Share on the shelf: two 🌍 free, two would need a declaration,
         and the panel says a declaration is not a licence.
     2 · saved UNDECLARED: the file carries the two free texts and the other
         two as titles only, no text, no declaration.
     3 · ticked and saved DECLARED: all four texts, and the declaration's
         words, who, and when, naming exactly the two it covers.
     4 · Pavilion B (empty) receives each file by drop: the undeclared one
         adds two books and lists two; the declared one shows ⚠ and the
         declaration BEFORE anything is added, and the books it adds stay
         marked as received declared.
     5 · B re-shares what it received: the declared books need B's own
         declaration. Nobody downstream can pass a private copy on as free.
   The saved file is read off URL.createObjectURL (the browser path's own
   download), so what is checked is the exact bytes a person would hand on.
   SHOTS=<dir> writes the pictures. */
import puppeteer from 'puppeteer-core';
import { inlineBook } from './_books.mjs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? '  — ' + detail : ''}`); if (!cond) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const errs = [];

const GUTENBERG = 'The Project Gutenberg eBook of Walden. This eBook is for the use of anyone anywhere in the United States and most other parts of the world at no cost. Published 1854.\n\n' + 'When I wrote the following pages, or rather the bulk of them, I lived alone, in the woods. '.repeat(60);
const CC = 'Lessons in Electric Circuits. This book is licensed under the Creative Commons Attribution License.\n\n' + 'Electricity is the flow of electrons through a conductor. '.repeat(60);
const CLOSED = 'Copyright © 2019 A Living Author. All rights reserved. No part of this publication may be reproduced.\n\n' + 'Chapter one begins on a grey morning. '.repeat(60);
const SILENT = 'Some notes I typed up about amplifiers.\n\n' + 'An amplifier takes a small signal and makes it larger. '.repeat(60);
const withText = (slug, title, text) => { const b = inlineBook(slug, title); b.tradition = 'Electronics'; b.doc.fullText.text = text; b.doc.fullText.chars = text.length; return b; };
const SHELF = [withText('personal-walden', 'Walden', GUTENBERG), withText('personal-lessons', 'Lessons in Electric Circuits', CC),
               withText('personal-modern', 'A Modern Book', CLOSED), withText('personal-amps', 'Amplifier notes', SILENT)];

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
async function pavilion(save){
  const p = await b.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(s => {
    if (!sessionStorage.getItem('seeded')){ localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); }
    /* catch the download: the bytes of every Blob handed to createObjectURL */
    const orig = URL.createObjectURL.bind(URL);
    window.__saved = [];
    URL.createObjectURL = blob => { blob.text().then(t => window.__saved.push(t)); return orig(blob); };
  }, JSON.stringify(save));
  await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
  await p.click('#startBtn'); await wait(800);
  return p;
}
const clickText = (p, sel, re) => p.evaluate((s, src) => {
  const x = [...document.querySelectorAll(s)].find(e => new RegExp(src).test(e.textContent.trim())); if (x) x.click(); return !!x; }, sel, re.source);
const yourShelf = async p => {
  await p.evaluate(() => window.closeUI()); await wait(150);
  await p.click('#menuBtn'); await wait(200);
  await clickText(p, '#menuPanel .menuItem', /All rooms/); await wait(200);
  await clickText(p, '#menuPanel .menuItem, #menuPanel button', /Your Shelf/); await wait(500);
};
const panel = p => p.evaluate(() => (document.getElementById('shareShelfPanel') || {}).innerText || '');
const lastSaved = async p => { await wait(300); return p.evaluate(() => { const s = window.__saved; return s.length ? JSON.parse(s[s.length - 1]) : null; }); };

/* ---- 1 · the panel ------------------------------------------------------- */
console.log('\n1 · 🤝 Share on a shelf you named\n');
const A = await pavilion({ seenWelcome: true, aiConnections: [], myShelves: ['Electronics'], personalLibrary: SHELF });
await yourShelf(A);
ok('Your Shelf is open, by mouse through 🚪 All rooms', await A.evaluate(() => document.getElementById('myLibOv')?.classList.contains('open')));
ok('the shelf you named has a 🤝 Share button', await A.evaluate(() => !!document.querySelector('#myLibOv .myShelfShare')));
const beforeShare = await A.evaluate(() => localStorage.getItem('sandPavilionSave.v2'));
await A.click('#myLibOv .myShelfShare'); await wait(500);
let t = await panel(A);
ok('it opens 🤝 Share "Electronics"', /Share “Electronics”/.test(t), t.slice(0, 60));
const counts = await A.evaluate(() => [...document.querySelectorAll('#shareCounts .badge')].map(x => x.textContent));
ok('🌍 2 free · 🤝 0 declared · 📋 2 on the list, before any declaration', counts.join() === '2,0,2', counts.join());
ok('the ⚠ card names two books needing a declaration', /⚠ 2 of these are in copyright/.test(t));
ok('and says a declaration is not a licence', /not a licence/.test(t));
ok('opening the panel wrote nothing to the save', await A.evaluate(() => localStorage.getItem('sandPavilionSave.v2')) === beforeShare);
if (SHOTS) await A.screenshot({ path: SHOTS + '/share-1-panel.png' });

/* ---- 2 · undeclared ------------------------------------------------------ */
console.log('\n2 · saved without a declaration\n');
await A.type('#shareBy', 'Zed');
await A.click('#shareSaveBtn');
const undeclared = await lastSaved(A);
ok('a file was saved', !!undeclared && undeclared.sandPavilionBundle === 1 && undeclared.kind === 'shelf');
const u = s => undeclared.books.find(x => x.slug === s);
ok('the two free books carry their text', u('personal-walden').text === GUTENBERG && u('personal-lessons').text === CC);
ok('the in-copyright and the silent book go as titles, NO text', !('text' in u('personal-modern')) && !('text' in u('personal-amps')));
ok('and the file carries no declaration', !undeclared.declaration && !undeclared.audience);
ok('the panel says what was saved', /2 🌍 free, 0 🤝 declared, 2 📋 on the list/.test(await A.evaluate(() => document.getElementById('shareMsg').textContent)));

/* ---- 3 · declared -------------------------------------------------------- */
console.log('\n3 · the declaration ticked, and saved again\n');
await A.click('#shareDeclareBox'); await wait(300);
const counts2 = await A.evaluate(() => [...document.querySelectorAll('#shareCounts .badge')].map(x => x.textContent));
ok('ticked: 🌍 2 · 🤝 2 · 📋 0', counts2.join() === '2,2,0', counts2.join());
ok('the name typed before the tick is still there', await A.evaluate(() => document.getElementById('shareBy').value) === 'Zed');
await A.click('#shareSaveBtn');
const declared = await lastSaved(A);
const d = s => declared.books.find(x => x.slug === s);
ok('all four texts are in the file', ['personal-walden', 'personal-lessons', 'personal-modern', 'personal-amps'].every(s => d(s).text && d(s).sha256));
ok('the declaration is in it: words, who, when', /I am handing these books to someone I chose/.test(declared.declaration?.statement || '') && declared.declaration.by === 'Zed' && /^\d{4}-\d\d-\d\d$/.test(declared.declaration.on));
ok('naming exactly the two it covers', JSON.stringify([...declared.declaration.books].sort()) === JSON.stringify(['personal-amps', 'personal-modern']));
ok('the file says it is hand to hand', declared.audience === 'hand');
if (SHOTS) await A.screenshot({ path: SHOTS + '/share-2-declared.png' });

/* ---- 4 · Pavilion B receives ---------------------------------------------- */
console.log('\n4 · an empty Pavilion receives each file\n');
const B = await pavilion({ seenWelcome: true, aiConnections: [] });
const drop = async (p, o) => {
  await p.evaluate(j => { const dt = new DataTransfer(); dt.items.add(new File([JSON.stringify(j)], 'shelf.json', { type: 'application/json' }));
    window.handleBookDrop({ preventDefault() {}, stopPropagation() {}, dataTransfer: dt }); }, o);
  await wait(900);
};
const bSave = () => B.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const bPanel = () => B.evaluate(() => document.getElementById('bundlePanel').innerText);
await drop(B, undeclared);
t = await bPanel();
ok('undeclared file: 2 new, 2 on the list only', /2 new/.test(t) && /2 on the list only/.test(t), t.match(/\d+ new[^.]*/)?.[0]);
ok('a listed book says where to get it, and there is no ⚠', /On their list, no text/.test(t) && !/⚠/.test(t));
await B.evaluate(() => window.acceptBundle()); await wait(600);
let bs = await bSave();
ok('accepting adds the two free books only', (bs.personalLibrary || []).map(x => x.slug).sort().join() === 'personal-lessons,personal-walden');

await drop(B, declared);
t = await bPanel();
ok('declared file: ⚠ and the declaration are shown BEFORE anything is added', /⚠ 2 of these are in copyright, or not established/.test(t) && /Zed declared/.test(t) && /I am handing these books/.test(t));
ok('nothing added yet', (await bSave()).personalLibrary.length === 2);
if (SHOTS) await B.screenshot({ path: SHOTS + '/share-3-received.png' });
await B.evaluate(() => window.acceptBundle()); await wait(600);
bs = await bSave();
const got = s => bs.personalLibrary.find(x => x.slug === s);
ok('accepting adds the two declared books (the free two were already there)', bs.personalLibrary.length === 4 && got('personal-modern')?.doc.fullText.text === CLOSED);
ok('they keep how they came: in copyright, received declared, from Zed', got('personal-modern').sharing === 'copyright' && got('personal-modern').received?.passOn === 'declared' && got('personal-modern').received.from === 'Zed');

/* (one origin, one localStorage: keep B's save in hand before another page seeds over it) */
const bReceived = await bSave();
/* a declaration cut out of the file in transit is not trusted */
const B2 = await pavilion({ seenWelcome: true, aiConnections: [] });
const stripped = { ...declared }; delete stripped.declaration;
await drop(B2, stripped);
const t2 = await B2.evaluate(() => document.getElementById('bundlePanel').innerText);
ok('the same file with its declaration CUT OUT: the two go on the list, text not offered', /2 new/.test(t2) && /2 on the list only/.test(t2));
await B2.evaluate(() => window.acceptBundle()); await wait(600);
const b2Slugs = await B2.evaluate(() => (JSON.parse(localStorage.getItem('sandPavilionSave.v2')).personalLibrary || []).map(x => x.slug).sort().join());
ok('and pressing Add takes the two free books ONLY, though the stripped file still holds the other two texts', b2Slugs === 'personal-lessons,personal-walden', b2Slugs);
await B2.close();

/* ---- 5 · B re-shares what it received --------------------------------------- */
console.log('\n5 · handed on again, it is declared again\n');
bs = bReceived; bs.myShelves = ['From Zed']; bs.personalLibrary.forEach(x => { x.tradition = 'From Zed'; });
await B.evaluate(s => { localStorage.setItem('sandPavilionSave.v2', s); }, JSON.stringify(bs));
await B.reload({ waitUntil: 'networkidle2' }); await B.click('#startBtn'); await wait(800);
await yourShelf(B);
await B.click('#myLibOv .myShelfShare'); await wait(500);
const counts3 = await B.evaluate(() => [...document.querySelectorAll('#shareCounts .badge')].map(x => x.textContent));
ok('B sharing them on: 🌍 2 · 🤝 0 · 📋 2 until B declares them too', counts3.join() === '2,0,2', counts3.join());

ok('zero page errors', errs.length === 0, errs.join(' | '));
await b.close();
if (failed){ console.error(`✗ ${failed} failed`); process.exit(1); }
console.log('✓ a shelf travels: free goes free, declared goes hand to hand with its words, and stays declared');
