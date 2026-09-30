/* ================================================================
   [THE COURSE TREE] — the shape every course hangs on.

   The steward, 2026-09-26:

     "Courses should be like a tree. There should be a trunk where there's
      fundamental courses that everybody needs to learn, and then branches
      that specialize into different fields like math, science, chemistry,
      writing, drawing, music etcetera, and they can branch further and
      further from there. I want the visuals to look like a tree as well, or
      something like a talent progression."

   ★ THIS IS THE ONE FILE TO EDIT to change the shape. Add a branch, rename
   one, move a field — it is a table, like RANKS in data/missions.js and
   PLACES in data/places.js, and nothing else in the Pavilion restates it.

   ★ THE SHAPE EXISTS BEFORE THE COURSES DO. A branch with nothing on it is
   drawn anyway, as a bud that says so. That is the point of it: "we can
   deal with the actual coursework itself as long as we have a solid
   foundation in place to put them." A tree that only grew where somebody
   had already written a course would be a list with roots drawn on.

   HOW A COURSE FINDS ITS PLACE: one frontmatter line, `branch: <id>`. It is
   carried through parseCourse → the Board → lessonToMarkdown, so a course
   keeps its place when it is exported, published and received on another
   machine. `track:` is untouched and means what it always meant — the
   author's own label. `branch` is a position on a shared map. Different jobs.

   ⚠ A COURSE WITH NO BRANCH, OR ONE THIS TABLE DOES NOT KNOW, HANGS ON
   "YOUR OWN". It never disappears. Every course a person writes or receives
   is somewhere on the tree — silent absence is the house failure mode.

   ⚠ NOTHING ON THE TREE IS LOCKED, and the rule is older than this file.
   plans/COURSE-PROGRESSION-PLAN.md, settled 2026-08-02: "The gate is on the
   claim, not on the learning... Nothing is ever withheld. Every lesson's
   text, every reading, every book on the shelves is open to anybody at any
   time." Talent trees in games lock their nodes; this one never does. The
   trunk suggests an order by where it sits, and a course that names another
   course as a prerequisite may be SHOWN as coming after it — as a fact,
   linked, never as a refusal. There is no `locked` state below, and npm test
   fails if one appears.

   Pure: no DOM, no imports, no reaching for `data`. The renderer lives in
   ui/course-tree.js and is handed what it needs.
   ================================================================ */

/* ---- THE TRUNK — what everybody needs, whatever they go on to learn ----

   Bottom to top, because that is the order a person meets them: how this
   place works, how to learn anything properly, and how to stand on your
   own feet. The branches grow out of the top of it. */
export const TRUNK = [
  { id: 'trunk.start',    icon: '🧭', label: 'Start here',
    blurb: 'How this place works, and your first book, note and day in it.' },
  { id: 'trunk.learning', icon: '🧠', label: 'Learning to learn',
    blurb: 'How to learn a thing properly — the few ideas you can rebuild from a blank page.' },
  { id: 'trunk.standing', icon: '⛰', label: 'Standing on your own',
    blurb: 'A living that does not cost somebody else, and a life you can carry.' },
];

/* ---- THE BRANCHES — fields, and the fields inside them ----

   `parent: null` means the branch grows straight out of the trunk. Anything
   else names the branch it forks from. Keep them shallow: three levels is a
   field, a discipline and a subject, and a fourth is usually a module.

   THE ORDER IS THE DRAWING, left to right. Science sits in the middle because
   it is the fullest limb — first in the list, it made the whole crown lean off
   the left edge of the panel (seen 2026-09-26). Mathematics sits beside it. */
export const BRANCHES = [
  { id: 'letters',                     parent: null,              icon: '✍', label: 'Letters',
    blurb: 'Reading closely, writing clearly, and other people\'s languages.' },
  { id: 'letters.writing',             parent: 'letters',         icon: '🖋', label: 'Writing' },
  { id: 'letters.languages',           parent: 'letters',         icon: '🗣', label: 'Languages' },

  { id: 'arts',                        parent: null,              icon: '🎨', label: 'The arts',
    blurb: 'Making things that are worth looking at and listening to.' },
  { id: 'arts.drawing',                parent: 'arts',            icon: '✏', label: 'Drawing' },
  { id: 'arts.music',                  parent: 'arts',            icon: '🎵', label: 'Music' },

  { id: 'science',                     parent: null,              icon: '🔬', label: 'Science',
    blurb: 'How the world actually works, tested rather than assumed.' },
  { id: 'science.physics',             parent: 'science',         icon: '⚛', label: 'Physics' },
  { id: 'science.physics.electricity', parent: 'science.physics', icon: '⚡', label: 'Electricity' },
  { id: 'science.chemistry',           parent: 'science',         icon: '⚗', label: 'Chemistry' },
  { id: 'science.biology',             parent: 'science',         icon: '🌿', label: 'Biology' },

  { id: 'math',                        parent: null,              icon: '📐', label: 'Mathematics',
    blurb: 'Number, shape and proof — the language the sciences are written in.' },

  { id: 'tech',                        parent: null,              icon: '💻', label: 'Technology',
    blurb: 'Machines that follow instructions, and how to write the instructions.' },
  { id: 'tech.coding',                 parent: 'tech',            icon: '⌨', label: 'Coding' },
  { id: 'tech.security',               parent: 'tech',            icon: '🔐', label: 'Security' },

  { id: 'hand',                        parent: null,              icon: '🔨', label: 'The hand',
    blurb: 'Making, mending and feeding — the crafts a household runs on.' },
  { id: 'hand.making',                 parent: 'hand',            icon: '🪚', label: 'Making' },
  { id: 'hand.repair',                 parent: 'hand',            icon: '🔧', label: 'Repair' },
  { id: 'hand.cooking',                parent: 'hand',            icon: '🍲', label: 'Cooking' },
];

/* Where anything unplaced goes. Deliberately its own limb rather than a
   branch in the table above: it is not a field, it is the promise that
   nothing a person makes falls off the tree. */
export const OWN = { id: 'own', icon: '🌱', label: 'Your own',
  blurb: 'Anything you wrote or brought in that does not name a place yet. Nothing falls off the tree.' };

/* ---- lookups ------------------------------------------------------------ */
export const ALL_NODES = [...TRUNK, ...BRANCHES, OWN];
export const NODE_IDS = ALL_NODES.map(n => n.id);
export function nodeById(id) { return ALL_NODES.find(n => n.id === id) || null; }
export function isTrunk(id) { return TRUNK.some(t => t.id === id); }
export function childrenOf(id) { return BRANCHES.filter(b => b.parent === (id || null)); }
/* The top-level branches, in the order they fan out from the trunk. */
export const TOP_BRANCHES = BRANCHES.filter(b => b.parent === null);

/* "Science › Physics › Electricity" — the way back up a branch. */
export function pathTo(id) {
  const out = [];
  let n = nodeById(id);
  let guard = 0;
  while (n && guard++ < 12) {
    out.unshift(n);
    n = n.parent ? nodeById(n.parent) : null;
  }
  return out;
}

/* ---- where a course hangs ----------------------------------------------

   Its own `branch`, if this tree knows it. Otherwise "Your own" — never
   nowhere. Takes a course record or a parsed lesson, whichever the caller
   has, since both carry `branch` the same way. */
export function placeOf(course) {
  const b = String((course && course.branch) || '').trim();
  return b && nodeById(b) ? b : OWN.id;
}

/* ---- what state a course is in, and none of them is a lock ----------------

     could    offered, not yet pinned — visible before you own it, which is
              the whole difference between a map and a trophy cabinet
     walking  pinned, with work left
     walked   every module done

   A pinned course is matched to the starter it came from BY TITLE. There is
   no starter id on a pinned course, and adding one for this would be a
   field kept only to be compared. The honest cost, said here: rename your
   copy and the original shows as "could" again beside it — which is true.  */
export const STATES = {
  could:   { label: 'could walk',  note: 'yours to start; nothing is pinned until you press' },
  walking: { label: 'walking',     note: 'opens on the module you are on' },
  walked:  { label: 'walked',      note: 'every module done' },
};
export function courseState(course) {
  const c = course || {};
  if (!c.pinned) return 'could';
  const steps = c.steps || [];
  return steps.length && steps.every(s => s && s.done) ? 'walked' : 'walking';
}

/* What the tree says at the top, pinned like the other notices. Every clause
   is a promise the drawing has to keep. */
export const TREE_NOTICE =
  'The trunk is what everybody needs. The branches are the fields you grow into. '
  + 'Nothing here is locked — you can open any course on any branch today, and a bare branch is '
  + 'only waiting for somebody to write the first one.';

/* A bare branch, in one sentence. The same sentence the empty mission rungs
   carry, deliberately: an absence that explains itself. */
export const BUD_NOTE = 'Nothing written here yet — not hidden, not earned, simply not written.';
