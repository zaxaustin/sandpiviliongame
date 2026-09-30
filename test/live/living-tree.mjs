/* [THE LIVING TREE] — your growth, painted, as a person meets it.
   ======================================================================
   The steward, 2026-09-26:

     "I still don't see any real visuals of an actual tree... My real problem
      is being able to retain people and also have a good workflow and a good
      momentum... being able to accumulate knowledge."

   WHAT THIS DRIVES:
     a fresh save            -> the tree is painted, bare, and there is no 🌱
     read · write · work     -> each one grows a leaf where it belongs
     ★ press a leaf          -> it opens what it is
     the 🌱 pill             -> appears when something grew this week; one
                                press opens your tree
     ★ the Greenhouse        -> E there opens your tree
     come back after days    -> ☀ Today says welcome back, never how long
     the HUD                 -> "past its date", never "‼ overdue"

   `npm test` holds the rules (growth.js, the painter, the palette). This
   holds what a person sees and presses. Needs `npm run preview` on :4173. */
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const errs = [];
const TODAY = '2026-09-26';

/* A fixed "now", so "this week" and "three days away" mean the same thing
   on every run. */
const CLOCK = `(() => { const T = new Date('${TODAY}T12:00:00Z').getTime(), D0 = Date, off = T - D0.now();
  class D extends D0 { constructor(...a){ super(...(a.length ? a : [D0.now() + off])); } static now(){ return D0.now() + off; } }
  window.Date = D; })();`;

async function open(save) {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 1500 } });
  const p = await b.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(CLOCK);
  await p.evaluateOnNewDocument(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(save));
  await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
  await p.click('#startBtn');
  await wait(1400);
  return { b, p };
}
const canvasInfo = p => p.evaluate(() => {
  const cv = document.querySelector('#coursePanel canvas.treeCanvas');
  if (!cv) return null;
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let painted = 0, green = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] > 0) painted++;
    if (px[i + 3] > 0 && px[i + 1] > px[i] + 12 && px[i + 1] > px[i + 2] + 12) green++;
  }
  return { w: cv.width, h: cv.height, painted, green };
});
/* Sweep the crown for a leaf the way a mouse would. */
const findLeaf = p => p.evaluate(() => {
  const cv = document.querySelector('#coursePanel canvas.treeCanvas'); if (!cv || !cv.onmousemove) return null;
  const r = cv.getBoundingClientRect();
  for (let y = 0; y < 95; y++) for (let x = 0; x < cv.width; x++) {
    const ev = { clientX: r.left + x * 4 + 2, clientY: r.top + y * 4 + 2 };
    cv.onmousemove(ev);
    if (cv.title) return { title: cv.title, ev };
  }
  return null;
});

let freshPainted = 0;
const FRESH = { seenWelcome: true, aiConnections: [], courses: [], dailyTasks: [], pos: { scene: 'study', x: 5, y: 4 } };

console.log('\n1 · A fresh save: a bare tree, and no 🌱\n');
{
  const { b, p } = await open(FRESH);
  ok('no 🌱 on the HUD when nothing has grown', await p.evaluate(() => getComputedStyle(document.getElementById('growthPill')).display === 'none'));
  await p.evaluate(() => { window.openCourses(); window.setCourseTab('mine'); });
  await wait(700);
  const c = await canvasInfo(p);
  ok('★ your tree is painted, even with nothing on it', !!c && c.painted > 2000, c ? `${c.w}×${c.h}, ${c.painted} px` : 'no canvas');
  ok('and it is bare — no canopy yet', !!c && c.green < 400, c && c.green + ' green px');
  freshPainted = c ? c.painted : 0;
  ok('no leaf to press on an empty tree', (await findLeaf(p)) === null);
  await b.close();
}

console.log('\n2 · A week of use grows it\n');
const WEEK = {
  ...FRESH,
  read: { 'tao-te-ching': '2026-09-20', 'walden': '2026-09-25' },
  notes: [
    { id: 'w1', title: 'Ohm, again', body: 'Current is what flows; voltage is what pushes it along.', created: '2026-09-25', updated: '2026-09-25' },
    { id: 'w2', title: 'On the Tao', body: 'The way that can be spoken is not the way. Coming back to it.', created: '2026-09-21', updated: '2026-09-21' },
    { id: 'w3', title: 'Lesson plan', body: '✨ Drafted by your local AI from the lesson.', created: '2026-09-24', updated: '2026-09-24' },
  ],
  courses: [{ id: 101, title: 'Junior Electrical Engineer Path', branch: 'science.physics.electricity', begun: '2026-09-12',
              category: 'skill', steps: [{ title: 'One', body: 'x', done: true }, { title: 'Two', body: 'y', done: false }], archived: false }],
  courseWork: { 101: { 0: [{ at: '2026-09-24', after: 'got it' }] } },
  activityLog: [{ ts: '2026-09-20T18:00:00.000Z', text: 'last visit' }],
};
{
  const { b, p } = await open(WEEK);
  ok('★ the 🌱 pill is on the HUD — something grew this week',
     await p.evaluate(() => getComputedStyle(document.getElementById('growthPill')).display !== 'none'));
  ok('and it carries no number', await p.evaluate(() => !/\d/.test(document.getElementById('growthPill').textContent)));
  await p.evaluate(() => document.getElementById('growthPill').click());
  await wait(800);
  ok('★ one press opens your tree', await p.evaluate(() =>
    /Your own tree/.test(document.getElementById('coursePanel').textContent) &&
    !!document.querySelector('#coursePanel .courseTabs .btn:not(.ghost)') &&
    /Your tree/.test(document.querySelector('#coursePanel .courseTabs .btn:not(.ghost)').textContent)));
  const c = await canvasInfo(p);
  /* Season-agnostic: in autumn the canopy is orange, in winter grey-green.
     What must be true in every season is that the tree has MORE on it. */
  ok('the tree has grown — more painted than the bare one', !!c && c.painted > freshPainted + 600,
     c && `${c.painted} px against ${freshPainted} bare`);
  const leaf = await findLeaf(p);
  ok('★ a leaf names what it is and its day', !!leaf && /— 2026-09-\d\d$/.test(leaf.title), leaf && leaf.title);
  ok('the model-drafted note grew no leaf', !(leaf && /Lesson plan/.test(leaf.title)));
  /* A leaf opens its own room; a course's blossom opens the course, which
     lives on this same Board — either way the view has left the tree. */
  const opened = await p.evaluate(async ev => {
    const cv = document.querySelector('#coursePanel canvas.treeCanvas'); cv.onclick(ev);
    await new Promise(r => setTimeout(r, 500));
    const open = [...document.querySelectorAll('.overlay.open')].map(o => o.id).join(',');
    return { open, stillTree: !!document.querySelector('#coursePanel .treeWrap') && /courseOv/.test(open),
             text: (document.querySelector('.overlay.open .panel') || {}).textContent.replace(/\s+/g, ' ').slice(0, 80) };
  }, leaf && leaf.ev);
  ok('★ pressing it opens what it is', !!opened && !opened.stillTree, opened && opened.open + ' · ' + opened.text);
  await b.close();
}

console.log('\n3 · The Greenhouse is your tree, and coming back is quiet\n');
{
  const { b, p } = await open(WEEK);
  await p.evaluate(() => window.openGreenhouse());
  await wait(600);
  ok('★ the Greenhouse opens your tree', await p.evaluate(() =>
    document.getElementById('courseOv').classList.contains('open') && !!document.querySelector('#coursePanel canvas.treeCanvas')));
  await p.evaluate(() => { window.closeUI(); window.openTheDay(); });
  await wait(500);
  const day = await p.evaluate(() => document.getElementById('thedayPanel').textContent.replace(/\s+/g, ' '));
  ok('★ six days away: ☀ Today says welcome back', /Welcome back/.test(day));
  ok('and never how long you were gone', !/\b\d+ days?\b|away for/.test(day.split('Welcome back')[1].slice(0, 90)), day.split('Welcome back')[1].slice(0, 90));
  ok('its door opens your tree', await p.evaluate(() => {
    const c = [...document.querySelectorAll('#thedayPanel .card')].find(x => /Welcome back/.test(x.textContent));
    if (!c) return false; c.click(); return document.getElementById('courseOv').classList.contains('open');
  }));
  const hud = await p.evaluate(() => document.getElementById('hud').textContent);
  ok('the HUD never says "overdue"', !/overdue|‼/.test(hud), hud.replace(/\s+/g, ' ').trim());
  await b.close();
}
{
  const { b, p } = await open({ ...WEEK, activityLog: [{ ts: '2026-09-25T18:00:00.000Z', text: 'yesterday' }] });
  await p.evaluate(() => window.openTheDay()); await wait(400);
  ok('here yesterday: no welcome back', await p.evaluate(() => !/Welcome back/.test(document.getElementById('thedayPanel').textContent)));
  await b.close();
}

ok('no page errors anywhere in the run', errs.length === 0, [...new Set(errs)].join(' | '));
console.log(failed ? `\n✗ ${failed} failure(s)` : '\n✓ the living tree holds');
process.exit(failed ? 1 : 0);
