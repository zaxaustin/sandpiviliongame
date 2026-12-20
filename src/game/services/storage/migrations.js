/* ================================================================
   [THE STORAGE SERVICE] SAVE MIGRATIONS — ROADMAP step 2, 2026-12-20.

   A save written by any earlier Pavilion is brought to today's shape HERE,
   once, by number. Before this file, about forty lazy `if(!data.<field>) …`
   lines ran in entities.js on every boot, and nothing said which save shape
   each was written for; `saveVersion` existed in every save and nothing read
   it (DATA-ARCHITECTURE.md §5).

   THE RULES
   · A migration is `{ to, what, run(data) }`. It runs ONCE, for a save whose
     version is below `to`, and the save is stamped `to` afterwards.
   · Never edit a migration that has shipped. A new change is a NEW entry with
     the next number: some save in the world was written by every version.
   · Migrations may write every field — that is the job — so this block is the
     storage service's MIGRATION ZONE (systems/owners.js), exempt from the write
     ratchet. Nothing else may live inside it.
   · Pure: no DOM, no imports. `npm test` runs it in plain node
     (test/systems/migrations.mjs) against real old save shapes.

   THE VERSION IS READ FROM THE SAVE AS LOADED — never from the merged `data`.
   entities.js builds `data` as Object.assign(freshData(), loaded), so a save
   too old to carry `saveVersion` would otherwise inherit the FRESH number and
   skip the very migration written for it. That trap is why savedVersion()
   takes the loaded object.

   A BRAND-NEW VISITOR STARTS AT 1 TOO (no save → savedVersion(null) is 1),
   so a fresh save and an ancient one take the same road: one path, never a
   fallback path (the scar in data/store.js). freshData() still declares the
   WHOLE shape, nested fields included, because the test suite measures every
   migrated save against that declaration and never against its own output.
   ================================================================ */

/* The version a LOADED save was written at. No save, or no number: 1. */
export function savedVersion(loaded) {
  const v = loaded && Number(loaded.saveVersion);
  return v >= 1 ? Math.floor(v) : 1;
}

export const MIGRATIONS = [
  { to: 2,
    what: 'the lazy lines that lived in entities.js until 2026-12-20, moved verbatim and in order '
        + '(the Kokoro boot lines stayed behind: they must run on EVERY boot, not once)',
    run(data) {
/* ⚠ VERBATIM from entities.js, column 0 on purpose: `git diff --color-moved`
   shows a move, not a rewrite. Each line's own comment names the save shape
   it was written for. */
// Object.assign is a shallow merge — an existing save's `workshop:{docs:[...]}`
// (from before the Research Desk existed) replaces freshData()'s `workshop`
// wholesale, silently dropping the new `research` field. Patch it back in.
if(!data.workshop.research) data.workshop.research=[];
if(!data.readingPos) data.readingPos={};   // where you are in each book — older saves lost this on every reload
if(!Array.isArray(data.carrying)) data.carrying=[]; // the backpack — older saves carried books in `inventory`, lifted across by carryMigrate()
if(!data.ttsSettings) data.ttsSettings={voiceURI:null,rate:0.98}; // older saves predate this field
if(!data.settings) data.settings={carryForwardSparks:false}; // older saves predate this field
if(!data.notes) data.notes=[]; // older saves predate My Notes at the Writing Desk
if(!data.calendar) data.calendar=[]; // older saves predate Sebastian's calendar (BUTLER-SEBASTIAN-PLAN.md)
if(!data.noteMeta) data.noteMeta={}; // folder/tag layer over the notes log (NOTES-AND-LOG-ROOM-PLAN.md step 2) — a side-map keyed by note, touches no note itself
/* May a local model see this note? (data/note-reach.js, 2026-08-08.) A SEPARATE
   store from noteMeta on purpose: noteMeta is on the DATA_MAP ignore list as
   "small, boring, self-evident", and a per-note AI permission is the exact
   opposite — it belongs in Your Data where a person can read it. Absent means
   ASKABLE, so this stays empty until someone deliberately seals something. */
if(!data.noteReach) data.noteReach={};
/* Today's tasks, and the tally (data/daily-tasks.js, 2026-08-08). One list,
   newest first; only the entry whose `taken` is today is live, which is
   computed on read rather than by any timer. */
if(!Array.isArray(data.dailyTasks)) data.dailyTasks=[];
/* THE RESIDENTS' OWN MESSAGES, added 2026-08-16. Lazy-filled like the rest —
   an older save simply has none yet, which is the correct starting state. */
if(!Array.isArray(data.messages)) data.messages=[];
/* SEBASTIAN'S LEDGER, added 2026-12-19: every write he made for you, each with
   its own undo (plans/SEBASTIAN-AT-A-WORD.md §0½.1). An older save has none. */
if(!Array.isArray(data.butlerLog)) data.butlerLog=[];
if(!data.taskStats) data.taskStats={done:0,streak:0,best:0,lastDone:''};
if(!data.personalLibrary) data.personalLibrary=[]; // older saves predate the personal shelf (BETA-BUILD-PLAN.md)
if(!data.hall) data.hall={investigations:[],experiments:[]}; // older saves predate the Science & Research Hall (SCIENCE-RESEARCH-HALL-PLAN.md)
if(!data.hall.experiments) data.hall.experiments=[]; // Phase 3 self-experiments came after Phases 0-2
if(!data.hall.dissections) data.hall.dissections=[]; // kept paper analyses came later still
if(!data.hall.builds) data.hall.builds=[]; // the Bench (2026-08-02) — see plans/UNIVERSAL-REMOTE-PROJECT.md
if(!data.temple) data.temple={folds:{}}; // older saves predate the Eightfold reflection ladder (EIGHTFOLD-PATH-TEMPLE-PLAN.md)
if(!data.curriculum) data.curriculum={}; // older saves predate the Learning Tree (COURSE-PROGRESSION-PLAN.md)
if(!data.paths) data.paths=[]; // older saves predate Paths — ideas you pick up and walk (PHONE-APPS/daily-use)
if(!data.grove) data.grove={plantings:[],seeds:[]}; // older saves predate the Inheritance Hall (BETA-BUILD-PLAN.md §8)
if(!data.grove.seeds) data.grove.seeds=[]; // the pouch came with the seed-propagation half
if(!data.standing) data.standing={}; // your own standing instructions per resident (ADMIN-AND-AUTHORING-PLAN #1)
if(!data.myLessons) data.myLessons=[]; // lessons you wrote yourself, walked beside the built-in Learning Tree (#3)
if(!data.catalogEdits) data.catalogEdits={}; // the steward's corrections to certified catalogue cards (data/store.js applies them)
if(!data.myShelves) data.myShelves=[]; // your own named shelves — the fixed 11 traditions can't fit a real personal library
if(!data.commons) data.commons={received:[],published:[],taken:{}}; // older saves predate the Commons Table (data/visibility.js)
if(!data.commons.taken) data.commons.taken={};
/* THE WALK — and THREE FIELDS, deliberately. `started` is the one press that
   says you chose to be walked through; `ready` holds the two judgements about
   your own course that no code can make; `graduated` is the local record.
   WHICH STAGE YOU ARE ON IS NOT HERE and never will be — it is derived from
   badges, tasks, lessons and the shelf on every render. Two progress systems
   that must agree is rule 4's exact shape, and npm test fails on a fourth
   field. See data/tutorial.js. */
if(!data.tutorial) data.tutorial={ started:'', ready:{}, graduated:null };
if(!data.tutorial.ready) data.tutorial.ready={};
    } },
];

export const LATEST = MIGRATIONS.reduce((v, m) => Math.max(v, m.to), 1);

/* Bring `data` from version `from` to LATEST, in order. A save from a NEWER
   Pavilion (version above LATEST) is left alone and keeps its number — never
   downgraded, because a downgrade would let the next newer app skip work. */
export function migrate(data, from = savedVersion(data)) {
  let v = from;
  for (const m of MIGRATIONS) {
    if (m.to <= v) continue;
    m.run(data);
    v = m.to;
  }
  data.saveVersion = v;
  return data;
}
