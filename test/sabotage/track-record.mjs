/* Break the track record suite (test/systems/track-record.mjs) on purpose.
   CLAUDE.md rule 3. Each case edits one file in place, runs the suite, checks
   it failed FOR THE RIGHT REASON, and puts the file back. One case per
   corner-cutting rule, plus the doors, the shelf, the gatherer and storage. */
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const run = () => {
  try { return { ok: true, out: execSync('node test/systems/track-record.mjs', { encoding: 'utf8', stdio: 'pipe' }) }; }
  catch (e) { return { ok: false, out: (e.stdout || '') + (e.stderr || '') }; }
};
const base = run();
if (!base.ok) { console.error('BASELINE IS RED, nothing below means anything.\n' + base.out); process.exit(1); }
console.log('baseline: green\n');

const TR = 'src/game/data/track-record.js';
const ME = 'src/game/data/module-evidence.js';
const CB = 'src/game/ui/course-board.js';
const ENT = 'src/game/entities.js';
const CASES = [
  { f: TR, name: 'RULE 1: a book you only read counts as understood',
    find: 'if (mine.length) {\n      const dates', with: 'if (mine.length || read) {\n      const dates',
    expect: /RULE 1: a book you only READ is not "understood"/ },
  { f: TR, name: 'RULE 2: a ticked module counts as finished',
    find: 'finished: ck.total > 0 && ck.done === ck.total,', with: 'finished: !!s.done || (ck.total > 0 && ck.done === ck.total),',
    expect: /RULE 2: every module TICKED and no evidence → nothing finished/ },
  { f: ME, name: 'RULE 3: the gatherer counts the model\'s notes again (the bug B1 fixed)',
    find: 'filter(n => n && !isAiNote(n)) : [];\n}', with: 'filter(n => !!n) : [];\n}',
    expect: /RULE 3: a book with only the MODEL'S notes is not understood|moduleEvidence counts 0 of the model's notes/ },
  /* TWO GUARDS on a drafted course, and the first run of this file showed
     breaking one alone was invisible. Each now has its own case. */
  { f: TR, name: 'RULE 3: a drafted course falls through into your subjects',
    find: "a course drafted with ' + (str(c.by.model) || 'a model'), link: door });\n      continue;",
    with: "a course drafted with ' + (str(c.by.model) || 'a model'), link: door });",
    expect: /a drafted course, even walked, adds no subject of yours/ },
  { f: TR, name: 'RULE 3: isYourCourse forgets that a model drafted it',
    find: '  if (isAiNote(c)) return false;\n  return !c.by', with: '  return !c.by',
    expect: /a drafted course is never yours, even when it carries your name/ },
  { f: TR, name: 'RULE 4: corrections are dropped',
    find: "if (!e || !e.closed || !CORRECTING_OUTCOMES[e.outcome] || !str(e.predicted)) continue;",
    with: "if (true) continue;",
    expect: /RULE 4: the two steps reality corrected are credits/ },
  { f: TR, name: 'RULE 5: a total sneaks into the record',
    find: '    unknown,\n    more,\n  };', with: '    unknown,\n    more,\n    totalNotes: 3,\n  };',
    expect: /RULE 5: no key is a rate\/score\/total/ },
  { f: TR, name: 'subjects merge: from stops being part of the key',
    find: "const key = from + ':' + clean.toLowerCase();", with: "const key = clean.toLowerCase();",
    expect: /still three subjects|every subject key is unique/ },
  { f: TR, name: 'subjects sorted by volume instead of a fixed order',
    find: '.sort((a, b) => (ORDER[a.from] - ORDER[b.from]) || a.label.localeCompare(b.label))',
    with: '.sort((a, b) => (b.made.length + b.read.length) - (a.made.length + a.read.length))',
    expect: /FIXED order/ },
  { f: TR, name: 'a door names a function that is not a window export',
    find: "link: { fn: 'openLab' } });\n  }\n\n  /* ---- corrections", with: "link: { fn: 'openHallOfNothing' } });\n  }\n\n  /* ---- corrections",
    expect: /openHallOfNothing\(\) is a window export/ },
  { f: TR, name: 'the cap stops naming its remainder',
    find: 'if (list.length > CAP) { more[name] = list.length - CAP;', with: 'if (list.length > CAP) {',
    expect: /names the 3 it left out/ },
  { f: TR, name: 'the shelf is read from the save even when the Library hands one in',
    find: 'const shelf = (Array.isArray(o.books) ? o.books :', with: 'const shelf = (false ? o.books :',
    expect: /opts\.books \(Store\.allDocs\(\)\) is what the shelf is/ },
  { f: TR, name: 'a book off the shelf is silently dropped',
    find: "  if (offShelf) {\n    unknown.push(", with: "  if (false) {\n    unknown.push(",
    expect: /notes on a book that left the shelf: not listed \(no door\), and SAID/ },
  { f: TR, name: 'a friction note (fix: …) is listed as something you made',
    find: '    if (isFriction(n)) continue;\n', with: '',
    expect: /a friction note \(fix: …\) is not "made"/ },
  { f: CB, name: 'the Board goes back to counting every note on a book',
    find: "return moduleChecklist(s, moduleEvidence(data, c, i, { haveBook: !!(slug && Store.getDoc(slug)) }));",
    with: "return moduleChecklist(s, { bookNotes: (slug && data.bookNotes && data.bookNotes[slug] || []).length });",
    expect: /checklistFor\(\) takes its evidence from moduleEvidence\(\)/ },
  { f: ENT, name: 'the save starts storing a track record',
    find: 'export function freshData(){ return {', with: 'export function freshData(){ return { trackRecord:{},',
    expect: /freshData\(\) has no track record/ },
];
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let bad = 0;
for (const c of CASES) {
  const original = readFileSync(c.f, 'utf8');
  const re = new RegExp(esc(c.find));
  if (!re.test(original)) { console.log('  ??   ' + c.name + '  (the line to break is not there)'); bad++; continue; }
  writeFileSync(c.f, original.replace(re, () => c.with), 'utf8');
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
