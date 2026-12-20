/* Break the watch suite (test/systems/watch.mjs) on purpose. CLAUDE.md rule 3.
   A case may name another suite (`suite`): the C2 commands live in
   test/systems/commands.mjs.
   Each case edits one file in place, runs the suite, checks it failed FOR THE
   RIGHT REASON, and puts the file back. Slice C2's rules, plus C1's line. */
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const WATCH = 'test/systems/watch.mjs', COMMANDS = 'test/systems/commands.mjs',
  INTENTS = 'test/systems/intents.mjs', SMOKE = 'test/smoke.mjs';
const run = (suite = WATCH) => {
  try { return { ok: true, out: execSync('node ' + suite, { encoding: 'utf8', stdio: 'pipe' }) }; }
  catch (e) { return { ok: false, out: (e.stdout || '') + (e.stderr || '') }; }
};
for (const suite of [WATCH, COMMANDS, INTENTS, SMOKE]) {
  const base = run(suite);
  if (!base.ok) { console.error('BASELINE IS RED (' + suite + '), nothing below means anything.\n' + base.out); process.exit(1); }
}
console.log('baseline: green\n');

const W = 'src/game/data/watch.js';
const E = 'electron/watch.cjs';
const C = 'src/game/systems/today/commands.js';
const I = 'src/game/data/intents.js';
const P = 'src/game/data/places.js';
const CASES = [
  { f: W, name: 'every missed point rings, not only the latest (three taps at once)',
    find: 'const last = due[due.length - 1];', with: 'const last = due[0];',
    expect: /opened after the block: ask "done\?" ONCE/ },
  { f: W, name: 'a 🎯 block still rings its bell beside the start check-in',
    find: '      continue;\n    }\n    if (!e.remind || e.reminded || !e.start) continue;',
    with: '    }\n    if (!e.remind || e.reminded || !e.start) continue;',
    expect: /its bell is superseded by the start check-in/ },
  { f: W, name: 'the middle is asked of a short block',
    find: 'if (f - s >= MID_MIN_BLOCK)', with: 'if (f - s >= 0)',
    expect: /is not interrupted in the middle/ },
  { f: W, name: 'an answered end is asked anyway',
    find: 'const answered = e.kept && last.point === \'end\';', with: 'const answered = false;',
    expect: /an end already answered \(from the calendar\) is not asked/ },
  { f: E, name: 'the idle hold is removed: a check-in rings at an empty desk',
    find: '      if (idle >= IDLE_HOLD_S) continue;', with: '',
    expect: /AWAY: a bell you set still rings; the check-in WAITS/ },
  { f: E, name: 'the bell is held too while away (you asked for that time)',
    find: '    if (CHECKIN_KINDS.has(it.kind)) {', with: '    if (true) {',
    expect: /AWAY: a bell you set still rings/ },
  { f: E, name: 'the clock becomes a general notifier (a kind nobody defined)',
    find: "const KINDS = new Set(['remind', 'start', 'checkin', 'end']);", with: "const KINDS = new Set(['remind', 'start', 'checkin', 'end', 'spy']);",
    expect: /accepts exactly the kinds that exist/ },
  { f: E, name: 'the clock reads what you are doing, not only that you are away',
    find: 'powerMonitor.getSystemIdleTime();', with: 'powerMonitor.getSystemIdleState(60);',
    expect: /ONE number, the idle seconds/ },
  { f: C, suite: COMMANDS, name: 'the bar\'s agenda rings a 🎯 block\'s bell beside its check-ins',
    find: "(e.watch && canWatch(e) ? ' 🎯' : e.remind ? ' 🔔' : '')", with: "(e.remind ? ' 🔔' : '')",
    expect: /a 🎯 block shows 🎯 and not 🔔/ },
  { f: C, suite: COMMANDS, name: 'a halfway answer is recorded as the verdict on the block',
    find: "if (point === 'end') e.kept = answer;", with: "e.kept = answer;",
    expect: /a mid answer is kept in the history and sets no "kept"/ },
  { f: C, suite: COMMANDS, name: 'a moved 🎯 block keeps its old asking (never asked at the new time)',
    find: "delete e.rung", with: "void 0",
    expect: /moveEvent clears the asking/ },
  /* ---- slice C2b: where, drift's table, and "keep me on it" ---- */
  { f: W, name: 'the room guess goes back to prefixes ("Get ready" -> reading)',
    find: 'const k = w && WHERE_WORDS[w];',
    with: 'const k = w && (WHERE_WORDS[w] || (Object.entries(WHERE_WORDS).find(([x]) => w.startsWith(x)) || [])[1]);',
    expect: /EXACT words/ },
  { f: W, name: 'a room that no longer exists falls back to the guess, silently',
    find: ": { key: '', how: 'gone', was: e.where };", with: ": { key: guessWhere(e.title, places), how: 'guess' };",
    expect: /a room that no longer exists is SAID/ },
  { f: C, suite: COMMANDS, name: '🎯 with no end is let through on a new entry',
    find: "if (watch && !canWatch({ date, start, end })) return { ok: false, why: 'watch-needs-start-and-end' };", with: '',
    expect: /an entry with no end and 🎯 is refused whole/ },
  { f: C, suite: COMMANDS, name: '"back to the guess" stores an empty room instead of removing the field',
    find: "if (where === null) delete e.where; else e.where = where;", with: "e.where = where === null ? '' : where;",
    expect: /null goes back to the guess/ },
  { f: I, suite: INTENTS, name: '"keep me on it" is stripped everywhere, eating the end of a note',
    find: "const textE = keep ? text.replace(KEEP, '').trim() : text;", with: "const textE = keep ? (text = text.replace(KEEP, '').trim()) : text;",
    expect: /a NOTE that ends in the words keeps them/ },
  { f: I, suite: INTENTS, name: 'with no end time, the 🎯 is dropped quietly',
    find: "' 🔔' + (keep ? ' · 🎯 needs an end time, so no check-ins (say “' + s.start + '–…”)' : '')", with: "' 🔔'",
    expect: /with no end, the entry is offered WITHOUT 🎯 and the preview says why/ },
  { f: P, suite: SMOKE, name: 'a place loses the panel it declares (the drift line could not see you there)',
    find: "door: 'openPlanner', ov: 'planOv',", with: "door: 'openPlanner',",
    expect: /'planner' opens a panel but declares none/ },
  { f: P, suite: SMOKE, name: 'a place declares a panel that is not in index.html',
    find: "ov: 'labOv',", with: "ov: 'labPanelOv',",
    expect: /'lab' says its panel is #labPanelOv, which is not an element/ },
];

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let bad = 0;
for (const c of CASES) {
  const original = readFileSync(c.f, 'utf8');
  const re = new RegExp(esc(c.find));
  if (!re.test(original)) { console.log('  ??   ' + c.name + '  (the line to break is not there)'); bad++; continue; }
  writeFileSync(c.f, original.replace(re, () => c.with), 'utf8');
  const r = run(c.suite);
  writeFileSync(c.f, original, 'utf8');
  if (r.ok) { console.log('  MISS ' + c.name + '  (still green)'); bad++; }
  else if (!c.expect.test(r.out)) { console.log('  ???  ' + c.name + '  (failed, but for another reason)\n' + r.out.slice(0, 600)); bad++; }
  else console.log('  ok   ' + c.name);
}
for (const suite of [WATCH, COMMANDS, INTENTS, SMOKE]) {
  const after = run(suite);
  if (!after.ok) { console.error('\nRESTORE FAILED: ' + suite + ' is red after putting everything back.\n' + after.out); process.exit(1); }
}
console.log(`\n${CASES.length - bad} of ${CASES.length} behaved; restore clean.`);
process.exit(bad ? 1 : 0);
