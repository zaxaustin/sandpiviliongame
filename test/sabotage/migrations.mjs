/* Break the migration suite (test/systems/migrations.mjs) on purpose.
   CLAUDE.md rule 3. Each case edits one file in place, runs the suite, checks
   it failed FOR THE RIGHT REASON, and puts the file back. */
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const run = () => {
  try { return { ok: true, out: execSync('node test/systems/migrations.mjs', { encoding: 'utf8', stdio: 'pipe' }) }; }
  catch (e) { return { ok: false, out: (e.stdout || '') + (e.stderr || '') }; }
};
const base = run();
if (!base.ok) { console.error('BASELINE IS RED, nothing below means anything.\n' + base.out); process.exit(1); }
console.log('baseline: green\n');

const MIG = 'src/game/services/storage/migrations.js';
const ENT = 'src/game/entities.js';
const CASES = [
  { f: MIG, name: 'migration 2 loses a line (hall.dissections)',
    find: 'if(!data.hall.dissections) data.hall.dissections=[];', with: '',
    expect: /August: does not come back in today's shape: hall\.dissections is missing/ },
  { f: MIG, name: 'a lazy line becomes an unconditional reset (the visitor\'s notes)',
    find: 'if(!data.notes) data.notes=[];', with: 'data.notes=[];',
    expect: /notes was changed by the migration/ },
  { f: ENT, name: 'the load reads the version from the MERGED object',
    find: 'migrate(data, savedVersion(loaded));', with: 'migrate(data);',
    expect: /version must come from the save as loaded/ },
  { f: MIG, name: 'a migration runs again on a save already at its number',
    find: 'if (m.to <= v) continue;', with: 'if (m.to < v) continue;',
    expect: /must not run migration 2 again/ },
  { f: MIG, name: 'a newer save is downgraded',
    find: 'let v = from;', with: 'let v = Math.min(from, LATEST);',
    expect: /NEWER Pavilion is left alone/ },
  { f: ENT, name: 'the Kokoro reset stops running at boot',
    find: 'data.ttsSettings.kokoroReady=false;', with: '',
    expect: /kokoroReady came back true/ },
  { f: MIG, name: 'migrations.js reaches for the DOM',
    find: 'export function savedVersion(loaded) {', with: 'function _sab(){ return document.title; }\nexport function savedVersion(loaded) {',
    expect: /touches no DOM/ },
  { f: MIG, name: 'migration numbers skip one',
    find: '{ to: 2,', with: '{ to: 3,',
    expect: /first migration is to version 2/ },
  { f: ENT, name: 'the load changes shape and the suite would slice the wrong lines',
    find: 'const loaded = Store.load();', with: 'const loadedSave = Store.load(); const loaded = loadedSave;',
    expect: /no longer loads the save as/ },
];

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let bad = 0;
for (const c of CASES) {
  const original = readFileSync(c.f, 'utf8');
  const re = new RegExp(esc(c.find));
  if (!re.test(original)) { console.log('  ??   ' + c.name + '  (the line to break is not there)'); bad++; continue; }
  writeFileSync(c.f, original.replace(re, c.with), 'utf8');
  const r = run();
  writeFileSync(c.f, original, 'utf8');
  if (r.ok) { console.log('  MISS ' + c.name + '  (still green)'); bad++; }
  else if (!c.expect.test(r.out)) { console.log('  ???  ' + c.name + '  (failed, but for another reason)\n' + r.out.slice(0, 600)); bad++; }
  else console.log('  ok   ' + c.name);
}
const after = run();
if (!after.ok) { console.error('\nRESTORE FAILED: the suite is red after putting everything back.\n' + after.out); process.exit(1); }
console.log(`\n${CASES.length - bad} of ${CASES.length} behaved; restore clean.`);
process.exit(bad ? 1 : 0);
