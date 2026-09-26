/* [THE COURSE TREE] — the front of the Course Board, as a person meets it.
   ======================================================================
   The steward, 2026-09-26:

     "Courses should be like a tree... a trunk where there's fundamental
      courses that everybody needs, and then branches that specialize."

     "There is a personal tree and a communal tree... people work together to
      develop the communal tree and work independently to develop their own."

   WHAT THIS DRIVES, on a save with nothing in it:

     open the Board           -> it opens on THE COMMONS, not an empty list
     ★ the whole shape        -> trunk, every branch, buds where nothing is written
     ★ your own tree          -> drawn too, faintly, and says it grows where you walk
     press a bud              -> it says so, and offers to write one
     press a starter          -> a PREVIEW; nothing is pinned
     pin it                   -> your tree lights that branch: walking
     walk it through          -> walked
     a checklist, no branch   -> hangs on "Your own", never nowhere
     ☰ The list               -> the traditional view, unchanged
     a root                   -> opens its fold

   `npm test` holds the shape, the no-lock rule and the renderer on an empty
   save. This holds what a person presses. Needs `npm run preview` on :4173. */
import puppeteer from 'puppeteer-core';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
  defaultViewport: { width: 1280, height: 1500 } });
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

const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2') || '{}'));
const panel = () => p.evaluate(() => (document.getElementById('coursePanel').textContent || '').replace(/\s+/g, ' '));
const node = id => p.evaluate(i => {
  const e = document.querySelector(`#coursePanel [data-node="${i}"]`);
  return e ? { cls: e.className, text: e.textContent.replace(/\s+/g, ' ').trim(), title: e.getAttribute('title') || '' } : null;
}, id);
async function clickText(t, sel) {
  const hit = await p.evaluate((tt, s) => {
    const el = [...document.querySelectorAll(s || 'button')]
      .find(e => e.offsetParent !== null && e.textContent.replace(/\s+/g, ' ').includes(tt));
    if (!el) return false; el.click(); return true;
  }, t, sel);
  await wait(450);
  return hit;
}

console.log('\n1 · A fresh save opens on the commons, and the whole shape is there\n');
await p.evaluate(() => window.openCourses());
await wait(600);
const tabs = await p.evaluate(() => [...document.querySelectorAll('#coursePanel .courseTabs .btn')]
  .map(x => (x.classList.contains('ghost') ? '' : '*') + x.textContent.trim()));
ok('three tabs, the commons pressed', tabs.length === 3 && /^\*.*commons/.test(tabs[1]), tabs.join(' | '));
const shape = await p.evaluate(() => ({
  nodes: document.querySelectorAll('#coursePanel .treeNode').length,
  buds: document.querySelectorAll('#coursePanel .treeNode.bud').length,
  plaques: document.querySelectorAll('#coursePanel .treePlaque').length,
  roots: document.querySelectorAll('#coursePanel .treeRoot').length,
  cards: document.querySelectorAll('#coursePanel .card').length,
}));
ok('★ a crown of branches, most of them buds', shape.nodes >= 15 && shape.buds >= 10 && shape.buds < shape.nodes,
   `${shape.nodes} nodes, ${shape.buds} buds`);
ok('three plaques on the trunk', shape.plaques === 3, shape.plaques + '');
ok('eight roots', shape.roots === 8, shape.roots + '');
ok('and no list cards on the front', shape.cards === 0, shape.cards + '');
const elec = await node('science.physics.electricity');
ok('★ Junior EE hangs on Electricity', !!elec && /st-could/.test(elec.cls) && /Junior Electrical/.test(elec.title),
   elec ? elec.cls + ' / ' + elec.title : 'no node');
const sci = await node('science');
ok('and Science shows it bears fruit further up', !!sci && /st-could/.test(sci.cls), sci ? sci.cls : '');
const standing = await node('trunk.standing');
ok('Right Livelihood is on the trunk, under Standing on your own', !!standing && /Right Livelihood/.test(standing.text));
const learning = await node('trunk.learning');
ok('the Theoretical Minimum and a commons packet under Learning to learn',
   !!learning && /Theoretical Minimum/.test(learning.text) && /Read one book properly/.test(learning.text));
ok('nothing on it says locked', !/\block(ed)?\b/i.test((await panel()).replace(/Nothing here is locked/, '')));
await p.screenshot({ path: 'test/live/_tree-1-commons.png' });

console.log('\n2 · Your own tree, before you have walked anything\n');
await p.evaluate(() => window.setCourseTab('mine'));
await wait(400);
const mine0 = await p.evaluate(() => ({
  ghost: document.querySelectorAll('#coursePanel .treeNode.ghost').length,
  nodes: document.querySelectorAll('#coursePanel .treeNode').length,
}));
ok('★ every branch drawn, faintly', mine0.ghost === mine0.nodes && mine0.nodes >= 15, `${mine0.ghost}/${mine0.nodes}`);
ok('and it says your tree grows where you walk', /grows where you walk/.test(await panel()));
ok('with a way to the commons', await clickText('see the commons'));
ok('which it goes to', /The commons —/.test(await panel()));

console.log('\n3 · A bud explains itself\n');
await p.evaluate(() => window.selectTreeNode('arts.music'));
await wait(400);
const bud = await p.evaluate(() => (document.getElementById('treeDetail') || {}).textContent.replace(/\s+/g, ' '));
ok('★ "nothing written here yet"', /Nothing written here yet/.test(bud), bud.slice(0, 90));
ok('and offers to write one', /Write a course/.test(bud));

console.log('\n4 · Pressing a starter previews it; nothing is pinned\n');
await p.evaluate(() => window.selectTreeNode('science.physics.electricity'));
await wait(400);
ok('the open branch lists the course', await clickText('Junior Electrical Engineer', '#treeDetail .treeFruit'));
ok('★ the Receive preview opens', /Pin it to the board/.test(await panel()));
ok('★ and nothing is pinned by the press', (await save()).courses.length === 0);
ok('one press pins it', await clickText('Pin it to the board'));
ok('exactly one arrived', (await save()).courses.length === 1);
const pinned = (await save()).courses[0];
ok('★ and it carries its place on the tree', pinned && pinned.branch === 'science.physics.electricity',
   pinned && pinned.branch);

console.log('\n5 · Your tree lights where you walk\n');
await p.evaluate(() => { window.closeUI && window.closeUI(); window.openCourses(); window.setCourseTab('mine'); });
await wait(500);
const e1 = await node('science.physics.electricity');
ok('★ Electricity is walking on your tree', !!e1 && /st-walking/.test(e1.cls), e1 && e1.cls);
const letters = await node('letters');
ok('and Letters is still faint', !!letters && /ghost/.test(letters.cls));
const id = pinned.id, n = pinned.steps.length;
for (let i = 0; i < n; i++) await p.evaluate((a, j) => window.toggleStep(a, j), id, i);
await p.evaluate(() => { window.closeUI && window.closeUI(); window.openCourses(); });
await wait(500);
const e2 = await node('science.physics.electricity');
ok('★ walked, once every module is done', !!e2 && /st-walked/.test(e2.cls), e2 && e2.cls);
await p.evaluate(() => window.setCourseTab('commons'));
await wait(300);
const e3 = await node('science.physics.electricity');
ok('and the commons shows how far YOU are along it', !!e3 && /st-walked/.test(e3.cls), e3 && e3.cls);
await p.screenshot({ path: 'test/live/_tree-2-walked.png' });

console.log('\n6 · A checklist with no branch hangs on "Your own"\n');
await p.evaluate(() => window.setCourseTab('list'));
await wait(300);
await p.evaluate(() => window.newCourseForm());
await wait(300);
await p.evaluate(() => {
  const set = (sel, v) => { const e = document.querySelector(sel); if (e) { e.value = v; e.dispatchEvent(new Event('input')); } };
  set('#ncTitle', 'Tidy the shed'); set('#ncSteps', 'Clear the floor\nSort the tools');
});
const made = await clickText('Pin', '#coursePanel .btn');
await p.evaluate(() => { window.closeUI && window.closeUI(); window.openCourses(); window.setCourseTab('mine'); });
await wait(500);
const own = await node('own');
ok('★ it is on the tree, on "Your own"', made && !!own && /Tidy the shed/.test(own.text), own ? own.text.slice(0, 80) : 'no own limb');

console.log('\n7 · ☰ The list is the traditional view\n');
await p.evaluate(() => window.setCourseTab('list'));
await wait(400);
const cards = await p.evaluate(() => [...document.querySelectorAll('#coursePanel .card .t')].map(x => x.textContent.slice(0, 30)));
ok('both courses as cards', cards.length === 2, cards.join(' | '));
ok('no tree on the list', await p.evaluate(() => !document.querySelector('#coursePanel .treeWrap')));
await p.evaluate(() => window.setCourseTab('mine'));
await wait(300);

console.log('\n8 · A root opens its fold\n');
ok('the Right Livelihood root is pressable', await clickText('Right Livelihood', '#coursePanel .treeRoot'));
ok('★ and opens the fifth fold', /RIGHT LIVELIHOOD/.test(await p.evaluate(() =>
  (document.getElementById('foldPanel') || {}).textContent || '')));

ok('no page errors anywhere in the run', errs.length === 0, errs.join(' | '));
await b.close();
console.log(failed ? `\n✗ ${failed} failure(s)` : '\n✓ the course tree holds');
process.exit(failed ? 1 : 0);
