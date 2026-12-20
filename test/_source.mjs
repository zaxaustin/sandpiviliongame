/* ================================================================
   Reading the source honestly: shared by smoke.mjs and architecture.mjs
   ================================================================
   One copy of each tool, because two copies of "how we read the save's
   shape" is the drift CLAUDE.md rule 4 exists for. */
import { readFileSync as rawReadFileSync, readdirSync } from 'node:fs';

/* CRLF-normalised at read, for the same reason as smoke.mjs's wrapper: a
   guard whose result depends on a git config setting is not a guard. */
export const readSource = (p) => rawReadFileSync(p, 'utf8').replace(/\r\n/g, '\n');

/* Comments out, LINE NUMBERS KEPT: a block comment becomes only its newlines,
   so a finding can still say file:line. A `//` after a ':' is a URL, not a
   comment. Three guards in this project were born dead because a comment
   satisfied them. */
export const stripCommentsKeepLines = (s) => s
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ''))
  .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/* The top-level keys of freshData() in entities.js, read from its source
   text (entities.js touches the DOM, so it cannot be imported in node).
   Walks the text tracking depth, because a plain regex also matches the keys
   of nested objects (grove.plantings, hall.experiments…). Returns null if
   freshData() cannot be found, so a caller can fail LOUDLY rather than
   check an empty list and pass. */
export function saveFields(entitiesSrc) {
  const m = entitiesSrc.match(/export function freshData\(\)\{ return \{([\s\S]*?)\}; \}/);
  if (!m) return null;
  const keys = [];
  let depth = 0, atKey = true, word = '';
  for (const ch of m[1]) {
    if (ch === '{' || ch === '[' || ch === '(') { depth++; atKey = false; word = ''; continue; }
    if (ch === '}' || ch === ']' || ch === ')') { depth--; word = ''; continue; }
    if (ch === ',' && depth === 0) { atKey = true; word = ''; continue; }
    if (depth !== 0) continue;
    if (ch === ':') { if (atKey && word) keys.push(word); atKey = false; word = ''; continue; }
    if (/[a-zA-Z0-9_]/.test(ch)) { word += ch; } else { word = ''; }
  }
  return keys;
}

/* Every .js file under a directory, as paths relative to it ('ui/x.js'). */
export function jsFilesUnder(dirUrl, prefix = '') {
  const out = [];
  for (const e of readdirSync(dirUrl, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...jsFilesUnder(new URL(e.name + '/', dirUrl), prefix + e.name + '/'));
    else if (e.name.endsWith('.js')) out.push(prefix + e.name);
  }
  return out;
}
