/* ================================================================
   [THE LIVING TREE, PAINTED] — pixel art under the course tree.

   The steward, 2026-09-26, after the first tree shipped:

     "I still don't see any real visuals of an actual tree."

   He was right. ui/course-tree.js drew orbs on thin curves — a diagram that
   was LAID OUT like a tree. This paints one: a trunk with bark, limbs that
   thicken where you have grown and stay bare twigs where you have not,
   foliage where your work is, blossom on the courses you are walking, fruit
   on the ones you walked, gold for what you gave away, and roots reaching
   down to the eight folds.

   HOW, and why this way:
     · REAL PIXELS. Everything is drawn on a canvas a quarter of the size and
       scaled up with smoothing off — the Pavilion's low-res look is a resource
       choice (CLAUDE.md), and this costs next to nothing.
     · THE SAME PALETTE AS THE GROUNDS (palette.js), seasons included. Leaves
       do NOT fall in winter: what you grew stays. They take the winter tint and
       a little snow.
     · THE SAME SHAPE AS THE TREE. Limb ends come from crownLayout(); the
       trunk and roots are measured off the HTML that is already on the page,
       so the drawing and the buttons can never disagree about where things are.
     · DETERMINISTIC. Every leaf's place comes from a hash of what it is, so
       your tree looks the same each time you open it — a tree you recognise.
     · NO NUMBERS. Growth is drawn, never totalled. More work is more leaves;
       there is no count, no level and no comparison, and nothing shrinks for
       time away (data/growth.js holds that).

   PRESSING. On your tree a leaf is a door: it opens what it is (a press, so
   moving the view is the answer to it). Hovering names it and its day. On the
   commons the branches are pressed through the HTML nodes as before.

   This file paints and handles its own pointer. It reads no `data` and no
   `state`: the Board hands it the growth.
   ================================================================ */
import { PAL, seasonPalette } from '../palette.js';
import { currentSeason } from '../season.js';
import { crownLayout, TREE_W } from './course-tree.js';
import { TOP_BRANCHES, childrenOf, nodeById, pathTo } from '../data/course-tree.js';

export const PX = 4;                        /* one tree pixel = 4 screen pixels */
const W = TREE_W / PX;
const CROWN_BASE = 330 / PX;                /* where the crown meets the trunk — course-tree.js's CROWN_H */
const TX = W / 2;

const WOOD = { dark:'#4a3320', mid:PAL.trunk, lite:'#8a6440', bare:'#5d5046', bareLite:'#766757' };

/* ---- a tiny deterministic random, seeded by what a thing IS ---------- */
function hash(s){ let h = 2166136261; for(const ch of String(s)){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---- pixel primitives on the low-res canvas -------------------------- */
function disc(c, cx, cy, r, col){
  c.fillStyle = col;
  const R = Math.max(0.5, r);
  for(let dy = -Math.ceil(R); dy <= Math.ceil(R); dy++){
    const half = Math.floor(Math.sqrt(Math.max(0, R * R - dy * dy)) + 0.35);
    if(half < 0) continue;
    c.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2 + 1, 1);
  }
}
function bezier(a, c1, c2, b, t){
  const v = 1 - t;
  return { x:v*v*v*a.x + 3*v*v*t*c1.x + 3*v*t*t*c2.x + t*t*t*b.x,
           y:v*v*v*a.y + 3*v*v*t*c1.y + 3*v*t*t*c2.y + t*t*t*b.y };
}
/* A tapered limb along a cubic curve: discs stepped along it, shaded on
   one side, lit on the other. Pixel wood, not a vector stroke. */
function limb(c, a, b, w0, w1, bare){
  const ctl1 = { x:a.x, y:(a.y + b.y) / 2 }, ctl2 = { x:b.x, y:(a.y + b.y) / 2 + 5 };
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(6, Math.ceil(len * 1.4));
  for(const pass of [0, 1, 2]){
    for(let i = 0; i <= n; i++){
      const t = i / n, p = bezier(a, ctl1, ctl2, b, t), w = w0 + (w1 - w0) * t;
      if(pass === 0) disc(c, p.x + 0.6, p.y + 0.4, w / 2, bare ? '#463b33' : WOOD.dark);
      if(pass === 1) disc(c, p.x, p.y, Math.max(0.5, w / 2 - 0.4), bare ? WOOD.bare : WOOD.mid);
      if(pass === 2 && w > 2.2) disc(c, p.x - w * 0.18, p.y - 0.2, Math.max(0.5, w / 5), bare ? WOOD.bareLite : WOOD.lite);
    }
  }
}
/* A clump of foliage: three or four overlapping blobs, dark under light. */
function foliage(c, cx, cy, r, pal, seed, snow){
  const R = rng(seed);
  const blobs = [[0, 0, 1]];
  const k = 3 + Math.floor(R() * 3);
  for(let i = 0; i < k; i++){ const a = R() * Math.PI * 2, d = r * (0.35 + R() * 0.4); blobs.push([Math.cos(a) * d, Math.sin(a) * d * 0.8, 0.55 + R() * 0.3]); }
  for(const [dx, dy, s] of blobs) disc(c, cx + dx, cy + dy + 1, r * s, pal.canopyD);
  for(const [dx, dy, s] of blobs) disc(c, cx + dx - 0.6, cy + dy - 0.6, r * s * 0.78, pal.canopy);
  /* Leaf texture: a lit rim up and to the left, and dark flecks through the
     body — a clump of leaves rather than a coloured disc. */
  const lite = mix(pal.canopy, '#ffffff', 0.22);
  for(const [dx, dy, s] of blobs) disc(c, cx + dx - r * s * 0.3, cy + dy - r * s * 0.35, r * s * 0.32, lite);
  const span = Math.ceil(r * 1.6);
  for(let i = 0; i < span * span * 0.35; i++){
    const x = cx + (R() * 2 - 1) * r * 1.3, y = cy + (R() * 2 - 1) * r * 1.05;
    const inside = blobs.some(([dx, dy, s]) => (x - cx - dx) ** 2 + (y - cy - dy) ** 2 < (r * s * 0.72) ** 2);
    if(inside){ c.fillStyle = R() < 0.6 ? pal.canopyD : lite; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }
  if(snow) for(const [dx, dy, s] of blobs){ c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(Math.round(cx + dx - r * s * 0.5), Math.round(cy + dy - r * s * 0.8), Math.max(1, Math.round(r * s)), 1); }
}
function mix(a, b, t){
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function blossom(c, x, y, col){ c.fillStyle = col; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); c.fillStyle = '#fff4c8'; c.fillRect(x, y, 1, 1); }
function fruit(c, x, y, ripe){
  c.fillStyle = '#3b2a18'; c.fillRect(x, y - 2, 1, 1);
  disc(c, x, y, 1.6, ripe ? '#c9483a' : '#8fae4c');
  c.fillStyle = ripe ? '#f08a6a' : '#c4d67a'; c.fillRect(x - 1, y - 1, 1, 1);
}
function gift(c, x, y){ c.fillStyle = '#ffd98a'; c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); c.fillStyle = '#e0a43c'; c.fillRect(x - 1, y - 1, 1, 1); c.fillRect(x + 1, y + 1, 1, 1); }
function bud(c, x, y, pal){
  c.fillStyle = '#4f6b34'; c.fillRect(x - 2, y, 5, 1); c.fillRect(x - 1, y - 1, 3, 1);
  c.fillStyle = '#7fa35a'; c.fillRect(x - 1, y - 2, 1, 1); c.fillRect(x + 1, y - 2, 1, 1); c.fillRect(x, y - 3, 1, 2);
  c.fillStyle = pal.flower; c.fillRect(x, y - 4, 1, 1);
}

/* ================================================================
   paintTree(host, opts)
     host     the .treeInner element course-tree.js rendered
     opts.view     'mine' | 'commons'
     opts.items    [{ id, place, grows, fresh, title, when, doors }]
                   grows ∈ leaf | blossom | fruit | gift, and on the commons
                   also 'could' (a course you could walk: unripe fruit)
     opts.season   for screenshots; defaults to the real calendar
   Returns the leaves it placed, so a caller or a test can check them.
   ================================================================ */
export function paintTree(host, opts){
  if(!host) return [];
  const o = opts || {};
  const mine = o.view === 'mine';
  const H = Math.ceil(host.offsetHeight / PX);
  if(!H) return [];
  let cv = host.querySelector('canvas.treeCanvas');
  if(!cv){ cv = document.createElement('canvas'); cv.className = 'treeCanvas'; host.insertBefore(cv, host.firstChild); }
  cv.width = W; cv.height = H;
  cv.style.width = TREE_W + 'px'; cv.style.height = H * PX + 'px';
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, W, H);
  const pal = seasonPalette(o.season || currentSeason());
  const pos = crownLayout();
  const P = id => pos[id] ? { x:pos[id].x / PX, y:pos[id].y / PX } : null;
  const items = (o.items || []).filter(Boolean);
  const onBranch = id => items.filter(g => g.place === id);
  const under = id => items.filter(g => g.place === id || pathTo(g.place).some(n => n.id === id));

  /* Where the page put things, measured rather than assumed. */
  const rel = el => { const a = host.getBoundingClientRect(), b = el.getBoundingClientRect();
    return { x:(b.left - a.left + b.width / 2) / PX, y:(b.top - a.top) / PX, w:b.width / PX, h:b.height / PX }; };
  const ground = host.querySelector('.treeGround');
  const groundY = ground ? rel(ground).y : H - 20;
  const roots = [...host.querySelectorAll('.treeRoot')].map(rel);

  /* ---- roots, under everything, and never marked ---- */
  roots.forEach((r, i) => {
    const from = { x:TX + (i - (roots.length - 1) / 2) * 2.2, y:groundY };
    limb(c, from, { x:r.x, y:r.y + 1 }, 5, 1.5, false);
  });

  /* ---- the trunk, from the ground up into the crown ---- */
  for(let y = groundY + 2; y >= CROWN_BASE - 6; y--){
    const t = (groundY - y) / Math.max(1, groundY - CROWN_BASE);
    const half = 15 - 4 * Math.min(1, t) + (y > groundY - 6 ? (6 - (groundY - y)) * 1.2 : 0);   /* flares at the foot */
    c.fillStyle = WOOD.dark; c.fillRect(Math.round(TX - half - 1), y, Math.round(half * 2 + 2), 1);
    c.fillStyle = WOOD.mid;  c.fillRect(Math.round(TX - half), y, Math.round(half * 2), 1);
    c.fillStyle = WOOD.lite; c.fillRect(Math.round(TX - half * 0.55), y, Math.max(1, Math.round(half * 0.22)), 1);
  }
  const bark = rng(7);
  for(let i = 0; i < 70; i++){                /* bark: short dark grooves */
    const y = CROWN_BASE + bark() * (groundY - CROWN_BASE), x = TX - 11 + bark() * 22, l = 2 + Math.floor(bark() * 5);
    c.fillStyle = 'rgba(40,26,14,.55)'; c.fillRect(Math.round(x), Math.round(y), 1, l);
  }

  /* ---- the limbs: full wood where you have grown, bare twig where not.
     On the commons every limb is wood — it is everybody's tree. ---- */
  const base = { x:TX, y:CROWN_BASE };
  const drawn = [];
  const grow = (b, from) => {
    const p = P(b.id); if(!p) return;
    const depth = pathTo(b.id).length;
    const alive = !mine || under(b.id).length > 0;
    const w0 = depth === 1 ? 9 : depth === 2 ? 5 : 3.2, w1 = depth === 1 ? 4 : depth === 2 ? 2.6 : 1.6;
    limb(c, from, p, alive ? w0 : Math.max(1.5, w0 * 0.45), alive ? w1 : 1, !alive);
    drawn.push({ b, p, alive });
    childrenOf(b.id).forEach(k => grow(k, p));
  };
  TOP_BRANCHES.forEach(b => grow(b, { x:base.x + (P(b.id).x - base.x) * 0.12, y:base.y - 2 }));

  /* ---- foliage and what hangs in it ---- */
  const leaves = [];
  const clump = (id, cx, cy, list, rMin, rMax) => {
    const r = Math.min(rMax, rMin + 2.1 * Math.sqrt(list.length));
    foliage(c, cx, cy, r, pal, hash(id), pal.snow);
    for(const g of list){
      const R = rng(hash(g.id));
      const a = R() * Math.PI * 2, d = Math.sqrt(R()) * (r - 1.5);
      const x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * 0.8);
      if(g.grows === 'leaf'){
        c.fillStyle = g.fresh ? '#b8e07a' : pal.canopyD; c.fillRect(x, y, 2, 1);
        c.fillStyle = g.fresh ? '#e2f5a8' : pal.canopy; c.fillRect(x, y - 1, 1, 1);
      }
      else if(g.grows === 'blossom') blossom(c, x, y, pal.flower === '#dbe4e2' ? '#f2a6c8' : pal.flower);
      else if(g.grows === 'fruit') fruit(c, x, y + 1, true);
      else if(g.grows === 'could') fruit(c, x, y + 1, false);
      else if(g.grows === 'gift') gift(c, x, y);
      leaves.push({ ...g, x, y });
    }
  };
  /* The crown over the trunk: everything with no branch of its own, and the
     trunk's own courses — the fundamentals sit at the heart of the tree. */
  const heart = items.filter(g => !nodeById(g.place) || String(g.place).startsWith('trunk.') || g.place === 'own' || g.place === 'crown');
  /* THE CROWN over the trunk, between the fields and the disciplines: the
     tree's main canopy. It is small on a new tree and grows with you. */
  /* On the commons the heart is only the fundamentals' fruit on a little
     foliage — your big canopy is yours, and the two trees read alike when
     both wore it (third blind look, 2026-09-29). */
  let crownR = null;
  if(heart.length || !mine){
    crownR = mine ? Math.min(30, 8 + 2.1 * Math.sqrt(heart.length)) : Math.min(8, 5 + 2.1 * Math.sqrt(heart.length));
    clump('heart', TX, CROWN_BASE - 30, heart, mine ? 8 : 5, mine ? 30 : 8);
  }
  for(const { b, p, alive } of drawn){
    const here = onBranch(b.id);
    if(here.length){
      clump(b.id, p.x, p.y - 2, here, 5, 14);
      /* and leaves along the limb that carried you there */
      const from = b.parent && P(b.parent) ? P(b.parent) : { x:TX, y:CROWN_BASE };
      foliage(c, (p.x + from.x) / 2, (p.y + from.y) / 2 - 1, 3.5, pal, hash(b.id + ':limb'), pal.snow);
    }
    /* A bud sits just above its badge, where a person can see it. */
    else if(!mine && !childrenOf(b.id).length) bud(c, Math.round(p.x), Math.round(p.y - 8), pal);
    else if(mine && !alive && !childrenOf(b.id).length){          /* a bare tip: two twiglets */
      c.fillStyle = WOOD.bare; c.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 1, 1); c.fillRect(Math.round(p.x) + 2, Math.round(p.y) - 2, 1, 1);
    }
  }
  if(pal.snow){                                  /* snow along the big limbs */
    for(const { p, alive } of drawn) if(alive){ c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 3, 4, 1); }
  }

  /* ---- a patch of grass at the foot, the Grounds' own green ---- */
  const gy = Math.round(groundY), tuft = rng(11);
  for(let x = 12; x < W - 12; x++){
    const fade = Math.min(x - 12, W - 12 - x);
    if(fade < 8 && tuft() > fade / 8) continue;
    c.fillStyle = pal.grassB; c.fillRect(x, gy, 1, 2);
    c.fillStyle = pal.grassA; c.fillRect(x, gy - 1, 1, 1);
    if(tuft() < 0.3){ c.fillStyle = tuft() < 0.5 ? pal.grassA : pal.grassB; c.fillRect(x, gy - 2, 1, 1); }
  }

  /* Name the crown, in words, where it is — so it cannot be read as the
     field it happens to hang over. */
  let tag = host.querySelector('.crownTag');
  /* Beside the canopy, in the gap between the two rows of fields — above
     it, the label sat on the Physics badge (seen 2026-09-29). */
  if(mine && heart.length && crownR !== null){
    if(!tag){ tag = document.createElement('div'); tag.className = 'crownTag'; host.appendChild(tag); }
    tag.textContent = '🍃 the crown — what you read, wrote and finished';
    tag.style.left = ((TX + crownR + 3) * PX) + 'px'; tag.style.top = ((CROWN_BASE - 30) * PX - 10) + 'px';
  } else if(tag) tag.remove();

  wirePointer(cv, mine ? leaves : []);
  return leaves;
}

function openDoor(d){
  const door = typeof window !== 'undefined' ? window[d.fn] : null;
  if(typeof door !== 'function') return;
  if(d.arg === undefined) door(); else door(d.arg);
}
/* Hover names a leaf and its day; a press opens it. Only on your own tree,
   and only through the doors data/growth.js gave it — window exports that
   npm test checks. */
function wirePointer(cv, leaves){
  const hit = ev => {
    const r = cv.getBoundingClientRect();
    const x = (ev.clientX - r.left) / PX, y = (ev.clientY - r.top) / PX;
    let best = null, bd = 9;
    for(const l of leaves){ const d = (l.x - x) ** 2 + (l.y - y) ** 2; if(d < bd){ bd = d; best = l; } }
    return best;
  };
  cv.onmousemove = ev => { const l = hit(ev); cv.title = l ? `${l.title} — ${l.when}` : ''; cv.style.cursor = l ? 'pointer' : 'default'; };
  cv.onclick = ev => {
    const l = hit(ev); if(!l || !l.doors) return;
    for(const d of l.doors) openDoor(d);
  };
}
