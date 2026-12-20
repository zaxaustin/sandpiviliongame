/* 📜 YOUR TRACK RECORD — the room, by mouse (slice B2, 2026-12-20).
   Needs `npm run preview` (dist/ on :4173). NO AI connection in the save.

   test/systems/track-record.mjs holds every judgement (read≠understood,
   ticked≠finished, the model's words are the model's, a correction is a
   credit, no score). This holds what a PERSON meets: found from the ☰ menu,
   their direction kept only on a press, every line a door that goes where it
   says, nothing that grades them, and an honest page when there is nothing yet.

   Rule 1: the player's books (Walden and Emma from _books.mjs) and a real
   course file through the real parser. SHOTS=<dir> writes the pictures; they
   are read (rule 2). */
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
import { inlineBook, A_BOOK } from './_books.mjs';
import { parseCourse, courseFromLesson } from '../../src/game/data/course-format.js';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || 'test/live';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---- the save: a person three weeks into one book ---- */
const ee = courseFromLesson(parseCourse(readFileSync('courses/junior-electrical-engineer.course.md', 'utf8')).lesson,
  { id: 7002, today: '2026-12-01' });
const walden = { id: 7001, title: 'Walden, slowly', track: 'Nature writing', level: 101, begun: '2026-12-01',
  archived: false, category: 'personal', due: null, steps: [
    { title: 'Where I lived', reading: 'Walden', bookSlug: A_BOOK, done: true,
      body: '**Practice:** Write one page on where you live, and what you live for.' },
    { title: 'Reading', done: false, body: '**Practice:** Read for an hour with the phone in another room.' }] };
const EMMA = 'personal-emma';
/* THIS WEEK (B3, 2026-12-21): two 🎯 blocks in the small hours of the REAL
   today (so they have ended unless this runs before 00:20), one answered and
   one not, and a planner day with a block rested by choice. */
const now0 = new Date();
const TODAY = now0.getFullYear() + '-' + String(now0.getMonth() + 1).padStart(2, '0') + '-' + String(now0.getDate()).padStart(2, '0');
const SAVE = {
  seenWelcome: true, aiConnections: [], pos: { scene: 'study', x: 5, y: 4 },
  personalLibrary: [inlineBook(), inlineBook(EMMA, 'Emma')],
  courses: [walden, ee],
  read: { [A_BOOK]: '2026-12-02', [EMMA]: '2026-12-10' },
  bookNotes: { [A_BOOK]: [
    { ts: '2026-12-03', text: 'He went to front only the essential facts.', by: { who: 'you', user: 'user 1' } },
    { ts: '2026-12-17', text: '"Deliberately" is the word doing the work.', by: { who: 'you', user: 'user 1' } },
    { ts: '2026-12-18', text: '✨ Summary (AI)\nThoreau lived simply by a pond.', by: { who: 'ai', user: 'user 1', model: 'llama3.1:8b' } }] },
  courseWork: { 7001: { 0: [{ at: '2026-12-04', text: 'A page on the flat.' }], 1: [{ at: '2026-12-05', text: 'An hour, phone in the hall.' }] } },
  hall: { investigations: [], experiments: [], dissections: [], builds: [
    { id: 'b1', name: 'Universal remote', goal: 'one remote for the room', created: '2026-12-01', entries: [
      { id: 'e1', stage: 'IR LED straight off the pin', predicted: 'it will reach across the room', why: '',
        opened: '2026-12-06', did: 'tried it', measured: 'about a metre', outcome: 'failed', next: 'add a transistor driver', closed: '2026-12-07' }] }] },
  notes: [{ id: 'n1', title: 'What I want the remote for', body: 'One thing to turn off everything at night.', created: '2026-12-08' }],
  calendar: [
    { id: 901, date: TODAY, start: '00:00', end: '00:10', title: 'Nature writing hour', note: '', remind: false, watch: true, kept: 'kept' },
    { id: 902, date: TODAY, start: '00:10', end: '00:20', title: 'Inbox sweep', note: '', remind: false, watch: true } ],
  planner: { [TODAY]: { intention: '', ember: '', sparks: [],
    blocks: [{ name: 'Morning Sit', state: 'tended' }, { name: 'Midday Rest', state: 'rested' }] } },
};

async function boot(save) {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 900 } });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
    JSON.stringify(save));
  await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
  await p.click('#startBtn');
  await wait(1200);
  return { b, p, errs };
}
const ovOpen = (p, id) => p.evaluate(i => { const e = document.getElementById(i); return !!e && getComputedStyle(e).display !== 'none'; }, id);
const panel = p => p.evaluate(() => (document.getElementById('trackRecordPanel') || {}).innerText || '');
const clickText = (p, sel, re) => p.evaluate((s, src) => {
  const r = new RegExp(src, 'i'); const e = [...document.querySelectorAll(s)].find(x => r.test(x.textContent) && x.offsetParent);
  if (e) e.click(); return !!e;
}, sel, re.source);
const save = p => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2') || '{}'));
async function openFromMenu(p) {
  await p.click('#menuBtn'); await wait(300);
  /* THE BASELINE IS TAKEN HERE, after the game has saved once. At boot the
     storage still holds the raw seed, and the first persist writes the
     migrated shape a moment later — comparing against the seed blamed the
     room for a migration (the first run of this suite did exactly that). */
  const before = await save(p);
  const where = await p.evaluate(() => {
    let cur = '';
    for (const e of document.querySelectorAll('#menuPanel .menuSection, #menuPanel .menuItem')) {
      if (e.classList.contains('menuSection')) cur = e.textContent.trim();
      else if (/Your track record/.test(e.textContent)) return cur;
    }
    return null;
  });
  const hit = await clickText(p, '#menuPanel .menuItem', /Your track record/);
  await wait(500);
  return { where, hit, before };
}

const { b, p, errs } = await boot(SAVE);

console.log('\n1 · Found where a person looks: the ☰ menu, under Your day\n');
const { where, hit, before } = await openFromMenu(p);
ok('the menu has "📜 Your track record"', hit);
ok('…in the Your day section', /your day/i.test(where || ''), where);
ok('★ the room opens', await ovOpen(p, 'trackRecordOv'));
const afterOpen = await save(p);
const changed = Object.keys({ ...before, ...afterOpen }).filter(k => k !== 'pos' && JSON.stringify(before[k]) !== JSON.stringify(afterOpen[k]));
ok('★ OPENING IT WROTE NOTHING to the save', changed.length === 0 && !afterOpen.settings.direction, changed.join(', '));
let text = await panel(p);
await p.screenshot({ path: SHOTS + '/_tr-1-top.png' });

console.log('\n2 · A mirror, not a judge\n');
ok('it says what it is', /A mirror, not a judge/.test(text));
/* The intro is excluded: it is the one place the word is allowed, saying
   "nothing here is a score". Everything below it is held to the rule. */
const body = await p.evaluate(() => { const c = document.getElementById('trackRecordPanel').cloneNode(true);
  c.querySelector('.trIntro')?.remove(); document.body.appendChild(c); const t = c.innerText; c.remove(); return t; });
ok('the intro is the one excluded paragraph (the check reads the rest)', body.length > 400 && !/A mirror, not a judge/.test(body));
const judging = body.match(/\bscores?\b|\bpoints?\b|%|\bstreak|\b\d+ of \d+\b|\brank\b|\bgrade\b|per (day|week)|\bfail(ed|ure)?\b/i);
ok('★ no score, no tally, no rate, no "x of y", no "failed" anywhere on the page', !judging, judging && judging[0]);
ok('no red in the room', !(await p.evaluate(() => [...document.querySelectorAll('#trackRecordPanel *')]
  .some(e => /rgb\(2[0-5]\d, (\d|[1-9]\d), (\d|[1-9]\d)\)/.test(getComputedStyle(e).color)))));

console.log('\n3 · Your direction: yours, and kept only on a press\n');
ok('it asks for one sentence, in your own words', /One sentence, in your own words/.test(text));
const SENTENCE = 'Build a butler anyone can run at home, and learn the electronics to do it.';
await p.type('#trDirection', SENTENCE);
await wait(150);
ok('typing alone keeps nothing', !(await save(p)).settings.direction);
ok('[Keep it] is a button', await clickText(p, '#trackRecordPanel button', /^Keep it$/));
await wait(300);
let s1 = await save(p);
ok('★ the press kept your words, exactly', s1.settings.direction === SENTENCE, s1.settings.direction);
text = await panel(p);
ok('the sentence sits at the top, as you wrote it', text.includes('“' + SENTENCE + '”'));
ok('and it says so', /Kept\./.test(text));
ok('it went in your log, as yours', (s1.activityLog || []).some(a => /Wrote your direction/.test(a.text || '')));

console.log('\n4 · Where you are on the way — NEXT, never a count\n');
ok('the walk says the next thing', /The next thing is/.test(text) || /What is left is the honest part/.test(text), text.match(/(The next thing is[^\n]*)/)?.[1]);
ok('with a door onto the walk', /The walk — see where you are/.test(text));
ok('no stage number', !/stage \d|\bstage [ivx]+\b/i.test(text));

console.log('\n5 · By subject, from the player\'s own work\n');
ok('★ Walden is understood: two notes in your own words, with the dates (slow, shown)',
  /Walden — 2 notes in your own words, 3 Dec 2026 to 17 Dec 2026/.test(text), text.match(/Walden —[^\n]*/)?.[0]);
ok('★ the model\'s note did not count (2, not 3), and it is shown as the model\'s',
  /1 note the model wrote in Walden/.test(text));
ok('★ both modules finished by their evidence, so the next honest step is a 201',
  /Where I lived/.test(text) && /so a 201 is the next honest step/.test(text));
ok('the real EE course, pinned but not walked: "walk it first"', /Walk "Junior Electrical Engineer[^"]*" \(201\) with its evidence first/.test(text),
  text.match(/Walk "[^\n]*/)?.[0]);
ok('★ Emma, read with no note of yours, is "read, not yet understood" — not understood',
  /Read, not yet understood\s*\n?\s*Emma/i.test(text));
ok('the Bench correction is the high line: your guess, and what happened',
  /you predicted "it will reach across the room", and it did not work\. Next: add a transistor driver/.test(text));
ok('the build and your note are things you made', /Universal remote/.test(text) && /What I want the remote for/.test(text));
ok('it says what it cannot see', /What this record cannot see/i.test(text) && /name no book/.test(text));
await p.evaluate(() => document.querySelector('#trackRecordPanel .trSubject')?.scrollIntoView({ block: 'start' }));
await wait(300);
await p.screenshot({ path: SHOTS + '/_tr-2-subjects.png' });

console.log('\n1b · This week: your answers, by name, and resting is a choice\n');
{
  const t = await panel(p);
  ok('★ there is a "This week" section', /This week, \w{3} \d+ \w{3} – \w{3} \d+ \w{3}/i.test(t), (t.match(/This week[^\n]*/i) || [''])[0]);
  ok('the block you answered is under "Kept it", by name', /Kept it\s*\n\s*Nature writing hour/i.test(t));
  ok('★ the one you did not answer is "No answer yet", never "Not today"', /No answer yet\s*\n\s*Inbox sweep/i.test(t) && !/Not today/i.test(t));
  ok('★ the rested block is named as rested BY CHOICE, and nowhere near an answer', /rested, by choice: Midday Rest/.test(t));
  ok('time toward your subject, with the word that matched', /Toward Nature writing: 10 min/i.test(t) && /matched “Nature writing”/.test(t));
  const weekDoor = await p.evaluate(() => [...document.querySelectorAll('#trackRecordPanel .trDoor')].findIndex(b => /Inbox sweep/.test(b.textContent)));
  ok('the unanswered block is a door', weekDoor >= 0);
  await p.evaluate(i => document.querySelectorAll('#trackRecordPanel .trDoor')[i].click(), weekDoor);
  await wait(400);
  ok('★ pressing it opens the calendar on that day', await ovOpen(p, 'calendarOv')
    && await p.evaluate(() => /Inbox sweep/.test((document.getElementById('calendarOv') || {}).innerText || '')));
  await p.evaluate(() => window.closeUI()); await wait(200);
  await p.evaluate(() => window.openTrackRecord()); await wait(300);
}
/* ⚠ THE PANEL IS NOT THE SCROLLER (module-checklist.mjs's gotcha, met again:
   the first run's "bottom" shot was the middle one twice). Scroll the last
   line into view and let the browser find the scroller. */
await p.evaluate(() => document.getElementById('trMsg')?.scrollIntoView({ block: 'end' }));
await wait(300);
await p.screenshot({ path: SHOTS + '/_tr-3-bottom.png' });

console.log('\n6 · Every line is a door, and it goes where it says\n');
const doors = await p.evaluate(() => document.querySelectorAll('#trackRecordPanel [onclick^="trackRecordGo("]').length);
ok('the lines are doors', doors >= 8, doors + ' doors');
ok('★ pressing "Walden" opens Walden in the Reader',
  await p.evaluate(() => { const e = [...document.querySelectorAll('#trackRecordPanel .trDoor')].find(x => x.textContent.trim() === 'Walden'); if (e) e.click(); return !!e; }));
await wait(700);
ok('the Reader is open', await ovOpen(p, 'readerOv'));
ok('…on Walden', await p.evaluate(() => /Walden/.test((document.getElementById('readerOv') || {}).innerText || '')));
ok('and the record closed behind it', !(await ovOpen(p, 'trackRecordOv')));
await p.keyboard.press('Escape'); await wait(250);
await p.keyboard.press('Escape'); await wait(250);
await openFromMenu(p);
ok('★ pressing the course\'s next step opens the course it names',
  await p.evaluate(() => { const e = [...document.querySelectorAll('#trackRecordPanel .trSubject')].find(x => /Electrical/.test(x.textContent));
    const btn = e && e.querySelector('.trNext button'); if (btn) btn.click(); return !!btn; }));
await wait(700);
ok('the Course Board is open on that course', await p.evaluate(() => /Junior Electrical Engineer/.test((document.getElementById('coursePanel') || {}).innerText || '')));

console.log('\n7 · Changing your mind about the sentence\n');
await p.keyboard.press('Escape'); await wait(250);
await p.keyboard.press('Escape'); await wait(250);
await openFromMenu(p);
ok('the sentence is still there after leaving and coming back', (await panel(p)).includes(SENTENCE));
ok('"change it" opens it for editing', await clickText(p, '#trackRecordPanel button', /change it/));
await wait(200);
ok('…with your words in the box, not a blank', await p.evaluate(s => document.getElementById('trDirection')?.value === s, SENTENCE));
await p.evaluate(() => { document.getElementById('trDirection').value = ''; });
await clickText(p, '#trackRecordPanel button', /^Keep it$/); await wait(300);
ok('an empty box clears it — and SAYS so', !(await save(p)).settings.direction && /Cleared\./.test(await panel(p)));
console.log('\n8 · B4: the next honest step, taken into today with one press\n');
{
  await p.evaluate(() => window.openTrackRecord()); await wait(300);
  const before = (await save(p)).dailyTasks || [];
  ok('no task for today yet', !before.some(t => t && !t.closed));
  ok('★ "Take it into today" sits on the course still being walked', await clickText(p, '#trackRecordPanel .trNext button', /Take it into today/));
  await wait(400);
  const s2 = await save(p);
  const task = (s2.dailyTasks || []).find(t => t && t.source && t.source.ref === '7002:0');
  ok('★ the press made today\'s task from the FIRST module its evidence does not meet', !!task, JSON.stringify((s2.dailyTasks || []).map(t => t.source)));
  ok('…down the same road as the Course Board (its source, its steps with doors)', task && task.source.kind === 'course' && (task.steps || []).length > 0 && task.steps.every(st => st.text && st.where));
  ok('★ it says where it went, IN THE CARD you pressed, and that card is on screen', await p.evaluate(() => {
    const m = document.querySelector('#trackRecordPanel .trNext .trTakeMsg');
    if (!m || !/Taken into today/.test(m.textContent)) return false;
    const r = m.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight;
  }));
  ok('★ and it did not move you: the record is still open', await ovOpen(p, 'trackRecordOv') && !(await ovOpen(p, 'dailyTasksOv')));
  await p.screenshot({ path: SHOTS + '/_tr-5-take.png' });
  await clickText(p, '#trackRecordPanel .trNext button', /Take it into today/);
  await wait(300);
  ok('a second press makes no copy, and says why', ((await save(p)).dailyTasks || []).filter(t => t && t.source && t.source.ref === '7002:0').length === 1
    && await p.evaluate(() => /already today's work/.test(document.querySelector('#trackRecordPanel .trTakeMsg')?.textContent || '')), (await panel(p)).match(/This module[^\n]*/)?.[0]);
  await p.evaluate(() => window.closeUI()); await wait(150);
  await p.evaluate(() => window.openDailyTasks()); await wait(300);
  ok('★ it is on the Tasks board, by its module\'s name', task && await p.evaluate(t => (document.getElementById('dailyTasksOv') || {}).innerText.includes(t), task.title));
}

ok('zero page errors', errs.length === 0, errs.join(' | '));
await b.close();

console.log('\n8 · A new visitor: one book on the shelf, nothing done yet\n');
{
  const r = await boot({ seenWelcome: true, aiConnections: [], pos: { scene: 'study', x: 5, y: 4 }, personalLibrary: [inlineBook()] });
  await openFromMenu(r.p);
  const t = await panel(r.p);
  ok('★ an honest start, not a blank page', /Nothing here yet — and that is an honest start/.test(t));
  ok('with doors to where it fills from', /The Library/.test(t) && /The Course Board/.test(t) && /The Lab/.test(t));
  ok('no subjects invented', !/By subject/.test(t));
  await r.p.screenshot({ path: SHOTS + '/_tr-4-empty.png' });
  ok('the Library door opens the Library', await r.p.evaluate(() => { const e = [...document.querySelectorAll('#trackRecordPanel button')].find(x => /The Library/.test(x.textContent)); if (e) e.click(); return !!e; }));
  await wait(500);
  ok('…and the record closed behind it', !(await ovOpen(r.p, 'trackRecordOv')));
  ok('zero page errors (new visitor)', r.errs.length === 0, r.errs.join(' | '));
  await r.b.close();
}

console.log(failed ? `\n✗ ${failed} failure(s)` : '\n✓ the track record: found, yours, a mirror, every line a door');
process.exit(failed ? 1 : 0);
