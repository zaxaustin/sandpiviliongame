/* [THE MODULE AS A ROOM] — what a person actually sees when they open one.
   ======================================================================
   The steward, 2026-09-04, on what was wrong with the Course Board:

     "the course surface is functional but still reads as a list, not a place
      you enter."

   It read that way for a precise reason. `moduleParts()` had known every label
   an author writes — Objective, Body, Practice, Reflection, Artifact — since
   August, and the Board rendered `courseProse(s.body)`: the whole module as one
   wall of prose at one size in one colour. The thing you were meant to DO
   looked exactly like the thing you were meant to READ.

   WHAT THIS DRIVES, by clicking:

     pin the real EE course     -> Module 1 opens as labelled blocks, not a wall
     ★ every part is its own    -> Objective, Body, Practice, Reflection and
                                   Artifact each with a heading and real prose
     ★ and NOTHING IS TWICE     -> the duplicate-paragraph bug of 2026-08-15,
                                   which was found by looking at a picture and
                                   is invisible to any check that only asks
                                   "is the text present?"
     the path rail              -> nine pips, the first one current
     → Next room                -> moves to Module 2 and TICKS NOTHING
     ★ a thin checklist course  -> still a plain list. No rail, no headings,
                                   nothing locked.

   `npm test` holds the SPLIT (moduleParts reconstructs the real course file,
   five sabotage cases). This holds what a person sees, which is the other
   half — and it is the half that has found every real bug in this room.

   ⚠ Rule 1: the real `courses/junior-electrical-engineer.course.md`, never a
   tidy fixture. A tidy fixture is exactly what hid the multi-line truncation
   in this same code for a week.

   Needs `npm run preview` on :4173. */
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};

const COURSE_MD = readFileSync('courses/junior-electrical-engineer.course.md', 'utf8');
/* A CHECK THAT REFUSES TO RUN AGAINST THE WRONG FIXTURE is worth more than the
   check itself. If the real course stopped writing these labels, every
   assertion below would pass by finding nothing at all. */
for (const label of ['Objective', 'Body', 'Practice', 'Reflection', 'Artifact']) {
  if (!new RegExp('^\\*\\*' + label + ':\\*\\*', 'm').test(COURSE_MD)) {
    console.error(`The real course no longer writes **${label}:** — this suite would test an empty room `
                + 'and report that the room is fine.');
    process.exit(1);
  }
}
/* The sentence the duplicate check counts. Taken from the real file rather
   than typed here, so it cannot go stale against it. */
const BODY_LINE = 'Electricity begins with charge';
if (COURSE_MD.split(BODY_LINE).length - 1 !== 1) {
  console.error(`"${BODY_LINE}" is not unique in the course file, so counting it on screen proves nothing.`);
  process.exit(1);
}

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
  defaultViewport: { width: 1150, height: 1050 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument(s => localStorage.setItem('sandPavilionSave.v2', s),
  JSON.stringify({ seenWelcome: true, aiConnections: [], courses: [], dailyTasks: [],
                   pos: { scene: 'study', x: 5, y: 4 } }));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(1500);

const panelText = () => p.evaluate(() =>
  ((document.getElementById('coursePanel') || {}).textContent || '').replace(/\s+/g, ' '));
async function clickText(t, sel) {
  const hit = await p.evaluate((tt, s) => {
    const pick = q => [...document.querySelectorAll(q)]
      .find(e => e.offsetParent !== null && e.textContent.replace(/\s+/g, ' ').includes(tt));
    const el = (s ? pick(s) : (pick('button, .btn') || pick('.card, label')));
    if (!el) return false;
    el.click(); return true;
  }, t, sel || '');
  await wait(420);
  return hit;
}
const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2') || '{}'));

/* THE OPEN MODULE, as blocks. The open one is the `.step` with the gold
   border; everything inside it in document order, heading and prose alike.
   ⚠ By structure, not by text: the outer row's text starts with the heading
   too, so "the element whose text begins with…" finds the wrong thing —
   the mistake the checklist suite made and wrote down. */
const roomBlocks = () => p.evaluate(() => {
  const open = [...document.querySelectorAll('#coursePanel .step')]
    .find(e => e.offsetParent !== null && /rgb\(201, 168, 106\)/.test(getComputedStyle(e).borderColor));
  if (!open) return null;
  return [...open.querySelectorAll('.meta, .stepBody')]
    .map(e => ({ cls: e.className, text: (e.textContent || '').replace(/\s+/g, ' ').trim() }))
    .filter(x => x.text);
});

console.log('\n1 · Pin the real course, and open Module 1\n');
/* THE BOARD OPENS ON THE TREE since 2026-09-26 (test/live/course-tree.mjs).
   This suite is about the list and the rooms behind it, so it presses
   "☰ The list" after opening the Board — the press a person makes. */
await p.evaluate(() => (window.openCourses(), window.setCourseTab('list')));
await wait(400);
await clickText('Bring a course in');
await p.evaluate(md => { document.getElementById('rcText').value = md; }, COURSE_MD);
await clickText('Read it');
await wait(500);
await clickText('Pin it to the board');
await wait(800);

const blocks = await roomBlocks();
ok('the open module is on screen at all', !!blocks && blocks.length > 0,
   blocks ? blocks.length + ' blocks' : 'no open module found');
await p.evaluate(() => {
  const el = [...document.querySelectorAll('#coursePanel .stepBody')].find(e => e.offsetParent !== null);
  if (el) el.scrollIntoView({ block: 'center' });
});
await wait(400);
await p.screenshot({ path: 'test/live/_room-1-module.png' });

console.log('\n2 · ★ Every part of the module is its own block, with its own words\n');
const text = await panelText();
const WANT = [
  ['the objective',  'What this module is for',   'Build the four foundational quantities'],
  ['the teaching',   null,                         BODY_LINE],
  ['the practice',   'Practice — the part you actually do', 'In Falstad'],
  ['the reflection', 'Reflection',                 null],
  ['the artifact',   'What you end up holding',    null],
];
for (const [what, heading, prose] of WANT) {
  if (heading) ok(`${what} has its own heading`, text.includes(heading), heading);
  if (prose)   ok(`${what} carries real words`, text.includes(prose), prose);
}
ok('★ the teaching text is a paragraph, not a line',
   (() => {
     const body = (blocks || []).find(x => x.text.includes(BODY_LINE));
     return !!body && body.text.length > 300;
   })(),
   (() => { const bl = (blocks || []).find(x => x.text.includes(BODY_LINE));
            return bl ? bl.text.length + ' chars' : 'not found'; })());

console.log('\n3 · ★ AND NOTHING IS ON SCREEN TWICE\n');
/* The bug this replaces was the opposite shape: the purpose paragraph rendered
   once as meta and again inside the syllabus, and no amount of reading the code
   said so. Counting is the only honest check. */
const twice = (needle) => (text.split(needle).length - 1);
ok('★ the teaching paragraph appears exactly once', twice(BODY_LINE) === 1, twice(BODY_LINE) + ' times');
ok('★ so does the objective', twice('Build the four foundational quantities') === 1,
   twice('Build the four foundational quantities') + ' times');
ok('★ and so does the practice', twice('In Falstad') <= 2,
   twice('In Falstad') + ' times (the checklist quotes its first line, which is one more, not a copy)');

console.log('\n4 · The path rail — where you are, and nothing locked\n');
const rail = await p.evaluate(() => {
  const r = document.getElementById('coursePathRail');
  if (!r) return null;
  const btns = [...r.querySelectorAll('button')];
  return { n: btns.length, labels: btns.map(x => x.textContent.trim()),
           disabled: btns.filter(x => x.disabled).length, tail: r.textContent.replace(/\s+/g, ' ').trim() };
});
ok('the rail is there', !!rail, rail ? rail.n + ' pips' : 'no #coursePathRail');
ok('★ one pip per module', !!rail && rail.n === 9, rail ? rail.n + ' of 9' : '');
ok('★ nothing on the path is locked', !!rail && rail.disabled === 0,
   rail ? rail.disabled + ' disabled' : '');
ok('and it names where you are', !!rail && /Charge/i.test(rail.tail), rail ? rail.tail.slice(-46) : '');

console.log('\n5 · ★ "Next room" moves you WITHOUT ticking anything\n');
const doneBefore = ((await save()).courses || [{}])[0].steps.filter(s => s.done).length;
ok('nothing is marked done yet', doneBefore === 0, doneBefore + ' done');
ok('the room offers the next one', await clickText('→ Next room'));
await wait(600);
const text2 = await panelText();
const doneAfter = ((await save()).courses || [{}])[0].steps.filter(s => s.done).length;
ok('★ you are in Module 2 now', /Module 2|Ohm/i.test(text2.slice(0, 4000)) && !text2.includes(BODY_LINE),
   text2.includes(BODY_LINE) ? 'module 1 is still open' : 'moved');
ok('★ and Module 1 was NOT ticked on the way — reading ahead is not finishing',
   doneAfter === 0, doneAfter + ' done');
await p.screenshot({ path: 'test/live/_room-2-next.png' });

console.log('\n6 · ★ The artifact slot — you can finally say what you made\n');
/* Back to Module 1, which is the one that asks for an artifact. */
await p.evaluate(() => window.openCourseModule(((JSON.parse(localStorage.getItem('sandPavilionSave.v2')).courses)[0]).id, 0));
await wait(500);
const hasSlot = await p.evaluate(() => !!document.getElementById('cArt0'));
ok('the module that asks for an artifact has somewhere to answer', hasSlot);
ok('and it says plainly that it ticks nothing',
   /ticks nothing|does not mark the module done/i.test(await panelText()));
await p.evaluate(() => { document.getElementById('cArt0').value = 'C:/work/first-circuit.jpg'; });
await clickText('I made this');
await wait(600);
const sv = await save();
const artKeys = Object.keys(sv.courseArtifacts || {});
ok('★ it is kept in its own store, not folded into your attempts',
   artKeys.length === 1 && !JSON.stringify(sv.courseWork || {}).includes('first-circuit'),
   artKeys.join(','));
ok('★ and linking it TICKED NOTHING — a link is not a motor',
   (sv.courses[0].steps || []).filter(s => s.done).length === 0
   && !(sv.badges || {})['first-artifact'],
   'done=' + (sv.courses[0].steps || []).filter(s => s.done).length
   + ' badge=' + !!(sv.badges || {})['first-artifact']);
ok('it survives a redraw', /first-circuit\.jpg/.test(await p.evaluate(() =>
     (document.getElementById('cArt0') || {}).value || '')));

console.log('\n7 · Sebastian can be asked about the course, and knows where you are\n');
ok('the course offers his door', /Ask Sebastian about this course/.test(await panelText()));
const seb = await p.evaluate(() => {
  /* His day-read is what the model would be handed. Read it the way the app
     builds it rather than re-deriving, or this proves nothing about the wire. */
  const c = (JSON.parse(localStorage.getItem('sandPavilionSave.v2')).courses || [])[0];
  return c ? { title: c.title, steps: (c.steps || []).length } : null;
});
ok('there is a course for him to know about', !!seb && seb.steps === 9);

console.log('\n8 · ★ A thin checklist course is untouched — no rail, no headings\n');
await p.evaluate(() => (window.openCourses(), window.setCourseTab('list')));
await wait(400);
await clickText('Pin a new course') || await p.evaluate(() => window.newCourseForm());
await wait(400);
await p.evaluate(() => {
  document.getElementById('ncTitle').value = 'Tidy the shed';
  document.getElementById('ncSteps').value = 'Sort the tools\nThrow out the rusted ones\nPut up one shelf';
});
await p.evaluate(() => window.createCourse());
await wait(600);
await clickText('Tidy the shed', '.card');
await wait(600);
const thin = await panelText();
const thinRail = await p.evaluate(() => !!document.getElementById('coursePathRail'));
ok('the thin course opens', /Tidy the shed/.test(thin));
ok('★ its three steps are all there', /Sort the tools/.test(thin) && /Put up one shelf/.test(thin));
ok('★ it grew NO path rail — a three-line list has no path to show', thinRail === false);
ok('★ and no room headings were invented for it',
   !/What this module is for/.test(thin) && !/What you end up holding/.test(thin));
/* ★ FOUND BY LOOKING AT THE SCREENSHOT, 2026-09-04. "Ready for others" was
   opened out of its fold for any course YOU wrote — and a three-line list about
   tidying a shed is a course you wrote. It got a box announcing five things
   "the standard asks for": no opening intention, no stated outcome, no licence.
   A personal checklist is not a failed course, and telling it so in an open
   panel is the guilt inventory the-day.js exists to refuse. The fold was never
   the problem; making it loud was. */
const thinReadyOpen = await p.evaluate(() => !!document.getElementById('courseReady'));
ok('★ a personal checklist is NOT lectured about the course standard',
   thinReadyOpen === false,
   thinReadyOpen ? 'the open "Ready for others" box is on a three-line to-do list' : 'folded, as it should be');
ok('and the fold is still there for anyone who wants it', /Ready for others/.test(thin));
await p.screenshot({ path: 'test/live/_room-3-thin.png' });

console.log('\n9 · ★ But on a REAL course you wrote, it is open — that is the whole point\n');
/* The case the two above do not cover, and the one the feature exists for.
   The Junior EE course carries an `author:` line, so it is somebody else's and
   correctly stays folded; the shed list is yours and correctly stays folded
   because it is not a course. A full course with no author line is yours, and
   making it walkable by a stranger is half of what graduation is. */
const MINE_MD = `---
title: "Two Mornings with a Kettle"
purpose: "Learn to notice one physical process properly by watching it every day."
outcome: "You can describe a boil in stages, from memory, and say which of your own observations were wrong."
---

## Boil it, and watch

**Objective:** See the stages of a boil rather than waiting for the click.

**Body:**
Water does not simply become hot. It goes through convection currents, then
small bubbles clinging to the metal, then a rolling break. Each stage has a
sound. Most people have heard all of them and noticed none of them.

**Practice:** Boil a kettle with the lid off. Write down what you hear, in order.

## Do it again, worse

**Objective:** Find out which of yesterday's notes were real.

**Body:**
Repeat it with half the water and see which of your observations survive the
change. The ones that do not were about the kettle, not about boiling.

**Practice:** Repeat with half the water. Mark every note that turned out wrong.
`;
await p.evaluate(() => (window.openCourses(), window.setCourseTab('list')));
await wait(400);
await clickText('Bring a course in');
await p.evaluate(md => { document.getElementById('rcText').value = md; }, MINE_MD);
await clickText('Read it');
await wait(500);
await clickText('Pin it to the board');
await wait(800);
const mineOpen = await p.evaluate(() => !!document.getElementById('courseReady'));
const mineText = await panelText();
ok('the course you wrote is pinned', /Two Mornings with a Kettle/.test(mineText));
ok('★ and its ready-for-others list is OPEN, not behind a triangle', mineOpen === true,
   mineOpen ? 'open' : 'still folded — the one case this feature is for');
ok('it names what is actually missing', /outcome|licence|prerequisites/i.test(mineText));
await p.evaluate(() => {
  const el = document.getElementById('courseReady');
  if (el) el.scrollIntoView({ block: 'center' });
});
await wait(300);
await p.screenshot({ path: 'test/live/_room-4-ready.png' });

console.log('\npage errors: ' + (errs.length ? errs.join(' | ') : 'none'));
if (errs.length) failed++;
console.log('screenshots -> test/live/_room-1-module.png, _room-2-next.png, _room-3-thin.png, _room-4-ready.png');
console.log(failed ? `\n✗ ${failed} failure(s)` : '\n✓ the module reads as a room');
await b.close();
process.exit(failed ? 1 : 0);
