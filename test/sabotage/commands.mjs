/* Break the Today/Records commands (test/systems/commands.mjs) on purpose.
   CLAUDE.md rule 3. Each case edits one file, runs the suite, checks it
   failed for the right reason, and puts the file back. */
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const run = () => {
  try { return { ok: true, out: execSync('node test/systems/commands.mjs', { encoding: 'utf8', stdio: 'pipe' }) }; }
  catch (e) { return { ok: false, out: (e.stdout || '') + (e.stderr || '') }; }
};
if (!run().ok) { console.error('BASELINE IS RED, nothing below means anything.'); process.exit(1); }
const T = 'src/game/systems/today/commands.js', R = 'src/game/systems/records/commands.js';
const CASES = [
  { f: R, name: 'revert ignores a hand edit (overwrites later work)',
    find: '  if (now !== r.after) return', with: '  if (false) return', expect: /the later work is not overwritten/ },
  { f: T, name: 'revert says ok but removes nothing',
    find: '  list.splice(i, 1);\n', with: '', expect: /revert restores the save exactly/ },
  { f: T, name: 'two entries in one millisecond share an id',
    find: 'lastId = Math.max(Date.now(), lastId + 1)', with: 'lastId = 7', expect: /six entries in one millisecond get six ids/ },
  { f: T, name: 'a reminder without a time is written anyway',
    find: "  if (remind && !start) return { ok: false, why: 'reminder-needs-time' };\n", with: '', expect: /a reminder without a time is refused/ },
  { f: T, name: 'plan() drops the remainder silently',
    find: 'more: lines.length - shown.length', with: 'more: 0', expect: /names 4 more/ },
  { f: R, name: 'a note forgets who wrote it',
    find: '  if (by) note.by = by;\n', with: '', expect: /the note says who wrote it/ },
];
let bad = 0;
for (const c of CASES) {
  const original = readFileSync(c.f, 'utf8');
  if (!original.includes(c.find)) { console.log('  ??   ' + c.name + '  (the line to break is not there)'); bad++; continue; }
  writeFileSync(c.f, original.replace(c.find, c.with), 'utf8');
  const r = run();
  writeFileSync(c.f, original, 'utf8');
  if (r.ok) { console.log('  MISS ' + c.name + '  (still green)'); bad++; }
  else if (!c.expect.test(r.out)) { console.log('  ???  ' + c.name + '  (failed for another reason)\n' + r.out.slice(0, 400)); bad++; }
  else console.log('  ok   ' + c.name);
}
if (!run().ok) { console.error('RESTORE FAILED'); process.exit(1); }
console.log(`\n${CASES.length - bad} of ${CASES.length} behaved; restore clean.`);
process.exit(bad ? 1 : 0);
