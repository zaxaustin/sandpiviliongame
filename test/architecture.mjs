/* ================================================================
   test/architecture.mjs: the modular monolith's guards
   ================================================================
   ARCHITECTURE.md §4 and ROADMAP.md step 1 (Phase A). Run by `npm test`.

     A · ownership: every save field has exactly one owner (both directions)
     B · settings:  every data.settings key has an owner (both directions)
     C · reads:     every data.<field> the code mentions is a real field
     D · RATCHET:   writes to a field from outside its owner may only fall
     E · layers:    data/ rules import nothing outside data/

   Each was broken on purpose before it was trusted (CLAUDE.md rule 3); the
   sabotage record is in archive/dev-log-2026-12-19.txt.

   `node test/architecture.mjs --lower` rewrites the baseline, but ONLY for
   counts that fell. A rise can never be written by a flag; it has to be
   argued in review by editing the JSON by hand.
   ================================================================ */
import { writeFileSync, existsSync } from 'node:fs';
import { readSource, stripCommentsKeepLines, saveFields, jsFilesUnder } from './_source.mjs';
import { SYSTEMS, SERVICES, OWNERS, SETTINGS_OWNERS, NOT_YET_IN_SAVE, SYSTEM_FILES, MIGRATION_ZONES }
  from '../src/game/systems/owners.js';

const GAME = new URL('../src/game/', import.meta.url);
const BASELINE_URL = new URL('./architecture-baseline.json', import.meta.url);
const LOWER = process.argv.includes('--lower');

let failures = 0;
const fail = (msg) => { failures++; console.error('✗ architecture: ' + msg); };

const owners = new Set([...SYSTEMS, ...SERVICES]);
const files = jsFilesUnder(GAME);
const src = Object.fromEntries(files.map(f => [f, readSource(new URL(f, GAME))]));
const code = Object.fromEntries(files.map(f => [f, stripCommentsKeepLines(src[f])]));

/* ---------- A · ownership, both directions ---------- */
const fields = saveFields(src['entities.js'] || '');
if (!fields || fields.length < 10) {
  fail(`could not read freshData() from entities.js (found ${fields ? fields.length : 'nothing'}); the reader has drifted`);
} else {
  for (const f of fields) {
    if (!(f in OWNERS)) fail(`save field '${f}' has no owner in systems/owners.js. Add it there AND to DATA-ARCHITECTURE.md §2`);
  }
  for (const f of Object.keys(OWNERS)) {
    if (!fields.includes(f)) fail(`systems/owners.js names '${f}', which freshData() does not declare`);
  }
}
for (const [f, o] of Object.entries(OWNERS)) {
  if (!owners.has(o)) fail(`OWNERS.${f} = '${o}', which is not a system or service`);
}
const fileOwner = new Map();
for (const [o, list] of Object.entries(SYSTEM_FILES)) {
  if (!owners.has(o)) fail(`SYSTEM_FILES names '${o}', which is not a system or service`);
  for (const f of list) {
    if (!src[f]) fail(`SYSTEM_FILES.${o} lists '${f}', which does not exist under src/game/`);
    if (fileOwner.has(f)) fail(`'${f}' is listed under both ${fileOwner.get(f)} and ${o}`);
    fileOwner.set(f, o);
  }
}
for (const s of SYSTEMS) if (!(s in SYSTEM_FILES)) fail(`system '${s}' has no SYSTEM_FILES entry (an empty list is fine)`);
/* A file inside systems/<name>/ belongs to that system BY ITS PATH. Derived,
   never listed: a hand list that must match a directory is rule 4's shape. */
for (const f of files) {
  const m = f.match(/^(systems|services)\/([a-z]+)\//);
  if (!m) continue;
  const [, kind, name] = m;
  const known = kind === 'systems' ? SYSTEMS : SERVICES;
  if (!known.includes(name)) { fail(`'${f}' sits in ${kind}/${name}/, which is not one of the ${kind === 'systems' ? 'nine systems' : 'services'}`); continue; }
  if (fileOwner.has(f) && fileOwner.get(f) !== name) fail(`'${f}' is in ${kind}/${name}/ but SYSTEM_FILES gives it to ${fileOwner.get(f)}`);
  fileOwner.set(f, name);
}

/* ---------- B · settings keys, both directions ---------- */
const settingsUsed = new Set();
for (const f of files) for (const m of code[f].matchAll(/(?<![\w$.])data\.settings\.([A-Za-z_$][\w$]*)/g)) settingsUsed.add(m[1]);
for (const k of settingsUsed) {
  if (!(k in SETTINGS_OWNERS)) fail(`data.settings.${k} has no owner in SETTINGS_OWNERS`);
}
for (const [k, o] of Object.entries(SETTINGS_OWNERS)) {
  if (!settingsUsed.has(k)) fail(`SETTINGS_OWNERS names '${k}', which no code uses`);
  if (!owners.has(o)) fail(`SETTINGS_OWNERS.${k} = '${o}', which is not a system or service`);
}

/* ---------- the scanner: every data.<field> mention, and whether it writes ----------
   `data` here is the save exported by entities.js. A preceding `.` or word
   character is excluded, so `res.data.x` and `metadata.x` are not the save.
   KNOWN BLIND SPOT, stated so nobody mistakes the count for the truth: a
   write through an ALIAS (`const st = data.taskStats; st.done++`) or through
   a call result (`data.notes.find(…).title = …`) is invisible here. The
   ratchet counts DIRECT writes. The front doors (ROADMAP Phase B/C) are what
   make the rest visible, because then nothing outside a system holds the
   object at all. */
const MUTATORS = new Set(['push', 'splice', 'unshift', 'pop', 'shift', 'sort', 'reverse', 'fill']);
const mentions = [];   // { file, line, field, write }
for (const f of files) {
  const text = code[f];
  const lineAt = (i) => text.slice(0, i).split('\n').length;
  const re = /(?<![\w$.])data((?:\??\.[A-Za-z_$][\w$]*|\[[^\]\n]*\])+)/g;
  for (const m of text.matchAll(re)) {
    const chain = m[1];
    const first = chain.match(/^\??\.([A-Za-z_$][\w$]*)/);
    if (!first) continue;            // data[...] computed access: not a named field
    const field = first[1];
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 4);
    const before = text.slice(Math.max(0, m.index - 16), m.index);
    const segs = [...chain.matchAll(/\.([A-Za-z_$][\w$]*)/g)].map(x => x[1]);
    const last = segs[segs.length - 1];
    const write =
      /^\s*(=(?!=|>)|[+\-*/%]=|\|\|=|&&=|\?\?=|\+\+|--)/.test(after) ||
      (segs.length > 1 && MUTATORS.has(last) && /^\s*\(/.test(after)) ||
      /(\bdelete\s+|\+\+\s*|--\s*|Object\.assign\(\s*)$/.test(before);
    mentions.push({ file: f, line: lineAt(m.index), field, sub: segs[1], write });
  }
}
if (mentions.filter(x => x.write).length < 50) {
  fail(`the scanner found only ${mentions.filter(x => x.write).length} writes to the save; it has drifted (expected hundreds)`);
}

/* ---------- C · every mention names a real field ---------- */
for (const x of mentions) {
  if (x.field in OWNERS) continue;
  if (x.field in NOT_YET_IN_SAVE) {
    if (x.write) fail(`${x.file}:${x.line} writes data.${x.field}, which is only allowed to be READ until it is in freshData() (NOT_YET_IN_SAVE)`);
    continue;
  }
  fail(`${x.file}:${x.line} mentions data.${x.field}, which is not a save field. A typo, a stale field, or a store nobody declared`);
}

/* ---------- D · THE WRITE RATCHET ---------- */
/* The storage service's migration zones (owners.js MIGRATION_ZONES). A zone is
   an EXEMPTION from this ratchet, so where one may sit is itself guarded: in a
   storage-owned file, or in the load in entities.js. Nowhere else. */
const LOAD_FILE = 'entities.js';
const zones = [];
for (const z of MIGRATION_ZONES) {
  if (z.file !== LOAD_FILE && fileOwner.get(z.file) !== 'storage') {
    fail(`MIGRATION_ZONES puts a zone in ${z.file}, which is not the storage service's. A zone exempts writes from the ratchet; it may sit only in a storage file or in the load in ${LOAD_FILE}`);
    continue;
  }
  const zs = code[z.file] || '';
  const zFrom = zs.indexOf(z.from), zTo = zs.indexOf(z.to);
  if (zFrom < 0 || zTo < 0 || zTo < zFrom) { fail(`MIGRATION_ZONES markers not found in ${z.file}; fix the markers in owners.js`); continue; }
  zones.push({ file: z.file, lines: [zs.slice(0, zFrom).split('\n').length, zs.slice(0, zTo).split('\n').length] });
}
const inZone = (x) => zones.some(z => x.file === z.file && x.line >= z.lines[0] && x.line < z.lines[1]);

/* A write to data.settings.<key> is charged to that KEY's owner, under the
   name 'settings.<key>'; the storage service owns only the container. */
const keyOf = (x) => (x.field === 'settings' && x.sub in SETTINGS_OWNERS) ? 'settings.' + x.sub : x.field;
const ownerOfKey = (k) => k.startsWith('settings.') ? SETTINGS_OWNERS[k.slice(9)] : OWNERS[k];
const ratchetKeys = [...Object.keys(OWNERS), ...Object.keys(SETTINGS_OWNERS).map(k => 'settings.' + k)].sort();

const outside = {};    // key -> [ 'file:line', … ]
for (const x of mentions) {
  if (!x.write || !(x.field in OWNERS) || inZone(x)) continue;
  const k = keyOf(x);
  if (fileOwner.get(x.file) === ownerOfKey(k)) continue;
  (outside[k] ||= []).push(`${x.file}:${x.line}`);
}
const counts = Object.fromEntries(ratchetKeys.map(k => [k, (outside[k] || []).length]));
const total = Object.values(counts).reduce((a, b) => a + b, 0);

if (!existsSync(BASELINE_URL)) {
  fail(`test/architecture-baseline.json is missing. The ratchet has nothing to hold`);
} else {
  const base = JSON.parse(readSource(BASELINE_URL));
  const lowered = { ...base.outsideWrites };
  let fell = false;
  for (const [f, n] of Object.entries(counts)) {
    const was = base.outsideWrites[f] ?? 0;
    if (n > was) {
      fail(`data.${f} is written from outside ${ownerOfKey(f)} ${n} times; the ratchet allows ${was}. `
        + `Ask the ${ownerOfKey(f)} system to do it instead. Where:\n      ` + outside[f].join('\n      '));
    } else if (n < was) {
      fell = true; lowered[f] = n;
      if (!LOWER) fail(`data.${f} fell from ${was} to ${n} outside writes. Good. Lock it in: node test/architecture.mjs --lower`);
    }
  }
  for (const f of Object.keys(base.outsideWrites)) if (!(f in counts)) fail(`baseline names '${f}', which is no longer a save field; remove it`);
  if (LOWER && fell) {
    const next = { ...base, outsideWrites: lowered,
      total: Object.values(lowered).reduce((a, b) => a + b, 0) };
    writeFileSync(BASELINE_URL, JSON.stringify(next, null, 2) + '\n');
    console.log(`architecture: baseline lowered to ${next.total}`);
  }
}

/* ---------- E · layers: data/ is pure and imports only data/ ---------- */
for (const f of files.filter(f => f.startsWith('data/'))) {
  for (const m of code[f].matchAll(/(?:^|\n)\s*(?:import|export)\b[^;'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const spec = m[1] || m[2];
    if (spec.startsWith('./')) continue;
    fail(`${f} imports '${spec}'. data/ holds pure rules and may import only from data/ (ARCHITECTURE.md §2)`);
  }
}
if (/(^|\n)\s*import\b|\bimport\s*\(|\bfrom\s*['"]/.test(code['systems/owners.js'] ?? 'import x')) {
  fail('systems/owners.js must import nothing; it is read by the tests and by every system');
}

/* ---------- F · the front doors (ROADMAP step 1½) ----------
   Every system has systems/<name>/index.js. It re-exports only files of its
   OWN system, it loads in plain node (no DOM, no ui/), and no name is lost:
   `export *` silently drops a name two modules both export, so the door's
   exports must include every name of every module it re-exports. */
const PRESET = ['SYSTEM', 'OWNS', 'OWNS_SETTINGS'];
for (const s of SYSTEMS) {
  const door = `systems/${s}/index.js`;
  if (!src[door]) { fail(`system '${s}' has no front door; create ${door} (ARCHITECTURE.md §2)`); continue; }
  const specs = [...code[door].matchAll(/(?:^|\n)\s*(?:import|export)\b[^;'"]*?from\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
  const reexported = [];
  for (const spec of specs) {
    if (spec === '../owners.js') continue;
    const target = new URL(spec, new URL(door, GAME)).href.slice(GAME.href.length);
    if (fileOwner.get(target) !== s) {
      fail(`${door} reaches '${target}', which belongs to ${fileOwner.get(target) || 'no system'}. A door opens only onto its own system`);
    } else if ([...code[door].matchAll(/export\s*\*\s*from\s*['"]([^'"]+)['"]/g)].some(m => m[1] === spec)) {
      reexported.push(target);
    }
  }
  let mod;
  try { mod = await import(new URL(door, GAME).href); }
  catch (e) { fail(`${door} does not load in plain node: ${String(e.message).split('\n')[0]}. A front door must not touch the DOM or ui/`); continue; }
  if (mod.SYSTEM !== s) fail(`${door} says SYSTEM = '${mod.SYSTEM}', expected '${s}'`);
  const owns = Object.keys(OWNERS).filter(f => OWNERS[f] === s);
  if (JSON.stringify(mod.OWNS) !== JSON.stringify(owns)) fail(`${door} OWNS does not match owners.js; derive it, never type it`);
  for (const t of reexported) {
    const inner = await import(new URL(t, GAME).href);
    for (const k of Object.keys(inner)) {
      if (PRESET.includes(k)) fail(`${t} exports '${k}', which the ${s} door uses for itself; it would be hidden`);
      else if (!(k in mod)) fail(`${door} lost '${k}' from ${t}: two re-exported modules both export it, and export * drops both`);
    }
  }
}

/* ---------- report ---------- */
const bySystem = {};
for (const [f, n] of Object.entries(counts)) bySystem[ownerOfKey(f)] = (bySystem[ownerOfKey(f)] || 0) + n;
const line = Object.entries(bySystem).filter(([, n]) => n).sort((a, b) => b[1] - a[1])
  .map(([s, n]) => `${s} ${n}`).join(' · ');
if (failures) {
  console.error(`✗ architecture: ${failures} problem(s)`);
  process.exit(1);
}
console.log(`✓ architecture: ${Object.keys(OWNERS).length} fields + ${Object.keys(SETTINGS_OWNERS).length} settings keys owned · ${total} writes from outside their owner (ratchet) · ${line}`);
