/* [MISSIONS] — readable by anyone, and the gate is on the claim.
   ======================================================================
   The steward, 2026-09-04, on what a mission had to be:

     "The mission should be a very high bar where we're not gonna let people
      do that until they graduate. They can see the missions, maybe contribute
      if they want, but you really can't get access to them unless you
      graduate."

   Both halves of that sentence are load-bearing and they pull in opposite
   directions, which is why this suite exists. A mission you cannot READ is a
   tease and a locked door with a rumour behind it; a mission anyone can CARRY
   is not a high bar. So: everything is readable from the first minute, and
   exactly one verb waits.

   WHAT THIS DRIVES, by clicking, ON A SAVE THAT HAS GRADUATED NOTHING —
   because that is every visitor's first state:

     open the board             -> the whole ladder, F through S
     ★ read F, E and D          -> purpose, plan, and every Missing node, with
                                   nothing hidden and nothing greyed
     ★ press "Carry this"       -> REFUSED IN A SENTENCE that names what it is
                                   waiting for AND says what is not locked
     add what is missing        -> kept, marked as yours
     ★ and the save holds ONLY  -> missing / notebook / took. No seed prose.
       your half                   Copying shipped records into the save is how
                                   every book ended up in the catalogue twice.
     then graduate, and only    -> the same button carries it into today as an
       then                        ordinary daily task, with a real door
     ★ and nothing else changed -> no celebration, no rank on screen anywhere

   `npm test` holds the ladder, the seeds and the gate's derivation (twelve
   sabotage cases). This holds what a person actually meets.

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
/* ⚠ THE IDENTIFIER IS KEPT so it can be removed before the reload in §6.
   evaluateOnNewDocument RE-FIRES ON EVERY NAVIGATION — a CLAUDE.md gotcha that
   has cost a session, and it would put the ungraduated save straight back over
   the graduated one, which reads exactly like a gate that never opens. */
const FRESH = { seenWelcome: true, aiConnections: [], courses: [], dailyTasks: [],
                pos: { scene: 'keep', x: 8, y: 11 } };
const seed = await p.evaluateOnNewDocument(s => localStorage.setItem('sandPavilionSave.v2', s),
  JSON.stringify(FRESH));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(1500);

const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2') || '{}'));
const panel = () => p.evaluate(() =>
  ((document.getElementById('missionsPanel') || {}).textContent || '').replace(/\s+/g, ' '));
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

console.log('\n1 · The board opens, and the whole ladder is on it\n');
/* Through the pause menu, which is a real press on a real door. The WORLD door
   — the station in the Keep — is covered by derived guards in npm test rather
   than here: the flood fill proves it stands somewhere reachable, PLACES is
   crossed against scenes.js both ways, and KNOWN_STATION_KINDS is scraped out
   of main.js's own onAction() so a station kind with no dispatch fails. */
await p.evaluate(() => window.openMenu());
await wait(400);
/* The rooms are one press below the menu since 2026-12-21 (🚪 All rooms). */
ok('the menu has a door to every room', await clickText('All rooms'));
ok('…and All rooms has a door to the missions', await clickText('The Mission Board'));
await wait(500);
let t = await panel();
ok('the board came up', /Missions are the work that outlasts a day/.test(t));
for (const r of ['F', 'E', 'D', 'C', 'B', 'A', 'S']) {
  ok(`rank ${r} is on the ladder`, new RegExp('\\b' + r + ' · ').test(t), '');
}
ok('★ the rungs nobody has written say so, rather than being hidden',
   /Nothing is written at this rank yet/.test(t));
ok('★ and no SS or SSS rank exists', !/\bSSS?\s·/.test(t));
ok('nothing on the board is a score', !/\b(XP|level \d|points)\b/i.test(t));
await p.screenshot({ path: 'test/live/_missions-1-board.png' });

console.log('\n2 · ★ On a save that has graduated NOTHING, F is fully readable\n');
ok('F opens', await clickText('Stand on your own feet', '.card'));
await wait(500);
t = await panel();
ok('its purpose is on screen', /your own life has to be standing up on its own/.test(t));
ok('the fold it stands on is named', /Right Livelihood/.test(t));
ok('★ the living plan is readable', /THE LIVING PLAN|The living plan/i.test(t)
   && /A livelihood that does not cost somebody else/.test(t));
ok('★ and every Missing node is visible, unhidden',
   /Your livelihood, as it actually is today/.test(t)
   && /A sitting practice that keeps a record/.test(t));
ok('★ including the honest one about the sit that is not built',
   /NOT BUILT/.test(t) && /only changes your posture/.test(t));
ok('the work packages are listed', /Write the livelihood note/.test(t));
/* ★ THE "WAY TO GET THERE" — F is the only rank whose gate the Pavilion can
   see, and until 2026-09-04 it described that gate as prose while the walk
   held the same gate as five derived rows, with neither pointing at the
   other. */
ok('★ F says where you actually stand on the way to it',
   /Where you are on the way to this/.test(t));
ok('★ and names the NEXT concrete thing, not a score',
   /The next thing is/.test(t) && !/\d+ of 5|stage \d+ of/i.test(t),
   (t.match(/The next thing is [^.]*/) || ['-'])[0]);
ok('★ with a door to the path itself', /The walk — see where you are/.test(t));

console.log('\n3 · ★ Carrying is REFUSED IN A SENTENCE, and the refusal says what is open\n');
const before = await save();
ok('nothing has been taken yet', !(before.missions && Object.keys(before.missions).length));
ok('the package offers to be carried', await clickText('Carry this'));
await wait(600);
const msg = await p.evaluate(() =>
  ((document.getElementById('missionMsg') || {}).textContent || '').replace(/\s+/g, ' '));
const after = await save();
ok('★ nothing landed on the day', !((after.dailyTasks || []).length), (after.dailyTasks || []).length + '');
ok('★ it said what it is waiting for — never a silent no-op',
   /course of your own/i.test(msg), msg.slice(0, 90));
ok('★ AND it said what is NOT locked, so this does not read as a shut room',
   /nothing else here is locked/i.test(msg));

console.log('\n4 · Adding what is missing — and the save keeps only your half\n');
await p.evaluate(() => { document.getElementById('missionGap').value = 'Nobody has costed the first year'; });
ok('there is a press for it', await clickText('Add what is missing'));
await wait(600);
const sv = await save();
const mine = (sv.missions || {})['f-right-livelihood'] || {};
ok('the gap was kept', (mine.missing || []).length === 1,
   JSON.stringify(mine.missing || []).slice(0, 80));
ok('★ THE SAVE HOLDS ONLY YOUR HALF — no seed prose was copied into it',
   Object.keys(mine).sort().join(',') === 'missing,notebook,took',
   Object.keys(mine).join(','));
ok('★ and the whole mission is not in there either',
   !JSON.stringify(sv.missions).includes('Right Livelihood'));
t = await panel();
ok('it shows up marked as yours', /Nobody has costed the first year/.test(t) && /yours/.test(t));
ok('and the seeded gaps are still there beside it',
   /A sitting practice that keeps a record/.test(t));

console.log('\n5 · A thought kept, and removable\n');
await p.evaluate(() => { document.getElementById('missionNote').value = 'Start with the water one.'; });
ok('the notebook takes it', await clickText('Keep this thought'));
await wait(600);
const sv2 = await save();
ok('it is in the notebook', (((sv2.missions || {})['f-right-livelihood'] || {}).notebook || []).length === 1);
await p.screenshot({ path: 'test/live/_missions-2-workspace.png' });

console.log('\n6 · ★ Now graduate — and the SAME button carries it\n');
/* The one thing the gate reads. Written straight into the save because
   walking the whole of Stage 5 is another suite's job (tutorial-stages.mjs),
   and what is under test here is the gate, not the graduation. */
await p.removeScriptToEvaluateOnNewDocument(seed.identifier);
await p.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('sandPavilionSave.v2') || '{}');
  s.tutorial = { ...(s.tutorial || {}), graduated: '2026-09-04' };
  localStorage.setItem('sandPavilionSave.v2', JSON.stringify(s));
});
await p.reload({ waitUntil: 'networkidle2' });
await wait(1200);
await p.click('#startBtn');
await wait(1500);
await p.evaluate(() => { window.openMissions(); window.openMission('f-right-livelihood'); });
await wait(600);
t = await panel();
ok('the work you added survived the reload', /Nobody has costed the first year/.test(t));
ok('the package still offers to be carried', await clickText('Carry this'));
await wait(700);
const sv3 = await save();
const task = (sv3.dailyTasks || [])[0] || {};
ok('★ this time it landed on the day', (sv3.dailyTasks || []).length === 1,
   (sv3.dailyTasks || []).length + '');
ok('it is an ORDINARY daily task, not a second task system',
   !!task.taken && Array.isArray(task.steps) && task.steps.length === 1,
   JSON.stringify(task).slice(0, 110));
ok('★ it says which mission it is part of',
   !!(task.source && task.source.kind === 'mission' && task.source.label),
   JSON.stringify(task.source || {}));
ok('★ and its step names a door that exists',
   !!(task.steps[0] && task.steps[0].where), (task.steps[0] || {}).where);
ok('the board remembers it was taken', /already taken into a day/.test(await panel()));

console.log('\n7 · ★ Nothing was celebrated, and no rank is on anybody\n');
const t7 = await panel();
ok('★ F stops asking you to walk a path you already walked',
   /You have already done this/.test(t7) && !/The next thing is/.test(t7));
ok('★ no rank is announced about the person', !/your rank|you are now|congratulations/i.test(t7));
ok('★ and the missions did not become "unlocked" — they were always readable',
   !/unlocked/i.test(t7));
const dialogUp = await p.evaluate(() => {
  const d = document.getElementById('dialog');
  return !!(d && d.style.display === 'block');
});
ok('no modal appeared', dialogUp === false);

console.log('\n8 · Esc returns you to the world\n');
await p.keyboard.press('Escape');
await wait(500);
const open = await p.evaluate(() => [...document.querySelectorAll('.overlay.open')].map(e => e.id));
ok('the panel closed', !open.includes('missionsOv'), open.join(',') || 'nothing open');

console.log('\npage errors: ' + (errs.length ? errs.join(' | ') : 'none'));
if (errs.length) failed++;
console.log('screenshots -> test/live/_missions-1-board.png, _missions-2-workspace.png');
console.log(failed ? `\n✗ ${failed} failure(s)` : '\n✓ readable by anyone, and the gate is on the claim');
await b.close();
process.exit(failed ? 1 : 0);
