/* Break the architecture guards (test/architecture.mjs) on purpose.
   CLAUDE.md rule 3. Each case edits one file in place, runs the guard,
   checks it failed FOR THE RIGHT REASON, and puts the file back. The last
   two cases are the other direction: changes that must stay GREEN, because a
   guard that fails on legal code gets switched off. */
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { execSync } from 'node:child_process';

const run = () => {
  try { return { ok: true, out: execSync('node test/architecture.mjs', { encoding: 'utf8', stdio: 'pipe' }) }; }
  catch (e) { return { ok: false, out: (e.stdout || '') + (e.stderr || '') }; }
};
const base = run();
if (!base.ok) { console.error('BASELINE IS RED, nothing below means anything.\n' + base.out); process.exit(1); }
console.log('baseline: green\n');

const OV = 'src/game/ui/overlays.js';
const OWN = 'src/game/systems/owners.js';
const ANCHOR = 'export function openCalendar(){';   // a stable line to add code before

const CASES = [
  { f: OV, name: 'a new write to notes from overlays (the ratchet)',
    find: ANCHOR, with: 'function _sab(){ data.notes.push({}); }\n' + ANCHOR,
    /* the numbers are matched, not typed: this case hard-coded "12; allows 11"
       and stayed red for the WRONG reason after the ratchet fell to 9 */
    expect: /data\.notes is written from outside records (\d+) times; the ratchet allows (\d+)/ },
  { f: OV, name: 'a new write through a mutator two levels deep',
    find: ANCHOR, with: 'function _sab(){ data.hall.builds.splice(0,1); }\n' + ANCHOR,
    expect: /data\.hall is written from outside research/ },
  { f: OV, name: 'a new delete of a field',
    find: ANCHOR, with: 'function _sab(){ delete data.readingPos.x; }\n' + ANCHOR,
    expect: /data\.readingPos is written from outside library/ },
  { f: OV, name: 'a new write to a settings key is charged to the key owner',
    find: ANCHOR, with: 'function _sab(){ data.settings.localBookCap = 9; }\n' + ANCHOR,
    expect: /data\.settings\.localBookCap is written from outside library/ },
  { f: OWN, name: 'a save field loses its owner',
    find: "  badges: 'growth',\n", with: '',
    expect: /save field 'badges' has no owner/ },
  { f: OWN, name: 'an owner names a field that does not exist',
    find: "  badges: 'growth',", with: "  badges: 'growth', ghostField: 'today',",
    expect: /names 'ghostField', which freshData\(\) does not declare/ },
  { f: OWN, name: 'an owner that is not a system',
    find: "  badges: 'growth',", with: "  badges: 'garden',",
    expect: /OWNERS\.badges = 'garden'/ },
  { f: OWN, name: 'a file listed under two systems',
    find: "  growth:    ['data/growth.js',", with: "  growth:    ['data/the-day.js', 'data/growth.js',",
    expect: /'data\/the-day\.js' is listed under both/ },
  { f: OV, name: 'a settings key with no owner',
    find: ANCHOR, with: 'function _sab(){ return data.settings.brandNewKey; }\n' + ANCHOR,
    expect: /data\.settings\.brandNewKey has no owner/ },
  { f: OV, name: 'a mention of a field that is not in the save (typo)',
    find: ANCHOR, with: 'function _sab(){ return data.notez; }\n' + ANCHOR,
    expect: /mentions data\.notez, which is not a save field/ },
  { f: OV, name: 'a WRITE to a field that may only be read (NOT_YET_IN_SAVE)',
    find: ANCHOR, with: 'function _sab(){ data.profile = {}; }\n' + ANCHOR,
    expect: /writes data\.profile, which is only allowed to be READ/ },
  { f: 'src/game/data/the-day.js', name: 'a data/ rule imports UI',
    find: '/*', with: "import { esc } from '../ui/dom.js';\n/*",
    expect: /data\/the-day\.js imports '\.\.\/ui\/dom\.js'/ },
  { f: 'src/game/entities.js', name: 'the load zone marker disappears',
    find: 'export function persist(', with: 'export function persistX(',
    expect: /MIGRATION_ZONES markers not found in entities\.js/ },
  { f: 'src/game/services/storage/migrations.js', name: 'the migrations zone marker disappears',
    find: 'export const LATEST', with: 'export let LATEST',
    expect: /MIGRATION_ZONES markers not found in services\/storage\/migrations\.js/ },
  { f: 'src/game/services/storage/migrations.js', name: 'a write OUTSIDE the MIGRATIONS array counts (the zone is narrow)',
    find: 'export function migrate(', with: 'function _sab(){ data.notes.push({}); }\nexport function migrate(',
    expect: /data\.notes is written from outside records \d+ times[^\n]*\n(?:[^\n]*\n)*?\s+services\/storage\/migrations\.js:\d+/ },
  { f: OWN, name: 'a zone drawn outside the storage service (an exemption anyone can draw)',
    find: 'export const MIGRATION_ZONES = [', with: "export const MIGRATION_ZONES = [\n  { file: 'ui/overlays.js', from: 'export function openCalendar(){', to: 'export function' },",
    expect: /puts a zone in ui\/overlays\.js, which is not the storage service's/ },
  { f: OV, name: 'removing a write without lowering the baseline',
    find: '  data.waypoints.unshift(', with: '  [].unshift(',
    expect: /data\.waypoints fell from 2 to 1 outside writes/ },
  // ---- F · the front doors ----
  { f: 'src/game/systems/research/index.js', name: 'a system loses its front door', remove: true,
    expect: /system 'research' has no front door/ },
  { f: 'src/game/systems/today/index.js', name: 'a door reaches into another system',
    find: "export const SYSTEM", with: "export * from '../../data/growth.js';\nexport const SYSTEM",
    expect: /reaches 'data\/growth\.js', which belongs to growth/ },
  { f: 'src/game/systems/today/index.js', name: 'a door that touches the DOM does not load in node',
    find: "export const SYSTEM", with: "document.title;\nexport const SYSTEM",
    expect: /systems\/today\/index\.js does not load in plain node/ },
  { f: 'src/game/data/records.js', name: 'two modules behind one door export the same name',
    find: '/*', with: 'export const byLine = 1;\n/*',
    expect: /lost 'byLine'/ },
  { f: 'src/game/data/the-day.js', name: 'a module exports a name the door keeps for itself',
    find: '/*', with: 'export const OWNS = 1;\n/*',
    expect: /exports 'OWNS', which the today door uses for itself/ },
  { f: 'src/game/systems/growth/index.js', name: 'a door types what it owns instead of deriving it',
    find: "Object.keys(OWNERS).filter(f => OWNERS[f] === SYSTEM)", with: "['badges', 'trophies']",
    expect: /growth\/index\.js OWNS does not match owners\.js/ },
  // ---- must stay GREEN ----
  { f: OV, name: 'GREEN: a write hidden in a comment is not a write',
    find: ANCHOR, with: '/* data.notes.push({}) */ // data.notes = []\n' + ANCHOR, green: true },
  { f: 'src/game/ui/daily-tasks.js', name: 'GREEN: the owner writing its own field',
    find: 'const stats = ()', with: 'function _sab(){ data.dailyTasks.push({}); }\nconst stats = ()', green: true },
];

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const asRe = s => new RegExp(esc(s).replace(/\\?\n/g, '\\r?\\n'));

let bad = 0;
for (const c of CASES) {
  const original = readFileSync(c.f, 'utf8');
  const re = c.remove ? /^/ : asRe(c.find);
  if (!re.test(original)) {
    if (c.maybeAbsent) { console.log('  --   ' + c.name + '  (pattern not present; skipped)'); continue; }
    console.log('  ??   ' + c.name + '  (the line to break is not there)'); bad++; continue;
  }
  if (c.remove) unlinkSync(c.f); else writeFileSync(c.f, original.replace(re, c.with), 'utf8');
  const r = run();
  writeFileSync(c.f, original, 'utf8');
  if (c.green) {
    if (r.ok) console.log('  ok   ' + c.name);
    else { console.log('  RED  ' + c.name + '  (a legal change failed)\n' + r.out); bad++; }
    continue;
  }
  if (r.ok) { console.log('  MISS ' + c.name + '  (still green)'); bad++; }
  else if (!c.expect.test(r.out)) { console.log('  ???  ' + c.name + '  (failed, but for another reason)\n' + r.out.slice(0, 600)); bad++; }
  else console.log('  ok   ' + c.name);
}
const after = run();
if (!after.ok) { console.error('\nRESTORE FAILED: the guard is red after putting everything back.\n' + after.out); process.exit(1); }
console.log(`\n${CASES.length - bad} of ${CASES.length} behaved; restore clean.`);
process.exit(bad ? 1 : 0);
