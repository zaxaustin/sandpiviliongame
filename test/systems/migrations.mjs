/* ================================================================
   test/systems/migrations.mjs — every save the Pavilion ever wrote comes
   back in today's shape, once, by number (ROADMAP step 2).
   Plain node. Run by `npm test`.

   It runs THE REAL LOAD: the lines of entities.js between the `data`
   declaration and the first registration, sliced out of the source and run
   with the real migrations module. entities.js reaches the DOM and cannot be
   imported here; a copy of its load typed into this file would test the copy.

   The saves are SHAPES, never content (CLAUDE.md rule 1 is about whose data,
   and the steward's own save is here as its field list only):
     · a new visitor (no save at all)
     · July: what the beta.1 installer wrote (the shape preflight.mjs boots)
     · August: before hall.dissections/builds, grove.seeds, commons.taken,
       tutorial.ready and workshop.research, with the neural voice switched on
     · the steward's OWN save, as the desktop app last wrote it (6 Sep 2026):
       its field list was read on 2026-12-20 from a copy of the app's Local
       Storage, keys and types only. Every declared field but butlerLog.
     · beta.8: a fully filled version-1 save, which is what beta.8 writes
   ================================================================ */
import { readSource, freshSaveFrom, stripCommentsKeepLines } from '../_source.mjs';
import { MIGRATIONS, LATEST, migrate, savedVersion } from '../../src/game/services/storage/migrations.js';

let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error('✗ migrations: ' + msg); } };
const C = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));

/* ---- the real load, out of entities.js ---- */
const ent = readSource(new URL('../../src/game/entities.js', import.meta.url));
const fresh = () => freshSaveFrom(ent, [{ id: 'ollama' }]);
if (!fresh()) { console.error('✗ migrations: could not build freshData() from entities.js; the reader has drifted'); process.exit(1); }
const L = ent.split('\n');
const LOAD = 'const loaded = Store.load();';
const DECL = 'export const data = Object.assign(freshData(), loaded || {});';
const iLoad = L.indexOf(LOAD), iDecl = L.indexOf(DECL);
const iEnd = L.findIndex((l, i) => i > iDecl && l.startsWith('Store.register'));
if (iLoad < 0 || iDecl !== iLoad + 1 || iEnd < 0) {
  console.error('✗ migrations: entities.js no longer loads the save as\n    ' + LOAD + '\n    ' + DECL
    + '\n  This suite runs those lines. If the load changed on purpose, change the slice here in the same commit.');
  process.exit(1);
}
const BOOT = L.slice(iDecl + 1, iEnd).join('\n');
/* One app start. `freshOverride` lets a check pretend freshData() carries a
   newer number, which is the trap the version-from-the-loaded-save rule exists for. */
function boot(loaded, freshOverride = {}) {
  const data = Object.assign(Object.assign(fresh(), freshOverride), loaded || {});
  new Function('data', 'loaded', 'migrate', 'savedVersion', BOOT)(data, loaded, migrate, savedVersion);
  return data;
}

/* ---- the saves ---- */
const JULY = {
  seenWelcome: true, pos: { scene: 'study', x: 6, y: 5 }, name: 'Zac', steps: 412, day: 5,
  notes: [{ id: 'n1', title: 'An old note', body: 'written before any of this existed', date: '2026-07-11' }],
  curriculum: { 'found-1': { steps: { 0: true, 1: true } } },
  personalLibrary: [{ slug: 'old1', title: 'A Book From Before', tradition: 'Personal', personal: true }],
  ttsSettings: { voiceURI: null, rate: 0.98 },
  aiConnections: [], activity: [{ date: '2026-07-11', text: 'an old entry' }], inventory: ['old1'],
};
const AUGUST = {
  saveVersion: 1, notes: [{ id: 'n2', title: 'August' }], calendar: [],
  workshop: { docs: [{ id: 'd1' }] },
  hall: { investigations: [{ id: 'i1' }], experiments: [] },
  grove: { plantings: [{ id: 'p1' }] },
  commons: { received: [], published: [{ id: 'c1' }] },
  tutorial: { started: '2026-08-20', graduated: null },
  temple: { folds: { right_view: 2 } },
  ttsSettings: { voiceURI: 'v', rate: 1, engine: 'kokoro', kokoroVoice: 'af_heart', kokoroReady: true },
};
const A = [], O = {};
const STEWARD_SEPT = {   // field list of the steward's real save; values are empty on purpose
  saveVersion: 1, fish: 0, fishLog: A, read: O, bookNotes: O, planner: O, notes: A, courses: A, calendar: A,
  noteMeta: O, noteReach: O, dailyTasks: A, taskStats: { done: 0, streak: 0, best: 0, lastDone: '' },
  personalLibrary: A, pos: { scene: 'study', x: 0, y: 0 }, aiConnections: A, agentMemory: O, chatNotes: O,
  workshop: { docs: A, research: A }, grantProjects: A, waypoints: A, activityLog: A, badges: O,
  tutorial: { started: '', ready: O, graduated: null }, bookRequests: A, inventory: A, reviewQueue: A,
  ideas: A, paths: A, hall: { investigations: A, experiments: A, dissections: A, builds: A },
  temple: { folds: O }, curriculum: O, myShelves: A, myLessons: A, standing: O, bookMarks: O,
  courseWork: O, courseArtifacts: O, missions: O, study: null, carrying: A, readingPos: O, catalogEdits: O,
  grove: { plantings: A, seeds: A }, commons: { received: A, published: A, taken: O }, messages: A,
  ttsSettings: { voiceURI: '', rate: 1, engine: 'kokoro', kokoroVoice: '', kokoroReady: true },
  settings: { carryForwardSparks: false }, seenWelcome: true,
};
const BETA8 = (() => { const d = boot(null); d.saveVersion = 1; d.notes = [{ id: 'n8', title: 'beta.8' }]; return C(d); })();
const SAVES = { 'a new visitor': null, 'July (beta.1)': JULY, 'August': AUGUST,
  "the steward's own save (Sep)": STEWARD_SEPT, 'beta.8': BETA8 };

/* ---- 1 · the list itself ---- */
ok(MIGRATIONS.length >= 1 && MIGRATIONS[0].to === 2, 'the first migration is to version 2 (version 1 is freshData()\'s stamp)');
MIGRATIONS.forEach((m, i) => {
  if (i) ok(m.to === MIGRATIONS[i - 1].to + 1, `migration ${m.to} follows ${MIGRATIONS[i - 1].to}: numbers are consecutive, never skipped or reordered`);
  ok(typeof m.run === 'function' && typeof m.what === 'string' && m.what.length > 20, `migration ${m.to} says WHAT it does, in a sentence`);
});
ok(LATEST === MIGRATIONS[MIGRATIONS.length - 1].to, 'LATEST is the last migration\'s number');
{
  const code = stripCommentsKeepLines(readSource(new URL('../../src/game/services/storage/migrations.js', import.meta.url)));
  ok(!/(^|\n)\s*import\b|\bimport\s*\(/.test(code), 'migrations.js imports nothing: it is pure and runs in plain node');
  ok(!/\b(document|window|localStorage|persist)\b/.test(code), 'migrations.js touches no DOM, no storage and no persist(): it changes the object it is given');
}

/* ---- 2 · every save comes back in the same shape ---- */
const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
/* THE TARGET IS THE DECLARATION, freshData(), and never a booted save. A target
   built by running the migrations is built by the thing under test: drop a line
   from migration 2 and the target loses the field too, and every save "matches"
   it. That is exactly how this suite's first version passed with
   hall.dissections deleted (2026-12-20, caught by breaking it on purpose).
   Fields whose fresh value is an object WITH keys have a shape inside them;
   maps keyed by content (read, planner, standing…) are empty when fresh and
   carry no shape. Derived, never listed. */
const target = fresh();
const NESTED = Object.keys(target).filter((k) => typeOf(target[k]) === 'object' && Object.keys(target[k]).length);
ok(NESTED.length >= 6, `found only ${NESTED.length} nested slices in a fresh save; the shape reader has drifted`);
function shapeMisses(d) {
  const miss = [];
  const cmp = (path, want, got) => {
    if (got === undefined) return miss.push(path + ' is missing');
    if (typeOf(want) !== 'null' && typeOf(want) !== typeOf(got)) miss.push(`${path} is ${typeOf(got)}, should be ${typeOf(want)}`);
  };
  for (const k of Object.keys(target)) {
    cmp(k, target[k], d[k]);
    if (NESTED.includes(k) && typeOf(d[k]) === 'object') for (const k2 of Object.keys(target[k])) cmp(k + '.' + k2, target[k][k2], d[k][k2]);
  }
  return miss;
}
ok(shapeMisses(target).length === 0, 'freshData() has its own shape (the comparison works at all)');
ok(boot(null).saveVersion === LATEST, `a new visitor is stamped ${LATEST}, got ${boot(null).saveVersion}`);

for (const [name, save] of Object.entries(SAVES)) {
  const d = boot(C(save));
  const miss = shapeMisses(d);
  ok(miss.length === 0, `${name}: does not come back in today's shape: ${miss.slice(0, 4).join('; ')}`);
  ok(d.saveVersion === LATEST, `${name}: stamped ${d.saveVersion}, expected ${LATEST}`);
  /* nothing the visitor had is lost or changed */
  for (const [k, v] of Object.entries(save || {})) {
    if (k === 'saveVersion' || k === 'ttsSettings') continue;
    if (typeOf(v) === 'object') {
      for (const [k2, v2] of Object.entries(v)) ok(JSON.stringify(d[k][k2]) === JSON.stringify(v2), `${name}: ${k}.${k2} was changed by the migration`);
    } else ok(JSON.stringify(d[k]) === JSON.stringify(v), `${name}: ${k} was changed by the migration`);
  }
  /* ---- 3 · and the next start changes nothing (idempotent across restarts) ---- */
  const again = boot(C(d));
  ok(JSON.stringify(again) === JSON.stringify(d), `${name}: a second start changed the save; a migration ran twice or is not idempotent`);
}
for (const m of MIGRATIONS) {
  const once = C(boot(null)); const twice = C(once); m.run(twice);
  ok(JSON.stringify(once) === JSON.stringify(twice), `migration ${m.to} run again on a migrated save changes it`);
}

/* ---- 4 · the number is READ, and read from the save as LOADED ---- */
{
  const v2 = C(AUGUST); v2.saveVersion = 2;
  ok(boot(v2).hall.dissections === undefined, 'a save already at version 2 must not run migration 2 again (the number is trusted, so the next migration can rely on it)');
  /* THE TRAP: data = Object.assign(freshData(), loaded). If freshData() one
     day says 2, a save too old to carry a number inherits that 2 from the
     merge. Only reading the LOADED save's number still migrates it.
     The save must hold a PARTIAL nested slice: a save with no `hall` at all
     gets a whole one from the merge, and the trap never springs (the first
     version of this check used the July save and passed with the bug in). */
  const noNumber = C(AUGUST); delete noNumber.saveVersion;
  const d = boot(noNumber, { saveVersion: LATEST });
  ok(Array.isArray(d.hall.dissections) && Array.isArray(d.grove.seeds),
    'a save with NO saveVersion was not migrated once freshData() carries a newer number: the version must come from the save as loaded, never from the merged object');
  const future = C(AUGUST); future.saveVersion = 99;
  const f = boot(future);
  ok(f.saveVersion === 99 && f.hall.dissections === undefined, 'a save from a NEWER Pavilion is left alone and keeps its number (never downgraded)');
}
ok(savedVersion(null) === 1 && savedVersion({}) === 1, 'no save, or no number: version 1');
ok(savedVersion({ saveVersion: 'abc' }) === 1 && savedVersion({ saveVersion: 0 }) === 1 && savedVersion({ saveVersion: -3 }) === 1, 'a nonsense number is version 1');
ok(savedVersion({ saveVersion: '2' }) === 2 && savedVersion({ saveVersion: 2.7 }) === 2, 'a number written as text or with a fraction still reads');

/* ---- 5 · the boot normalisation runs on EVERY start, not once ---- */
for (const [name, save] of [['August', AUGUST], ["the steward's own save", STEWARD_SEPT]]) {
  const d = boot(C(save));
  ok(d.ttsSettings.kokoroReady === false, `${name}: kokoroReady came back true from the save; it says what was on ANOTHER machine's disk`);
  const carried = C(d); carried.ttsSettings.kokoroReady = true;
  ok(boot(carried).ttsSettings.kokoroReady === false, `${name}: on the NEXT start (already migrated) kokoroReady is trusted from the save again`);
}

if (failures) { console.error(`✗ migrations: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ migrations: ${checks} checks — ${Object.keys(SAVES).length} saves (incl. the steward's own shape) reach version ${LATEST}, once, nothing lost`);
