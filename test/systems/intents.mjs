/* ================================================================
   test/systems/intents.mjs — what Sebastian understands, on real phrasings.
   Fixed clock: Saturday 2026-12-19, 10:00. Plain node. Run by `npm test`.
   ================================================================ */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { parseIntent, parseScheduleTime, ROOM_WORDS, GRANTABLE, cleanPermissions } from '../../src/game/data/intents.js';
import { PLACES } from '../../src/game/data/places.js';

let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error('✗ intents: ' + msg); } };
const now = new Date(2026, 11, 19, 10, 0);          // a Saturday
const R = (t) => parseIntent(t, { now, places: PLACES }).readings;
const one = (t) => { const r = R(t); return r.length === 1 ? r[0] : { kind: 'MANY:' + r.map(x => x.kind + '/' + (x.start || x.place || '')).join(',') }; };

/* [phrase, expected kind, extra checks] */
const CASES = [
  ['remind me to stretch at 4pm', 'remind', r => r.start === '16:00' && r.date === '2026-12-19' && r.title === 'Stretch'],
  ['remind me at 16:30 to call mum', 'remind', r => r.start === '16:30' && r.title === 'Call mum'],
  ['remind me in 20 minutes to check the oven', 'remind', r => r.start === '10:20' && r.date === '2026-12-19' && r.title === 'Check the oven'],
  ['remind me in an hour to drink water', 'remind', r => r.start === '11:00'],
  ['remind me tomorrow at 9am to pay rent', 'remind', r => r.start === '09:00' && r.date === '2026-12-20' && r.title === 'Pay rent'],
  ['remind me on monday at 2:30pm about the dentist', 'remind', r => r.date === '2026-12-21' && r.start === '14:30' && r.title === 'The dentist'],
  ['Remind me to water the plants at noon', 'remind', r => r.start === '12:00'],
  ['remind me at 9am to meditate', 'remind', r => r.start === '09:00' && r.date === '2026-12-20'],   // 9am is gone today → tomorrow, and the preview says so
  ['sebastian, remind me to stretch at 5pm', 'remind', r => r.start === '17:00'],
  ['remind me to buy stamps', 'todo', r => r.needsTime && r.text === 'Buy stamps'],                 // no time: never invented
  ['note: the reader should remember my page', 'note', r => r.title.startsWith('The reader') && !r.friction],
  ['jot down call the plumber about the leak', 'note', r => r.body === 'call the plumber about the leak'],
  ['write down that the lab needs a scope', 'note', r => /lab needs a scope/.test(r.body)],
  ['fix: the reader lost my page', 'note', r => r.friction && r.tags[0] === 'friction' && r.title === 'The reader lost my page'],
  ['bug: calendar add button did nothing', 'note', r => r.friction],
  ['friction: too many clicks to reach notes', 'note', r => r.friction],
  ['todo: buy milk', 'todo', r => r.text === 'Buy milk' && r.date === '2026-12-19'],
  ['add task finish chapter 3', 'todo', r => r.text === 'Finish chapter 3'],
  ['add buy bread to my list', 'todo', r => r.text === 'Buy bread'],
  ['todo: call the bank tomorrow', 'todo', r => r.date === '2026-12-20' && r.text === 'Call the bank'],
  ['today', 'today'],
  ["what's on today?", 'today'],
  ['what is my plan', 'today'],
  ["read me today's plan", 'today'],
  ['agenda', 'today'],
  ['open the calendar', 'open', r => r.place === 'calendar'],
  ['go to the lab', 'open', r => r.place === 'lab'],
  ['take me to my shelf', 'open', r => r.place === 'yourshelf'],
  ['open the library', 'open', r => r.place === 'yourshelf'],
  ['open the writing desk', 'open', r => r.place === 'planner'],
  ['open the greenhouse', 'open', r => r.place === 'greenhouse'],
  ['open the grant desk', 'open', r => r.place === 'grantdesk'],
  ['what should I study next?', 'ask'],
  ['how do I bring a book in', 'ask'],
  ['open the moon', 'ask'],
];
for (const [t, kind, check] of CASES) {
  const r = one(t);
  ok(r.kind === kind, `"${t}" → ${r.kind}, expected ${kind}`);
  if (r.kind === kind && check) ok(check(r), `"${t}" → wrong details: ${JSON.stringify(r)}`);
  if (r.kind === kind && r.kind !== 'ask') ok(typeof r.summary === 'string' && r.summary.length > 4, `"${t}" has no summary for the preview`);
}

/* ---- RIGHT VIEW: ambiguity gives readings, never a guess ---- */
{
  const r = R('remind me at 3 to call the bank');
  ok(r.length === 2 && r.every(x => x.kind === 'remind'), '"at 3" gives two readings');
  ok(r[0].start === '15:00' && r[0].date === '2026-12-19', `"at 3" at 10:00: 15:00 today comes first (got ${r[0] && r[0].start} ${r[0] && r[0].date})`);
  ok(r[1].start === '03:00' && r[1].date === '2026-12-20', '…and 03:00 is offered as tomorrow, never as a time already gone');
  const r2 = R('remind me tomorrow at 8 to run');
  ok(r2.length === 2 && r2[0].start === '08:00', '"tomorrow at 8" gives 08:00 first, 20:00 second');
  const d = R('open the desk');
  ok(d.length === 1 && d[0].place === 'planner', '"the desk" is the Writing Desk (a named word)');
  const h = R('open the stone');
  ok(h.length === 2 && h.every(x => x.kind === 'open'), `"open the stone" matches two stones and offers both (${h.map(x => x.place)})`);
}

/* ---- nothing here can move or write without the bar's press ---- */
ok(R('').length === 0, 'empty input has no readings');
for (const [t] of CASES) for (const r of R(t)) ok(!('run' in r) && typeof r !== 'function', 'a reading is data, never an action');

/* ---- permissions: narrow by construction ---- */
ok(JSON.stringify(GRANTABLE) === '["remind","note","todo"]', 'only three kinds can ever be granted');
const p = cleanPermissions({ remind: true, publish: true, delete: true, move: true, open: true, all: true, note: 'yes' });
ok(JSON.stringify(p) === '{"remind":true,"note":false,"todo":false}', `publish/delete/move/open/all cannot be stored, and only true is true (got ${JSON.stringify(p)})`);
ok(JSON.stringify(cleanPermissions(undefined)) === '{"remind":false,"note":false,"todo":false}', 'permissions default to all off');

/* ---- every room word points at a real room ---- */
for (const [w, k] of Object.entries(ROOM_WORDS)) ok(k in PLACES, `ROOM_WORDS['${w}'] → '${k}', which is not in PLACES`);

/* ---- parseScheduleTime still reads a plan, and there is ONE of it ---- */
ok(JSON.stringify(parseScheduleTime('2:30pm Dentist')) === '{"start":"14:30","title":"Dentist"}', 'parseScheduleTime reads "2:30pm Dentist"');
ok(parseScheduleTime('buy milk') === null, 'an untimed line is not a schedule');
{
  const root = new URL('../../src/game/', import.meta.url);
  const walk = (u) => readdirSync(u).flatMap(n => { const c = new URL(n, u); return statSync(c).isDirectory() ? walk(new URL(n + '/', u)) : n.endsWith('.js') ? [c] : []; });
  const defs = walk(root).filter(f => /function\s+parseScheduleTime\s*\(/.test(readFileSync(f, 'utf8')));
  ok(defs.length === 1, `parseScheduleTime is defined ${defs.length} times; it must be once (data/intents.js)`);
}

if (failures) { console.error(`✗ intents: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ intents: ${checks} checks — ${CASES.length} phrasings, ambiguity gives readings, permissions stay narrow`);
