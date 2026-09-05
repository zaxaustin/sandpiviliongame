/* ================================================================
   [MISSIONS] — the work that is larger than a day, and the ladder it
   stands on.

   Designed 2026-08-07 in plans/MISSION-SYSTEM-PLAN.md and
   plans/MISSION-WORKSPACE-PLAN.md; built 2026-09-04 once the day and
   the course room actually worked, because the handoff's own warning
   was that "missions without a daily loop and a course room will
   become another empty hall."

   THE WORD WAS RESERVED FOR THIS. data/daily-tasks.js has said since
   it was named that "a mission is something you earn... `mission`
   stays unclaimed in KINDS for the graduated thing, whenever that
   arrives", on the steward's line:

     "we can call it daily tasks instead of missions, you cant do
      missions unless you graduate lol"

   plans/THE-THREE-TIERS.md is where the three words were finally told
   apart. In one line each: a DAILY TASK is one day and it is finished;
   a QUEST is the path to graduation and is derived, never stored; a
   MISSION is after graduation and is larger than one life.

   ★ THE GATE IS ON THE CLAIM, NEVER ON THE LEARNING, and that is the
   one sentence this whole file has to keep true. Every mission below —
   its rank, its purpose, its whole plan and every Missing node in it —
   is READABLE BY ANYONE, on a fresh save, before anything. A mission
   you cannot read is a tease, and a locked door with a rumour behind
   it is not this project. What graduation gates is CARRYING A PACKAGE:
   claiming a piece of somebody else's larger work as yours to do.

   That is not a new kind of lock. It is data/tutorial.js rule 3 word
   for word — "the gate is on the claim, never on the learning" — and
   it is why missionGate() below returns a SENTENCE and not a boolean.

   ⚠ NOTHING HERE IS COPIED INTO THE SAVE. The seeds live in this file;
   what a person adds — their own Missing notes, their notebook, which
   packages they took — lives in `data.missions[id]` as an OVERLAY and
   is merged on read by mergeMission(). This is the data.catalogEdits →
   mergedDocs() pattern, and it is chosen because the alternative
   already bit: copying shipped records into the save is how every
   personal book ended up in the catalogue twice on 2026-08-18. A
   mission whose text lives in two places will disagree with itself the
   first time a seed is edited.

   NO XP, NO LEVELS, NO SCORE. From the plan: "There are no XP,
   leaderboards, or personal power scores. Motivation comes from earned
   ability, visible contribution, and the quiet knowledge that the work
   can outlive you."

   Pure: no DOM, no imports, no reaching for `data`. The caller hands
   in a plain store — the same contract as daily-tasks.js, carrying.js
   and tutorial.js, and for the same reason: npm test can then hold
   every rule above rather than trusting it.
   ================================================================ */

/* ---- THE LADDER ------------------------------------------------------

   Ordered easiest to hardest, F → S, from MISSION-SYSTEM-PLAN.md. They
   are "labels of seriousness, not a personal power ladder" — a rank
   describes the WORK, never the person doing it.

   ⚠ ALL SEVEN ARE HERE AND ONLY FOUR ARE SEEDED, deliberately. The plan
   is explicit that the point is to keep "the sky visible while giving
   people a real floor to stand on", so the ladder is shown whole and
   the empty rungs SAY they are empty rather than being hidden — rule 6.
   An empty rung is an honest absence; a ladder that stops at D would be
   a quiet claim that nothing above it exists.

   ⚠ AND SS/SSS ARE NOT HERE AT ALL. The handoff is flat about it: "SS /
   SSS stay out of this slice. Do not implement emergency ranks. Do not
   put them in the Outer UI." npm test fails if either appears.        */
export const RANKS = [
  { id: 'F', scope: 'Your own feet',        horizon: 'months to a few years',
    with: 'yourself, and anyone you ask' },
  { id: 'E', scope: 'A household, a street', horizon: 'weeks to a year',
    with: 'friends, family, one or two helpers' },
  { id: 'D', scope: 'A neighbourhood',       horizon: 'six months to three years',
    with: 'a few neighbours, and some coordination' },
  { id: 'C', scope: 'A region',              horizon: 'one to ten years',
    with: 'small coordinated groups' },
  { id: 'B', scope: 'A continent',           horizon: 'five to twenty-five years',
    with: 'large open collaboration' },
  { id: 'A', scope: 'The whole world',       horizon: 'ten to fifty years',
    with: 'many disciplines at once' },
  { id: 'S', scope: 'Beyond one planet',     horizon: 'fifty years and up',
    with: 'more than one generation' },
];
export const RANK_ORDER = RANKS.map(r => r.id);
export function rankInfo(id) { return RANKS.find(r => r.id === id) || null; }

/* What a mission's status means. Four words, from the workspace plan. */
export const STATUSES = {
  proposed: 'proposed — written down, nobody carrying it',
  active:   'active — somebody is carrying a piece of this',
  carriers: 'needs carriers — the plan is real and the hands are not',
  legacy:   'legacy — carried once, and left in a state somebody could pick up',
};

/* ================================================================
   THE SEEDS.

   Four, so the board is not empty — the same reason
   data/commons-packets.js ships three packets and
   data/starter-courses.js ships two courses. Like those, they are
   honestly attributed to the Pavilion itself and invent no people.

   ⚠ EVERY SEED CARRIES AT LEAST TWO **MISSING** NODES, and that is a
   rule rather than a habit. "What's missing?" is named in
   MISSION-SYSTEM-PLAN.md as "a permanent, first-class section in every
   Mission Workspace so anyone can propose or fill gaps", and a mission
   with nothing missing is either finished or lying. npm test fails on
   a seed with fewer than two.

   THE PLAN TREE IS NESTED AND SHALLOW ON PURPOSE. Two levels is enough
   to say "this large thing, made of these smaller things"; a third
   level is an outline nobody reads.
   ================================================================ */
export const MISSIONS = [
  {
    id: 'f-right-livelihood',
    rank: 'F',
    status: 'proposed',
    title: 'Stand on your own feet, and make one thing another person could walk',
    purpose:
      'Before you can reliably carry a piece of somebody else\'s work, your own life has to be '
      + 'standing up on its own. That means a way of living that does not require deceiving or '
      + 'exhausting anyone — including you — and it means proving you can finish something and '
      + 'hand it on. Those two together are the whole of F rank. Everything above it assumes them.',
    eightfold:
      'Right Livelihood, mostly — a way of earning that does not need harm to sustain itself — held '
      + 'up by Right Effort, which is the unglamorous half: sustained practice rather than one burst '
      + 'of motivation.',
    plan: [
      { title: 'A livelihood that does not cost somebody else',
        body: 'Not a job title and not an income figure. What you actually do for your keep, whether '
            + 'it leaves you attention and energy at the end of the day, and what you would refuse to '
            + 'do for money.',
        children: [
          { title: 'Name the harm you refuse',
            body: 'One line, written down. It is easier to hold a line you have already said out loud.' },
          { title: 'Your livelihood, as it actually is today',
            missing: true,
            /* ★ A MISSING NODE MAY NAME A DOOR (2026-09-05), and this is the
               first one that does. Until today every gap here was a note you
               could read and not act on — which is halfway to the dead drop
               this board exists to remove. The fifth fold has a ladder in the
               Keep built exactly for this answer, and `courses/right-
               livelihood.course.md` walks somebody to it. */
            door: { open: 'openFold', arg: 'livelihood',
                    label: '☸ The Right Livelihood ladder' },
            body: 'Nobody but you can write this, and the Pavilion is not going to guess at it. What '
                + 'you live on, what it costs you, and what you would change first. The fifth fold\'s '
                + 'ladder in the Keep is where it goes, and it is never finished — you write where you '
                + 'honestly are and one small way to push it, and come back whenever you like.' },
        ] },
      { title: 'One course of your own, walked to the end and made usable by a stranger',
        body: 'Designed by you, finished by you, and then edited until somebody who never met you '
            + 'could follow it. That last step is the one that turns a private habit into something '
            + 'transmissible — see the ready-for-others checklist on any course you wrote.',
        children: [
          { title: 'The thing it produces, actually produced',
            body: 'A course that claims an artifact and never made one is a syllabus.' },
        ] },
      { title: 'A sitting practice that keeps a record',
        missing: true,
        body: 'NOT BUILT, and named here rather than hidden. The steward\'s own account of this rank '
            + 'starts with stillness — sit, settle, and find it is worth sitting. But pressing M in '
            + 'the Pavilion today only changes your posture: nothing is timed, nothing is counted, '
            + 'nothing is kept. So there is no honest way for this half of the rank to be met yet, '
            + 'and saying so is better than a checkbox that means nothing. It is the next thing.' },
    ],
    packages: [
      { id: 'f-note', where: 'note', title: 'Write the livelihood note',
        body: 'One page. What you live on, what it costs, and the harm you refuse. Nobody reads it '
            + 'but you unless you decide otherwise.' },
      { id: 'f-course', where: 'course', title: 'Start one course of your own',
        body: 'Not a big one. A real one, that you would actually walk.' },
      { id: 'f-walk', where: 'desk', title: 'Walk it to the artifact it promises',
        body: 'The making is the point; the modules are scaffolding around it.' },
      { id: 'f-ready', where: 'course', title: 'Make it ready for somebody else',
        body: 'The standard\'s checklist is on the course itself, open, on anything you wrote.',
        },
    ],
  },

  {
    id: 'e-local-loop',
    rank: 'E',
    status: 'proposed',
    title: 'Keep one useful thing running, in the place you actually live',
    purpose:
      'The first step outward, and the hard part is not knowledge — almost everything here is '
      + 'already written down somewhere. The hard part is that it keeps going after the week you '
      + 'were excited about it. One loop, household scale, that works because you keep it working.',
    eightfold:
      'Right Action, in the plainest sense: conduct that does not harm, done at the size of a street '
      + 'rather than a slogan. Right Effort again for the part where it is February and nobody is '
      + 'watching.',
    plan: [
      { title: 'Pick one loop, and only one',
        body: 'A shared tool shelf. A compost or food-scrap loop. A water habit that saves a real '
            + 'number of litres. A small free library box. The list is examples, not a menu — the '
            + 'test is that one person plus an occasional helper can actually keep it alive.',
        children: [
          { title: 'Which loop, and why that one here',
            missing: true,
            body: 'Depends entirely on where you live and what is already missing there. This is '
                + 'yours to write, and the Pavilion has no business choosing it.' },
        ] },
      { title: 'Make the repair before it breaks',
        body: 'Every loop has one predictable failure — the bin nobody empties, the tool nobody '
            + 'returns, the box that fills with rubbish. Decide now what happens then, while it is '
            + 'still cheap to decide.' },
      { title: 'Write down what it costs to keep',
        body: 'Minutes a week, money a year, and whose attention. A loop whose cost is unwritten is '
            + 'one nobody else can ever take over.',
        children: [
          { title: 'Who else touches it',
            missing: true,
            body: 'Even a one-person loop usually has a second person in it somewhere. Naming them '
                + 'is the difference between a habit and a thing that survives you being ill.' },
        ] },
    ],
    packages: [
      { id: 'e-pick', where: 'note', title: 'Name the loop, in one sentence' },
      { id: 'e-cost', where: 'note', title: 'Write down what a year of it costs' },
      { id: 'e-repair', where: 'note', title: 'Decide the one repair in advance' },
      { id: 'e-help', where: 'world', title: 'Ask one person to help once',
        body: 'Once. Not a committee, and not a commitment from them.' },
    ],
  },

  {
    id: 'd-survives-you',
    rank: 'D',
    status: 'carriers',
    title: 'A neighbourhood good that keeps working when you step back',
    purpose:
      'The step where the work stops being yours. Soil, water, food, or knowledge — at the scale of '
      + 'a few streets, run so that it does not quietly die the month you are busy. Most projects at '
      + 'this size fail on the hand-off, not on the idea, which is why the hand-off note is a real '
      + 'piece of work here rather than an afterthought.',
    eightfold:
      'Right Action carried past your own doorstep, and Right Speech — because at this size most of '
      + 'the work is talking to people who did not ask you to start anything, truthfully and without '
      + 'making enemies of them.',
    plan: [
      { title: 'A good that a few neighbours could continue',
        body: 'A shared growing patch, a rainwater or greywater habit, a repair table, a seed or '
            + 'tool library that outlives its founder. The measure is not size; it is whether it is '
            + 'still there in three years with somebody else\'s hands on it.',
        children: [
          { title: 'Who the neighbours actually are',
            missing: true,
            body: 'Names, not "the community". A plan addressed to nobody in particular is addressed '
                + 'to nobody.' },
        ] },
      { title: 'The hand-off note, written early',
        body: 'How it works, what it costs, what has already been tried and failed, and who to ask. '
            + 'Written while you still remember the boring parts — not at the end, when you are '
            + 'leaving and everything obvious to you is invisible to them.' },
      { title: 'Step back on purpose, once, before you have to',
        body: 'A fortnight where somebody else holds it while you are still reachable. That is the '
            + 'only real test of the note above.',
        children: [
          { title: 'What happened the first time you were away',
            missing: true,
            body: 'Unwritable in advance, and the single most useful thing this mission can leave '
                + 'behind for whoever tries it next.' },
        ] },
    ],
    packages: [
      { id: 'd-name', where: 'note', title: 'Name the good, and the few streets it serves' },
      { id: 'd-note', where: 'note', title: 'Write the hand-off note',
        body: 'First-class work, not paperwork at the end.' },
      { id: 'd-away', where: 'world', title: 'Plan one fortnight away, on purpose' },
    ],
  },

  /* ⚠ C IS A CARD, NOT A WORKSPACE, and it says so out loud. The handoff:
     "One paragraph + 'workspace for C+ comes after F-rank carriers exist'.
     Do not fake a full plan tree." A convincing-looking plan nobody has
     thought through is worse than an honest paragraph — it is a door onto
     nothing, which is the failure this project keeps naming. */
  {
    id: 'c-regional',
    rank: 'C',
    status: 'proposed',
    readOnly: true,
    title: 'A region that can feed and repair itself',
    purpose:
      'Everything at this scale is already technically possible and almost none of it is done: '
      + 'growing, storing, moving and mending the ordinary things a region needs, arranged so that a '
      + 'bad year is survivable. It is not a knowledge problem. It is a coordination problem, and it '
      + 'needs people who have already finished something smaller.',
    eightfold:
      'All eight, honestly — which is the reason it is not open yet rather than a compliment.',
    plan: [],
    packages: [],
    note:
      'There is no workspace here yet, and that is deliberate. A plan tree at this scale written by '
      + 'nobody who has carried a D-rank piece would be fiction with a checklist on it. This rank '
      + 'opens when there are people who have done the smaller work and want somewhere to put it.',
  },
];

export const MISSION_IDS = MISSIONS.map(m => m.id);
export function missionById(id) { return MISSIONS.find(m => m.id === id) || null; }
export function missionsAtRank(rank) { return MISSIONS.filter(m => m.rank === rank); }

/* ---- ★ THE GATE ------------------------------------------------------

   ONE DERIVED CHECK, AND NO SECOND STORE. `data.tutorial.graduated` is
   written by the tutorial's Stage 5 against readyChecks() — five rows,
   three derived and two the visitor's own honest judgement. That flag
   already exists, it already means "you made a thing, finished it, and
   made it usable by someone who was never here", and inventing a
   `data.rank` beside it would be two answers to one question.

   IT RETURNS A SENTENCE, NEVER A BARE FALSE. A greyed button with no
   explanation is the house failure mode; a refusal that names what it
   is waiting for is the cure. Rule 5.

   ⚠ READ THE NAME OF THIS FUNCTION CAREFULLY. It does not gate reading.
   Nothing in this file gates reading. It answers one question — may this
   person CARRY a package — and every caller that uses it for anything
   else is a bug.                                                        */
export function missionGate(store) {
  const s = store || {};
  const graduated = !!(s.tutorial && s.tutorial.graduated);
  return {
    open: graduated,
    /* Said in the second person, because it is addressed to somebody
       standing in front of a button that will not move. */
    why: graduated
      ? 'You have made a course of your own and made it usable by somebody who was never here. '
        + 'Carrying a piece of this is yours to take on.'
      : 'Carrying a piece of somebody else\'s work waits on one thing: a course of your own, walked '
        + 'to the end and edited until a stranger could follow it. Nothing else here is locked — read '
        + 'all of it, add to what is missing, and take any of it into your own day.',
  };
}

/* ---- YOUR HALF, MERGED ON READ ---------------------------------------

   The overlay. `data.missions[id]` holds ONLY what you added, and this
   is the one place the two halves meet — mergedDocs() in store.js is the
   same shape and exists for the same reason.

   The seeded Missing nodes and yours are one list to a reader, and two
   different things to the code: `mine:true` marks the ones you can
   delete, because deleting somebody else's stated gap would be editing
   the mission rather than working on it.                               */
export function overlayOf(store, id) {
  const all = (store && store.missions) || {};
  const o = all[id] || {};
  return {
    missing: Array.isArray(o.missing) ? o.missing : [],
    notebook: Array.isArray(o.notebook) ? o.notebook : [],
    took: (o.took && typeof o.took === 'object') ? o.took : {},
  };
}

/* Every Missing node a reader should see: the seeded ones, in plan order,
   then the ones this person added. Flat on purpose — "what is missing" is
   a list you scan, not a tree you navigate. */
export function missingOf(mission, overlay) {
  const m = mission || {}, o = overlay || { missing: [] };
  const out = [];
  const walk = (nodes, path) => {
    for (const n of (nodes || [])) {
      if (n.missing) out.push({ title: n.title, body: n.body || '', under: path, mine: false,
                                door: n.door || null });
      if (n.children) walk(n.children, n.title);
    }
  };
  walk(m.plan, '');
  for (const own of (o.missing || [])) {
    out.push({ title: own.text || '', body: '', under: own.node || '', mine: true, at: own.at || '',
               door: null });
  }
  return out;
}

/* Whether a package has already been taken, and as what. Returns null
   rather than false so a caller can say "already on today" and mean it. */
export function tookOf(overlay, packageId) {
  const t = (overlay && overlay.took) || {};
  return t[packageId] || null;
}

/* ---- THE NOTICE, HELD AS A CONSTANT ----------------------------------
   So npm test can pin the wording, the same way TASKS_NOTICE is pinned.
   Every clause is load-bearing: readable by anyone, no score, and the
   one thing that actually waits. */
/* ⚠ IT DOES NOT RESTATE THE GATE, and the first version did. On screen the
   notice ended "the one thing that waits is carrying a piece of somebody
   else's work..." and missionGate().why opened, two lines below it, with
   "Carrying a piece of somebody else's work waits on one thing..." — the same
   paragraph twice, which is the bug found by screenshot on 2026-08-15 and
   committed again here by the same person who wrote that comment. The notice
   says what missions ARE; the gate says what waits. One each. */
export const MISSIONS_NOTICE =
  'Missions are the work that outlasts a day, and most of them outlast a person. All of it is open '
  + 'to read — every rank, every plan, and what is still missing from it. '
  /* ★ AND THE ONE THING A STRANGER CAN DO ON THEIR FIRST MINUTE (2026-09-05).
     Adding to what is missing needs no graduation, no account and no skill — it
     is the lowest-barrier contribution in the whole Pavilion, it has worked
     since the board was built, and this notice said only that the missions
     could be READ. Somebody who can help was being told they could look. */
  + 'Adding to what is missing is open to you today, before anything — you do not have to have '
  + 'earned it and nobody has to agree. Nothing here is scored, nothing here is a race, and no rank '
  + 'is ever put on a person.';
