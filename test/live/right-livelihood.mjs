/* [RIGHT LIVELIHOOD] — a course, a ladder, and a mission that can hear it.
   ======================================================================
   The steward, 2026-09-05, on what the foundation actually is:

     "For me personally this is finding right livelihood in the eightfold path.
      I'm at this part of my journey where I'm trying to figure out how to merge
      my spiritual practice into daily life and into how I find my livelihood.
      This is something personal to me as well as something I want to set as a
      goal for other people — something they can use to set their intentions
      as."

   Right Livelihood is the FIFTH FOLD. Its stone has stood in the Keep since
   July, its reflection ladder has worked since then, and until today the only
   way to reach it was to walk up to it — so a course could not send anybody
   there, and the F mission's "Your livelihood, as it actually is today" was a
   question nothing could hear.

   WHAT THIS DRIVES, end to end, on a save that has graduated nothing:

     the starter shelf          -> the course is OFFERED, and pins nothing
     pin it                     -> Module 1 opens as a room with real prose
     ★ the folds have a door    -> reachable without walking, all eight
     the F mission's gap        -> says nothing is written, and offers the door
     write in the ladder        -> it keeps it
     ★ come back to F           -> it says so, WITHOUT counting or ticking
     ★ and a stranger can add   -> to what is missing, before anything

   `npm test` holds the standard the course meets, the eight fold ids, and that
   the rail shows no state. This holds what a person actually walks.

   Needs `npm run preview` on :4173. */
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
  defaultViewport: { width: 1150, height: 1050 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument(s => localStorage.setItem('sandPavilionSave.v2', s),
  JSON.stringify({ seenWelcome: true, aiConnections: [], courses: [], dailyTasks: [],
                   pos: { scene: 'keep', x: 8, y: 11 } }));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(1500);

const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2') || '{}'));
const text = id => p.evaluate(i => ((document.getElementById(i) || {}).textContent || '')
  .replace(/\s+/g, ' '), id);
async function clickText(t, sel) {
  const hit = await p.evaluate((tt, s) => {
    const pick = q => [...document.querySelectorAll(q)]
      .find(e => e.offsetParent !== null && e.textContent.replace(/\s+/g, ' ').includes(tt));
    const el = (s ? pick(s) : (pick('button, .btn') || pick('.card, label')));
    if (!el) return false;
    el.click(); return true;
  }, t, sel || '');
  await wait(430);
  return hit;
}

console.log('\n1 · ★ The eight folds are reachable without walking to a stone\n');
await p.evaluate(() => window.openEightfold());
await wait(500);
ok('the path opens at fold 1', /RIGHT VIEW/.test(await text('foldPanel')));
const rail = await p.evaluate(() => {
  const r = document.getElementById('foldRail');
  return r ? { n: r.querySelectorAll('button').length,
               marks: /✓|done/i.test(r.textContent) } : null;
});
ok('all eight are on the rail', !!rail && rail.n === 8, rail ? rail.n + '' : 'no rail');
/* ★ The one that matters. Every other rail here marks what is finished; doing
   that to the Noble Eightfold Path would make it an eight-item checklist. */
ok('★ and NOTHING on it is marked done — a fold never finishes',
   !!rail && rail.marks === false);
ok('any fold opens directly', await p.evaluate(() => { window.openFold('livelihood'); return true; }));
await wait(400);
ok('fold 5 is Right Livelihood', /RIGHT LIVELIHOOD/.test(await text('foldPanel')));
await p.screenshot({ path: 'test/live/_rl-1-fold.png' });

console.log('\n2 · The course is OFFERED, and pins nothing until you press\n');
/* ⚠ THE FRONT SCREEN, not the paste step. The exemplars moved there on
   2026-09-05: they had been under the paste box, after the fold, reading as a
   fallback for people who could not manage the real way in — and the strongest
   thing this panel can hand somebody who has never written a course is
   excellent work they can open. */
await p.evaluate(() => { window.openCourses(); window.openReceiveCourse(''); });
await wait(600);
const shelf = await text('coursePanel');
ok('it is on the starter shelf', /Right Livelihood/.test(shelf));
ok('it says nothing is pinned until you press', /Nothing is pinned until you press/i.test(shelf));
ok('★ and the save still has no courses', !((await save()).courses || []).length);

console.log('\n3 · Pinned, Module 1 opens as a room\n');
await clickText('Right Livelihood', '.card');
await wait(500);
await clickText('Pin it to the board');
await wait(900);
const room = await text('coursePanel');
ok('the course landed', /What you can actually do/.test(room));
ok('★ the module is a room, not a wall', /What this module is for/.test(room)
   && /theoretical minimum/i.test(room) && /Go through this first/.test(room));
ok('with real paragraphs in it', /could I do this for somebody tomorrow/i.test(room));
/* ⚠ Found by screenshot on the day this was written: mdLite did bold and not
   italics, so a cited title kept its asterisks — twice, once in the room and
   again in the checklist three inches below. */
ok('★ no author markup is left showing', !/\*[^*\n]{3,50}\*/.test(room),
   (room.match(/\*[^*\n]{3,50}\*/) || [''])[0]);
ok('it meets the standard it models', !/personal tracking/.test(room));

console.log('\n4 · ★ The F mission could not hear its own question, and now can\n');
await p.evaluate(() => { window.openMissions(); window.openMission('f-right-livelihood'); });
await wait(600);
let m = await text('missionsPanel');
ok('the livelihood gap is on the mission', /Your livelihood, as it actually is today/.test(m));
ok('★ it says nothing is written yet', /Nothing written here yet/.test(m));
ok('★ and offers the ladder rather than only stating the gap',
   /The Right Livelihood ladder/.test(m));

console.log('\n5 · Write in the ladder, and come back\n');
await p.evaluate(() => {
  const e = [...document.querySelectorAll('#missionsPanel button')]
    .find(x => /Right Livelihood ladder/.test(x.textContent));
  if (e) e.click();
});
await wait(700);
ok('the gap\'s door lands on fold 5', /RIGHT LIVELIHOOD/.test(await text('foldPanel')));
await p.evaluate(() => {
  document.getElementById('foldWhere').value = 'Freelance, thin months, and I have not looked at who pays.';
  document.getElementById('foldNext').value = 'Trace one week of where the money comes from.';
});
await clickText('Keep this reflection');
await wait(600);
const kept = ((((await save()).temple || {}).folds || {}).livelihood || []);
ok('★ the ladder kept it', kept.length === 1, JSON.stringify(kept[0] || {}).slice(0, 90));

await p.evaluate(() => { window.openMissions(); window.openMission('f-right-livelihood'); });
await wait(600);
m = await text('missionsPanel');
ok('★ F now says the question has been answered', /You have written here/.test(m));
ok('and names when, so it can be come back to', /last on \d{4}-\d{2}-\d{2}/.test(m));
/* ⚠ THE LADDER REFUSES TO SCORE ITSELF, so nothing may score it from outside.
   The steward's whole reason for the Path is that it corrects without
   self-hate; a tally of reflections would undo that from the Mission Board. */
ok('★★ and it does NOT count them, or tick anything',
   !/1 kept|1 reflection|\b1 of \b/.test(m) && !/✓ You have written/.test(m));
await p.evaluate(() => {
  const e = [...document.querySelectorAll('#missionsPanel .card')]
    .find(x => /actually is today/.test(x.textContent));
  if (e) e.scrollIntoView({ block: 'center' });
});
await wait(300);
await p.screenshot({ path: 'test/live/_rl-2-mission.png' });

console.log('\n6 · ★ A stranger can contribute on their first minute\n');
await p.evaluate(() => window.openMissions());
await wait(500);
const board = await text('missionsPanel');
ok('★ the board says adding to what is missing is open today',
   /Adding to what is missing is open to you today/.test(board));
ok('and says it needs nothing earned', /you do not have to have earned it/i.test(board));
const grad = ((await save()).tutorial || {}).graduated;
ok('★ all of that happened without graduating anything', !grad, 'graduated=' + JSON.stringify(grad));

console.log('\npage errors: ' + (errs.length ? errs.join(' | ') : 'none'));
if (errs.length) failed++;
console.log('screenshots -> test/live/_rl-1-fold.png, _rl-2-mission.png');
console.log(failed ? `\n✗ ${failed} failure(s)` : '\n✓ the fifth fold: a course, a ladder, and a mission that can hear it');
await b.close();
process.exit(failed ? 1 : 0);
