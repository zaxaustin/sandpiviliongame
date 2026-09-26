/* ================================================================
   [THE COURSE TREE, DRAWN] — the front of the Course Board.

   The steward, 2026-09-26:

     "I want the visuals to look like a tree as well, or something like a
      talent progression."

     "There is a personal tree and a communal tree. The communal tree has
      all the courses, all the knowledge, all of humanity's gifts... and
      your personal tree is your own current understanding and your own
      personal skills. People work together to develop the communal tree
      and work independently to develop their own."

   So ONE SKELETON, TWO TREES. Both are drawn from data/course-tree.js, which
   is why your tree always lines up against the commons: you can see where you
   stand on the same shape, not on a chart of your own.

     the commons   every course that has reached you — the ones the Pavilion
                   ships and any handed on — and a bud on every branch nobody
                   has written for yet
     your tree     only what you have actually walked or are walking. The
                   branches you have not touched are still drawn, faintly, so
                   the shape of what is out there is never hidden from you

   ⚠ THE SKELETON STANDS FOR ALL OF IT; THE FRUIT IS ONLY WHAT IS REAL. The
   collective tree in ui/lesson-tree.js said it first and it is still true:
   "never 'everything', because there is no everything". The fields are drawn
   whole because they exist whether or not a course has been written for them.
   What hangs on them is only what has actually come your way.

   ⚠ NOTHING HERE IS LOCKED. Every node is a button and every course opens.
   See data/course-tree.js for the rule and where it came from. The eight
   roots show NO state, for the same reason the fold rail in the Keep shows
   none: marking them would make the Path an eight-item checklist.

   ⚠ NO COUNT THAT JUDGES. A talent tree totals your points; this one draws
   what you walked and says nothing about how much. "3 of 19 branches" would
   be a score, and there are no scores here.

   A DIFFERENT LAYOUT FROM ui/tree-graph.js, said plainly rather than slipped
   in. That one lays out a dependency graph by depth, left to right, and still
   serves the Learning Tree. This is a fixed hierarchy, grown upward from a
   trunk. Different question, different drawing.

   HOW IT IS BUILT, because the parts fail differently:
     crown   absolute positions in a fixed-width box, computed from the table
             (leaves take slots, a parent sits over its children). SVG draws
             the wood, HTML draws the buttons, so text stays text.
     trunk   ordinary flow — three plaques whose height follows their content.
             Positioning those absolutely is how a long title overlaps the
             next plaque.
     roots   a wrapping row. Eight doors, no state.

   This file renders and does nothing else: no `data`, no `state`, no save.
   The Board hands it everything as arguments, so it can be rendered in
   npm test with no DOM at all.
   ================================================================ */
import { esc, jsq } from './dom.js';
import { TRUNK, BRANCHES, TOP_BRANCHES, OWN, nodeById, childrenOf, pathTo,
         STATES, BUD_NOTE, TREE_NOTICE } from '../data/course-tree.js';

export const TREE_W = 920;          /* the crown's box; the wrapper scrolls on a phone */
const CROWN_H = 330;
const DEPTH_Y = { 1: 262, 2: 158, 3: 58 };
const TRUNK_X = TREE_W / 2;

/* ---- the crown's layout, derived from the table, never typed in ----- */
function leavesUnder(id) {
  const kids = childrenOf(id);
  return kids.length ? kids.flatMap(k => leavesUnder(k.id)) : [id];
}
export function crownLayout() {
  const leaves = TOP_BRANCHES.flatMap(b => leavesUnder(b.id));
  const slot = (TREE_W - 40) / Math.max(1, leaves.length);
  const pos = {};
  leaves.forEach((id, i) => { pos[id] = { x: 20 + slot * (i + 0.5) }; });
  /* A parent sits over the middle of its children — the classic tidy tree. */
  const place = id => {
    const kids = childrenOf(id);
    if (kids.length) {
      kids.forEach(k => place(k.id));
      const xs = kids.map(k => pos[k.id].x);
      pos[id] = { x: (Math.min(...xs) + Math.max(...xs)) / 2 };
    }
    pos[id].y = DEPTH_Y[Math.min(3, pathTo(id).length)];
  };
  TOP_BRANCHES.forEach(b => place(b.id));
  return pos;
}

/* The best state anything under a node is in: walked > walking > could. */
const RANK = { could: 1, walking: 2, walked: 3 };
function bestState(list) {
  let best = null;
  for (const f of list) if (!best || RANK[f.state] > RANK[best]) best = f.state;
  return best;
}
const MARK = { could: '○', walking: '◐', walked: '●' };

const shortTitle = t => String(t || 'A course').split(/\s+[—–]\s+|:\s+/)[0].slice(0, 56);

function fruitButton(f, compact) {
  return `<button class="treeFruit st-${f.state}" onclick="${esc(f.go)}"
      title="${esc(f.title)} — ${esc(STATES[f.state].label)}${f.where ? ', ' + esc(f.where) : ''}${f.from ? ' · ' + esc(f.from) : ''}">
    <span class="mk">${MARK[f.state]}</span><span class="tt">${esc(compact ? shortTitle(f.title) : f.title)}</span>
    ${compact ? '' : `<span class="st">${esc(STATES[f.state].label)}${f.where ? ', ' + esc(f.where) : ''}${f.from ? ' · ' + esc(f.from) : ''}</span>`}
  </button>`;
}
function extraButton(x) {
  return `<button class="treeFruit st-extra" onclick="${esc(x.go)}" title="${esc(x.hint || '')}">
    <span class="mk">${x.icon || '→'}</span><span class="tt">${esc(x.title)}</span></button>`;
}

/* ================================================================
   renderCourseTree(opts)
     view      'mine' | 'commons'
     fruit     [{ place, title, state, go, from?, where? }] — `place` is a node id;
               `where` says which module a walking course is on
     extras    { nodeId: [{ icon, title, go, hint }] } — doors that are not
               courses (the walk), shown on the trunk in both trees
     folds     [{ id, name }] — the roots, derived from the Keep by the caller
     selected  a node id, or ''
   ================================================================ */
export function renderCourseTree(opts) {
  const o = opts || {};
  const mine = o.view === 'mine';
  const fruit = (o.fruit || []).filter(f => f && STATES[f.state] && nodeById(f.place));
  const extras = o.extras || {};
  const sel = nodeById(o.selected) ? o.selected : '';
  const on = id => fruit.filter(f => f.place === id);
  const under = id => fruit.filter(f => f.place === id || pathTo(f.place).some(n => n.id === id));
  const pos = crownLayout();

  /* ---- crown: wood first, then the buttons on top of it ---- */
  const wood = [];
  const drawLimb = (b) => {
    const p = pos[b.id];
    const from = b.parent ? pos[b.parent] : { x: TRUNK_X + (p.x - TRUNK_X) * 0.07, y: CROWN_H };
    const depth = pathTo(b.id).length;
    const alive = under(b.id).length > 0;
    const midY = (from.y + p.y) / 2;
    wood.push(`<path d="M${from.x.toFixed(1)},${from.y} C${from.x.toFixed(1)},${midY} ${p.x.toFixed(1)},${midY + 18} ${p.x.toFixed(1)},${p.y}"
      class="limb d${depth} ${alive ? 'alive' : ''}" />`);
    childrenOf(b.id).forEach(drawLimb);
  };
  TOP_BRANCHES.forEach(drawLimb);

  /* The number on an orb counts the courses that hang ON it. The fields
     below light up through their limbs and carry no number: the second
     blind look (2026-09-26) could not tell "1" on Science, Physics and
     Electricity from three courses. */
  const nodeBtn = b => {
    const p = pos[b.id];
    const here = under(b.id);
    const st = bestState(here);
    const cls = ['treeNode', 'd' + pathTo(b.id).length,
      here.length ? 'st-' + st : (mine ? 'ghost' : 'bud'), sel === b.id ? 'sel' : ''].join(' ');
    const tip = here.length
      ? `${b.label}: ${here.map(f => shortTitle(f.title) + ' (' + STATES[f.state].label + ')').join(', ')}`
      : (mine ? `${b.label}: nothing of yours here yet` : `${b.label}: ${BUD_NOTE}`);
    return `<button class="${cls}" data-node="${esc(b.id)}" style="left:${(p.x - 44).toFixed(1)}px;top:${p.y - 22}px"
        onclick="selectTreeNode('${jsq(b.id)}')" title="${esc(tip)}">
      <span class="orb">${b.icon}${on(b.id).length ? `<span class="n">${on(b.id).length}</span>` : ''}</span>
      <span class="lbl">${esc(b.label)}</span>
    </button>`;
  };

  const crown = `<div class="treeCrown" style="width:${TREE_W}px;height:${CROWN_H}px">
    <svg width="${TREE_W}" height="${CROWN_H}" viewBox="0 0 ${TREE_W} ${CROWN_H}" aria-hidden="true">${wood.join('')}</svg>
    ${BRANCHES.map(nodeBtn).join('')}
  </div>`;

  /* ---- trunk: top of the trunk first, because that is where the crown
     meets it, and the order a person reads a page is downward ---- */
  const plaque = t => {
    const here = on(t.id);
    const xs = extras[t.id] || [];
    /* The trunk is read downward and grows upward, so the first plaque a
       person needs is the last one they reach. It says so. */
    const entry = t.id === TRUNK[0].id;
    return `<div class="treePlaque ${entry ? 'entry' : ''} ${sel === t.id ? 'sel' : ''}" data-node="${esc(t.id)}">
      <button class="plaqueHead" onclick="selectTreeNode('${jsq(t.id)}')">${t.icon} ${esc(t.label)}${entry ? ' <span class="beginHere">new here? begin at the root</span>' : ''}</button>
      <div class="s">${esc(t.blurb)}</div>
      <div class="fruitRow">
        ${xs.map(extraButton).join('')}
        ${here.map(f => fruitButton(f, true)).join('')}
        ${!here.length && !xs.length ? `<span class="s bare">${esc(mine ? 'Nothing of yours here yet.' : BUD_NOTE)}</span>` : ''}
      </div>
    </div>`;
  };

  /* ---- the side columns ---- */
  const ownFruit = on(OWN.id);
  const ownBox = (mine || ownFruit.length) ? `<div class="treeSide treeOwn ${sel === OWN.id ? 'sel' : ''}" data-node="${OWN.id}">
      <div class="plaqueHead">${OWN.icon} ${esc(mine ? OWN.label : 'Handed on, not yet placed')}</div>
      <div class="s">${esc(mine ? OWN.blurb : 'Courses that reached you without naming a branch. They are still here.')}</div>
      <div class="fruitRow">${ownFruit.map(f => fruitButton(f, true)).join('')
        || '<span class="s bare">Checklists you pin, and courses that name no branch, grow here.</span>'}</div>
    </div>` : '<div></div>';

  const detail = sel ? detailCard(sel, { on, under, mine }) : legendCard(mine, fruit.length);

  const roots = (o.folds || []).length ? `<div class="treeRoots">
      <div class="s rootsCap">☸ The eight folds — the roots under all of it. Each opens its own ladder, and none of them is ever finished.</div>
      <div class="rootRow">${o.folds.map(f => `<button class="treeRoot" onclick="openFold('${jsq(f.id)}')">${esc(f.name)}</button>`).join('')}</div>
    </div>` : '';

  return `<div class="treeWrap" data-view="${mine ? 'mine' : 'commons'}">
    <div class="treeInner" style="width:${TREE_W}px">
      ${crown}
      <div class="treeBody">
        ${ownBox}
        <div class="treeTrunk">${TRUNK.slice().reverse().map(plaque).join('')}</div>
        <div class="treeSide" id="treeDetail">${detail}</div>
      </div>
      <div class="treeGround"></div>
      ${roots}
    </div>
  </div>
  <div class="meta" style="margin-top:10px">${esc(TREE_NOTICE)}</div>`;
}

function legendCard(mine, n) {
  return `<div class="plaqueHead">How to read it</div>
    <div class="legend">
      ${Object.keys(STATES).map(k => `<div><span class="mk st-${k}">${MARK[k]}</span> <b>${esc(STATES[k].label)}</b> — ${esc(STATES[k].note)}</div>`).join('')}
      <div><span class="mk"><span class="${mine ? 'faintDot' : 'budDot'}"></span></span> <b>${mine ? 'faint' : 'a bud'}</b> — ${mine ? 'a branch you have not walked yet' : 'nobody has written for it yet'}</div>
    </div>
    <div class="s" style="margin-top:10px">${mine && !n
      ? 'Nothing of yours on it yet. Your tree grows where you walk — <button class="btn ghost mini" onclick="setCourseTab(\'commons\')">🌍 see the commons</button>'
      : 'Press any branch to see what hangs on it.'}</div>`;
}

function detailCard(id, h) {
  const n = nodeById(id);
  const here = h.under(id);
  const trail = pathTo(id).map(x => x.label).join(' › ') || n.label;
  const kids = n.id === OWN.id || TRUNK.some(t => t.id === id) ? [] : childrenOf(id);
  return `<div class="plaqueHead">${n.icon} ${esc(trail)}</div>
    ${n.blurb ? `<div class="s">${esc(n.blurb)}</div>` : ''}
    ${kids.length ? `<div class="s" style="margin-top:6px">Forks into ${kids.map(k => `<button class="btn ghost mini" onclick="selectTreeNode('${jsq(k.id)}')">${k.icon} ${esc(k.label)}</button>`).join(' ')}</div>` : ''}
    <div class="fruitCol">${here.map(f => fruitButton(f, false)).join('')}</div>
    ${here.length ? '' : `<div class="s bare" style="margin-top:8px">${esc(h.mine ? 'Nothing of yours here yet.' : BUD_NOTE)}</div>
      ${h.mine
        ? `<button class="btn ghost mini" onclick="setCourseTab('commons');selectTreeNode('${jsq(id)}')">🌍 What the commons has here</button>`
        : ''}`}
    ${n.id === OWN.id ? '' : `<div class="s" style="margin-top:10px">${here.length ? 'Know this well enough to teach it?' : 'Know this well enough to teach it? Be the first.'}
      <div><button class="btn ghost mini" onclick="openReceiveCourse('draft')">✍ Write a course</button></div></div>`}
    <div style="margin-top:8px"><button class="btn ghost mini" onclick="selectTreeNode('')">✕ close</button></div>`;
}
