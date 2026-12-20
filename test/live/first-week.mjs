/* [THE FIRST WEEK] — an empty board offers, and never sets.
   ======================================================================
   Steward direction, 2026-09-04: if Today is empty on a new save, offer a few
   optional first-week habits — bring a book, leave a note, take one course
   step — plus one personal thing the person writes themselves.

   THE WHOLE DESIGN IS IN WHAT IT DOES NOT DO. It fills the form; it does not
   create a task. The press that creates a day's work is the same one that has
   created every day's work since this board was built, and the last slot is
   left EMPTY on purpose, because the personal habit is the person's to name.

   It also proves the OTHER half of "findable", which was the real bug: Today's
   Tasks sat in the pause menu under **What you are carrying** — the backpack
   section, below Inventory and Steward Review — while ☀ Today sat in a
   different section entirely, and neither of the two surfaces called Today
   mentioned the other anywhere.

   WHAT THIS DRIVES, by clicking:

     open an empty board        -> the offer is there, and says nothing is set
     ★ press it                 -> THE FORM FILLS AND THE SAVE DOES NOT CHANGE
     ★ the third slot           -> still empty, and asking for one of your own
     say which kind of day      -> the tag the file has claimed to ask for
                                   since August and never did
     set it                     -> one real task, every step with a real door
     press a door               -> the actual room opens
     ★ come back                -> the offer is GONE. A first week, not a nag.
     ☀ Today                    -> names the work and has a door to it

   `npm test` holds the RULES (firstWeekOffer, five sabotage cases). This holds
   that a person can find any of it.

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
/* A GENUINELY FRESH SAVE — no books, no notes, no courses, no tasks. That is
   the state this feature exists for, and it is every install's first morning
   now that SEED_LIBRARY is []. */
await p.evaluateOnNewDocument(s => localStorage.setItem('sandPavilionSave.v2', s),
  JSON.stringify({ seenWelcome: true, aiConnections: [], courses: [], dailyTasks: [],
                   personalLibrary: [], bookNotes: {}, pos: { scene: 'study', x: 5, y: 4 } }));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(1500);

const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2') || '{}'));
const panelText = id => p.evaluate(i => ((document.getElementById(i) || {}).textContent || '')
  .replace(/\s+/g, ' '), id);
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
const formState = () => p.evaluate(() => ({
  title: (document.getElementById('dtTitle') || {}).value || '',
  steps: [0, 1, 2].map(i => ({
    text: (document.getElementById('dtStep' + i) || {}).value || '',
    where: (document.getElementById('dtWhere' + i) || {}).value || '',
    hint: (document.getElementById('dtStep' + i) || {}).placeholder || '',
  })),
}));

console.log('\n1 · An empty board offers a first week\n');
await p.evaluate(() => window.openDailyTasks());
await wait(600);
const t1 = await panelText('dailyTasksPanel');
ok('the offer is on the empty board', /A first week here/.test(t1));
ok('★ and it says plainly that nothing is set by pressing it',
   /nothing is set until you press/i.test(t1));
ok('it offers the intake table, not the request board', /Bring one book into the Library/.test(t1));
ok('★ and the personal one is left to the person',
   /one thing of your own/i.test(t1) && !/meditate|exercise|drink/i.test(t1));
await p.screenshot({ path: 'test/live/_week-1-offer.png' });

console.log('\n2 · ★ Pressing it fills the FORM and writes NOTHING\n');
const before = await save();
ok('no tasks before the press', (before.dailyTasks || []).length === 0);
ok('the offer has a press', await clickText('Put these in the form'));
await wait(500);
const after = await save();
const f = await formState();
ok('★ THE SAVE DID NOT CHANGE — this is an offer, not a plan',
   (after.dailyTasks || []).length === 0, (after.dailyTasks || []).length + ' tasks');
ok('the title is filled', /first week/i.test(f.title), f.title);
ok('the first step is filled and points at the intake table',
   /Bring one book/.test(f.steps[0].text) && f.steps[0].where === 'intake',
   f.steps[0].text + ' -> ' + f.steps[0].where);
ok('the second step is filled', f.steps[1].text.length > 3, f.steps[1].text);
ok('★ THE THIRD SLOT IS EMPTY, and asks for one of your own',
   f.steps[2].text === '' && /one of your own/i.test(f.steps[2].hint),
   JSON.stringify(f.steps[2]));
await p.screenshot({ path: 'test/live/_week-2-filled.png' });

console.log('\n3 · The tag the form has claimed to ask for since August\n');
ok('the form asks which kind of day this is',
   /Which kind of day/i.test(await panelText('dailyTasksPanel')));
ok('learning is one of the answers', await clickText('learning', '#dtTagRow button'));
await wait(300);

console.log('\n4 · Setting it writes ONE task, with real doors\n');
await p.evaluate(() => { document.getElementById('dtStep2').value = 'Sit for ten minutes'; });
ok('the form still has its own press', await clickText('Set it for today'));
await wait(700);
const sv = await save();
const task = (sv.dailyTasks || [])[0] || {};
ok('★ exactly one task landed', (sv.dailyTasks || []).length === 1,
   (sv.dailyTasks || []).length + '');
ok('it carries all three steps, including the one you wrote',
   (task.steps || []).length === 3
   && (task.steps || []).some(s => /Sit for ten minutes/.test(s.text)),
   (task.steps || []).map(s => s.text).join(' · '));
ok('★ every step names a door that exists',
   (task.steps || []).every(s => !!s.where), (task.steps || []).map(s => s.where).join(', '));
ok('★ and the tag is the one you chose — not the silent default',
   task.tag === 'learning', 'tag=' + task.tag);
ok('the board shows it as learning', /🎓 learning/.test(await panelText('dailyTasksPanel')));

console.log('\n5 · ★ A door on a step opens the real room\n');
const opened = await p.evaluate(() => {
  const btn = [...document.querySelectorAll('#dailyTasksPanel button')]
    .find(e => e.offsetParent !== null && /bring a book in|open/i.test(e.textContent));
  if (!btn) return 'no button';
  btn.click(); return 'clicked';
});
await wait(800);
const where = await p.evaluate(() => [...document.querySelectorAll('.overlay.open')].map(e => e.id));
ok('pressing a step\'s door opened a real panel', opened === 'clicked' && where.length > 0,
   opened + ' -> ' + where.join(','));

console.log('\n6 · ★ THE OFFER IS GONE — a first week, not a standing suggestion\n');
await p.evaluate(() => window.openDailyTasks());
await wait(600);
const t2 = await panelText('dailyTasksPanel');
/* ⚠ BY ELEMENT, NOT BY TEXT, and the first version of this check was wrong for
   a reason worth keeping: the offer's title IS the task's title, so "A first
   week here" is on screen either way — once as an offer, once as the work you
   took. Matching the words could never tell those apart, and the suite
   reported a bug that was its own. */
const offerGone = await p.evaluate(() => !document.getElementById('firstWeekOffer'));
ok('★ the offer does not come back once a task exists', offerGone);
ok('the day\'s work is what is on screen instead', /first week/i.test(t2));

console.log('\n7 · The two Todays finally know about each other\n');
await p.evaluate(() => window.openTheDay());
await wait(600);
const day = await panelText('thedayPanel');
ok("★ ☀ Today names today's work", /Today's work/i.test(day), day.slice(0, 0) || undefined);
ok("★ and has a door straight to it", /Today's tasks/i.test(day));
await p.screenshot({ path: 'test/live/_week-3-theday.png' });

console.log('\n8 · ★ And the menu files it with the day, not with the backpack\n');
const menu = await p.evaluate(() => {
  window.closeUI && window.closeUI();
  window.openMenu ? window.openMenu() : null;
  return null;
});
await wait(400);
const sections = await p.evaluate(() => {
  const el = document.getElementById('menuPanel');
  if (!el) return null;
  const out = [];
  let cur = null;
  for (const node of el.querySelectorAll('.menuSection, .menuGrid')) {
    if (node.className.includes('menuSection')) { cur = { name: node.textContent.trim(), items: [] }; out.push(cur); }
    else if (cur) cur.items.push(...[...node.querySelectorAll('button')].map(x => x.textContent.trim()));
  }
  return out;
});
const sectionOf = (needle) => (sections || [])
  .find(s => s.items.some(i => i.includes(needle)));
const tasksIn = sectionOf("Today's Tasks");
ok('the menu was read at all', !!sections && sections.length > 2,
   sections ? sections.length + ' sections' : 'none');
ok("★ Today's Tasks is under Your day", !!tasksIn && /your day/i.test(tasksIn.name),
   tasksIn ? tasksIn.name : 'not in the menu at all');
ok('and it is no longer filed with the backpack',
   !((sectionOf('Your Backpack') || { items: [] }).items.some(i => i.includes("Today's Tasks"))));

console.log('\npage errors: ' + (errs.length ? errs.join(' | ') : 'none'));
if (errs.length) failed++;
console.log('screenshots -> test/live/_week-1-offer.png, _week-2-filled.png, _week-3-theday.png');
console.log(failed ? `\n✗ ${failed} failure(s)` : '\n✓ the first week is offered, and never set');
await b.close();
process.exit(failed ? 1 : 0);
