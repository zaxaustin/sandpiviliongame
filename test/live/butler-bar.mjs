/* SEBASTIAN, AT A WORD — the bar, driven in the real build (ROADMAP step 4).
   Needs `npm run preview` (dist/ on :4173).

   THE SAVE HAS NO AI CONNECTION AT ALL. That is the point of slice 1: the
   five commands are understood by data/intents.js, so the bar must work the
   same on a terrible local model or on none.

   What a person does, and what must be true after:
     1. a reminder you set fires while a panel is open
     2. ` opens the bar OVER an open panel; Esc leaves the panel exactly as it was
     3. the empty bar reads today's plan
     4. typing shows what he understood and writes nothing; Enter → a card,
        still nothing; [Do it] writes; the ledger's [Undo] takes it out
     5. [Always] grants ONE kind: the next reminder needs no card, a note
        still does; "Ask me first" takes it back
     6. "open the library" moves only on Enter
     7. "fix: …" is a note tagged friction, stamped with where you were
     8. you edited it since → Undo shows both versions and asks
   Set SHOTS=<dir> to keep the pictures (rule 2: then read them). */
import puppeteer from 'file:///C:/Users/resto/Desktop/projects/sand%20pavilion%20game/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { readFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const BOOK = readFileSync(new URL('../fixtures/chapters/numerals-discourses.txt', import.meta.url), 'utf8');

const d = new Date();
const TODAY = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const past = new Date(d.getTime() - 60e3);
const ONE_MIN_AGO = String(past.getHours()).padStart(2, '0') + ':' + String(past.getMinutes()).padStart(2, '0');

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify({ seenWelcome: true, aiConnections: [],          // ← NO MODEL
    personalLibrary: [{ slug: 'personal-discourses', title: 'Numerical Discourses', tradition: 'Personal', personal: true,
      license: '', added: '2026-08-03', category: 'personal', attribution: '', doc: { summary: '', sections: [], fullText: { text: BOOK } } }],
    calendar: [{ id: 1, date: TODAY, start: ONE_MIN_AGO, end: '', title: 'Drink some water', note: '', remind: true },
               ...(ONE_MIN_AGO > '00:05' ? [] : [])] }));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });

const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const out = () => p.evaluate(() => document.getElementById('butlerOut').innerText);
const barOpen = () => p.evaluate(() => document.getElementById('butlerBar').classList.contains('show'));
const type = async (t) => {
  await p.evaluate(() => { const i = document.getElementById('butlerInput'); i.value = ''; });
  await p.type('#butlerInput', t);
  await wait(120);
};
const press = async (k) => { await p.keyboard.press(k); await wait(250); };
const shot = async (n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/bar-' + n + '.png' }); };

/* start, and open a panel in the SAME breath, so the first reminder sweep
   happens with a panel already open */
await p.evaluate(() => { document.getElementById('startBtn').click(); window.openNotesLog(); });

console.log('\n1 · a reminder reaches you while a panel is open\n');
let pinged = false;
for (let i = 0; i < 20 && !pinged; i++) { await wait(250); pinged = await p.evaluate(() => document.getElementById('butlerPing').classList.contains('show')); }
ok('the ping shows while Your Notes is open', pinged, await p.evaluate(() => document.getElementById('butlerPingText').innerText));
ok('…and the panel is still open underneath', await p.evaluate(() => getComputedStyle(document.getElementById('notesLogOv')).display !== 'none'));
await shot('1-ping');
await p.evaluate(() => window.dismissButlerPing());

console.log('\n2 · ` opens the bar over the open panel; Esc leaves it as it was\n');
const before = await p.evaluate(() => document.getElementById('notesLogPanel').innerHTML.length);
await p.focus('body').catch(() => {});
await p.evaluate(() => document.activeElement && document.activeElement.blur());
await press('`');
ok('the backtick opens the bar', await barOpen());
ok('the input has focus', await p.evaluate(() => document.activeElement && document.activeElement.id === 'butlerInput'));
console.log('\n3 · the empty bar reads today\n');
const day = await out();
ok('the empty bar shows today\'s calendar', /Drink some water/.test(day), day.split('\n').slice(0, 3).join(' | '));
ok('and says it works with no AI', /works with no AI/.test(day));
await shot('2-empty');
await press('Escape');
ok('Esc closes the bar', !(await barOpen()));
ok('the panel underneath is exactly as it was', await p.evaluate((n) =>
  getComputedStyle(document.getElementById('notesLogOv')).display !== 'none' && document.getElementById('notesLogPanel').innerHTML.length === n, before));
await p.evaluate(() => window.closeUI());

console.log('\n4 · a reminder: understood, carded, written, undone\n');
await p.evaluate(() => window.openButlerBar());
const n0 = (await save()).calendar.length;
await type('remind me at 4pm to stretch');
const prev = await out();
ok('typing shows what he understood', /Remind you: “Stretch” · (today|tomorrow) 16:00/.test(prev), prev.split('\n')[0]);
ok('typing writes nothing', (await save()).calendar.length === n0);
await shot('3-typing');
await press('Enter');
ok('Enter shows a card, because no permission is given', await p.evaluate(() => !!document.getElementById('bbDo')));
ok('the card has written nothing', (await save()).calendar.length === n0);
await shot('4-card');
await press('Enter');                                   // Enter on the card = Do it
let s = await save();
const made = s.calendar.find(e => e.title === 'Stretch');
ok('[Do it] writes a belled reminder at 16:00', made && made.start === '16:00' && made.remind === true);
ok('"Done" says what was done', /Done — Remind you: “Stretch”/.test(await out()));
ok('the ledger has it, with your words and its undo', s.butlerLog[0] && s.butlerLog[0].words === 'remind me at 4pm to stretch' && !!s.butlerLog[0].revert);
await shot('5-done');
await p.evaluate(() => window.butlerShowLedger(true));
await wait(150);
await shot('6-ledger');
await p.evaluate(() => document.querySelector('#butlerOut .bbLedgerRow button').click());
await wait(200);
s = await save();
ok('Undo in the ledger takes the reminder out', !s.calendar.some(e => e.title === 'Stretch'));
ok('the undo is its own entry; the history is not rewritten', s.butlerLog[0].kind === 'undo' && s.butlerLog[1].undone > 0);

console.log('\n5 · [Always] grants one kind, and only that kind\n');
await p.evaluate(() => window.butlerShowLedger(false));
await type('remind me at 5pm to walk');
await press('Enter');
await p.evaluate(() => document.getElementById('bbAlways').click());
await wait(200);
s = await save();
ok('[Always] writes this one', s.calendar.some(e => e.title === 'Walk'));
ok('and stores exactly one permission', s.settings.sebPermissions.remind === true
  && Object.values(s.settings.sebPermissions).filter(v => v === true).length === 1, JSON.stringify(s.settings.sebPermissions));
await type('remind me at 6pm to read');
await press('Enter');
ok('the next reminder is written with no card', (await save()).calendar.some(e => e.title === 'Read') && !(await p.evaluate(() => !!document.getElementById('bbDo'))));
await type('todo: buy milk');
await press('Enter');
ok('a to-do still asks (reminders do not imply to-dos)', await p.evaluate(() => !!document.getElementById('bbDo')));
await press('Escape');
await p.evaluate(() => window.revokeButlerPermission('remind'));
await type('remind me at 7pm to stop');
await press('Enter');
ok('"Ask me first" takes it back: the card returns', await p.evaluate(() => !!document.getElementById('bbDo')));
ok('…and nothing was written', !(await save()).calendar.some(e => e.title === 'Stop'));
await press('Escape');

console.log('\n6 · opening a room moves only on Enter\n');
await type('open the library');
/* the shelf's real id, asserted to EXIST first: a first draft looked for
   'myLibraryOv', which is not there, so "not shown" could never fail */
ok('Your Shelf exists to be checked (#myLibOv)', await p.evaluate(() => !!document.getElementById('myLibOv')));
ok('typing it does not move you', await p.evaluate(() => getComputedStyle(document.getElementById('myLibOv')).display === 'none'));
ok('it says where it would go', /Open .*Your Shelf/.test(await out()));
await press('Enter');
ok('Enter closes the bar', !(await barOpen()));
const where = await p.evaluate(() => [...document.querySelectorAll('.overlay')].filter(o => getComputedStyle(o).display !== 'none').map(o => o.id));
ok('and the one open panel is Your Shelf', where.length === 1 && where[0] === 'myLibOv', JSON.stringify(where));
await shot('7-shelf');
await p.evaluate(() => window.closeUI());

console.log('\n7 · friction in one breath\n');
await p.evaluate(() => window.openCalendar());
await p.evaluate(() => window.openButlerBar());
await type('fix: the reader lost my page');
await press('Enter');
await press('Enter');
s = await save();
ok('a note, tagged friction', s.notes[0] && s.notes[0].tags && s.notes[0].tags[0] === 'friction', JSON.stringify(s.notes[0] && s.notes[0].tags));
ok('titled with your words', s.notes[0].title === 'The reader lost my page');
ok('stamped with where you were and when', /friction, noted in the calendar panel at \d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s.notes[0].body), s.notes[0].body.split('\n').pop());
ok('and it is yours, not his', s.notes[0].by && s.notes[0].by.who === 'you');

/* …and it leaves only on a press, as one markdown file (the positive loop) */
await press('Escape');
await p.evaluate(() => window.closeUI());
await p.evaluate(() => window.openNotesLog());
await wait(250);
const exportLabel = await p.evaluate(() => (document.getElementById('exportFrictionBtn') || {}).textContent || '');
ok('Your Notes offers "📤 Export friction (1)"', /Export friction \(1\)/.test(exportLabel), exportLabel);
{
  const { mkdtempSync, readdirSync: ls, readFileSync: rd } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'sp-friction-'));
  const cdp = await p.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  await p.evaluate(() => document.getElementById('exportFrictionBtn').click());
  let files = [];
  for (let i = 0; i < 20 && !files.some(f => f.endsWith('.md')); i++) { await wait(200); files = ls(dir); }
  const f = files.find(x => /^friction-\d{4}-\d{2}-\d{2}\.md$/.test(x));
  ok('the press writes friction-<date>.md', !!f, JSON.stringify(files));
  const md = f ? rd(join(dir, f), 'utf8') : '';
  ok('holding the note, where it happened, and nothing else', /## The reader lost my page/.test(md) && /noted in the calendar panel/.test(md) && !/Untitled note/.test(md));
}
await p.evaluate(() => window.closeUI());
await p.evaluate(() => window.openCalendar());
await p.evaluate(() => window.openButlerBar());

console.log('\n8 · you changed it since → both versions, and it asks\n');
const nid = s.notes[0].id;
await p.evaluate((id) => window.updateNoteField(id, 'body', 'I rewrote this by hand'), nid);
await p.evaluate(() => window.butlerShowLedger(true));
await wait(150);
await p.evaluate(() => document.querySelector('#butlerOut .bbLedgerRow button').click());
await wait(200);
const c = await out();
ok('Undo shows that you changed it, and both versions', /You changed this/.test(c) && /I rewrote this by hand/.test(c), c.split('\n').slice(0, 3).join(' | '));
await shot('8-conflict');
await p.evaluate(() => document.getElementById('bbKeep').click());
await wait(150);
/* the note editor AUTOSAVES 600 ms after a keystroke (updateNoteField), and
   [Keep it] writes nothing, so wait for the autosave before reading the save.
   The first run read it at ~500 ms and failed one time in two. */
let kept = false;
for (let i = 0; i < 12 && !kept; i++) { await wait(200); kept = (await save()).notes.some(n => n.id === nid && /rewrote/.test(n.body)); }
ok('[Keep it] keeps your version', kept);
ok('…and the note Sebastian made is still there', (await save()).notes.some(n => n.id === nid));

console.log('\n9 · "how\'s my week" — the mirror, read aloud, with no model\n');
await p.evaluate(() => window.openButlerBar());
await wait(200);
await type("how's my week");
await press('Enter');
const wk = await out();
ok('★ it answers in place: this week, from your calendar and your answers', /This week, .* as your calendar and your answers have it/i.test(wk), wk.split('\n')[0]);
ok('it says what is on today, plainly', /on the calendar today/.test(wk), wk.split('\n').slice(1, 3).join(' | '));
ok('★ no score, no rate, no judging word', !/\bscores? \d|%|per (day|week)|\bshould\b|well done|behind|\bfail/i.test(wk.replace('No score,', '')), wk);
ok('it ends on the door to the whole of it', await p.evaluate(() => !!document.getElementById('bbWeekRoom')));
await shot('9-week');
await p.evaluate(() => document.getElementById('bbWeekRoom').click());
await wait(400);
ok('★ the press opens 📜 Your track record, and the bar steps aside', await p.evaluate(() =>
  getComputedStyle(document.getElementById('trackRecordOv')).display !== 'none' && !document.getElementById('butlerBar').classList.contains('show')));
ok('…and its This week section is there', await p.evaluate(() => /This week,/i.test(document.getElementById('trackRecordPanel').innerText)));

console.log('\n10 · a phrase he does not know, with NO model (S6)\n');
/* The scout typed one and the bar opened Sebastian's full chat, which sent it
   and said "the connection flickered". A door onto a failure. */
await p.evaluate(() => window.closeUI());
await p.evaluate(() => window.openButlerBar()); await wait(200);
await type('what is the meaning of a quiet life');
ok('the reading says what Enter will really do, before you press it', /needs an AI to answer in words, and none is connected/.test(await out()), (await out()).split('\n')[0]);
await press('Enter');
const chatOpen = () => p.evaluate(() => { const c = document.getElementById('chatOv'); return !!c && getComputedStyle(c).display !== 'none' && c.classList.contains('open'); });
ok('★ Enter does NOT open a chat that cannot answer', !(await chatOpen()) && await barOpen());
ok('the bar says so, in place, with your words', await p.evaluate(() => !!document.getElementById('bbNoModel')) && /meaning of a quiet life/.test(await out()), (await out()).split('\n')[0]);
ok('and shows what it CAN do with no AI, each one pressable', await p.evaluate(() => document.querySelectorAll('#butlerOut .bbEx').length >= 3));
ok('with one press toward an AI', await p.evaluate(() => !!document.getElementById('bbConnect')));
await shot('10-no-model');
await p.evaluate(() => document.querySelector('#butlerOut .bbEx').click()); await wait(200);
ok('pressing an example puts it in the box, ready', (await p.evaluate(() => document.getElementById('butlerInput').value)).length > 3);
await press('Escape');

ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ Sebastian, at a word: five commands, no model, real undo, narrow permissions');
process.exit(failed ? 1 : 0);
