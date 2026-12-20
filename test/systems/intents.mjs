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
const EVENTS = [
  { id: 1, date: '2026-12-19', start: '14:30', end: '15:30', title: 'Dentist' },
  { id: 2, date: '2026-12-20', start: '09:00', end: '09:15', title: 'Stand-up' },
  { id: 3, date: '2026-12-19', start: '16:00', end: '', title: 'Call with Sam' },
  { id: 4, date: '2026-12-22', start: '16:00', end: '', title: 'Call with Ana' },
];
const R = (t, extra = {}) => parseIntent(t, { now, places: PLACES, events: EVENTS, ...extra }).readings;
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
  /* S3, 2026-12-21: the scout typed this and got a TO-DO titled "A note: …"
     (the calendar's "add …" caught it first) */
  ['add a note: the reader should remember my page', 'note', r => r.body === 'the reader should remember my page' && !/^A note/i.test(r.title)],
  ['add note the lab needs a scope', 'note', r => r.body === 'the lab needs a scope'],
  ['new note: call the plumber', 'note', r => r.body === 'call the plumber'],
  ['add milk to my list', 'todo', r => r.text === 'Milk'],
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
  /* ---- the calendar (slice 2, 2026-12-19) ---- */
  ['block 2-4pm for writing', 'event', r => r.title === 'Writing' && r.start === '14:00' && r.end === '16:00' && r.date === '2026-12-19' && r.remind],
  ['schedule the dentist friday at 2:30pm', 'event', r => r.title === 'The dentist' && r.date === '2026-12-25' && r.start === '14:30'],
  ['book a call with Sam tomorrow at 3pm for an hour', 'event', r => r.title === 'A call with Sam' && r.date === '2026-12-20' && r.start === '15:00' && r.end === '16:00'],
  ['block 14:00-15:30 deep work', 'event', r => r.title === 'Deep work' && r.start === '14:00' && r.end === '15:30'],
  ['block 11-1pm for focus', 'event', r => r.start === '11:00' && r.end === '13:00'],
  ['add lunch with Ana at noon', 'event', r => r.title === 'Lunch with Ana' && r.start === '12:00'],
  ['schedule the review on monday', 'event', r => r.date === '2026-12-21' && r.start === '' && !r.remind],
  ['block out 30 minutes for email at 4pm', 'event', r => r.title === 'Email' && r.start === '16:00' && r.end === '16:30'],
  ['add milk', 'todo', r => r.text === 'Milk'],
  ['move the dentist to 4pm', 'reschedule', r => r.id === 1 && r.start === '16:00' && r.end === undefined && r.date === '2026-12-19'],
  ['push stand-up to monday', 'reschedule', r => r.id === 2 && r.date === '2026-12-21' && r.start === undefined],
  ['push dentist back 30 minutes', 'reschedule', r => r.id === 1 && r.start === '15:00' && r.end === '16:00'],
  ['move dentist earlier by an hour', 'reschedule', r => r.start === '13:30' && r.end === '14:30'],
  ['move the moon to 3pm', 'ask'],
  ["what's next", 'now'],
  ['what should I be doing', 'now'],
  ['when am I free tomorrow', 'free', r => r.date === '2026-12-20'],
  ['free time', 'free', r => r.date === '2026-12-19'],
  ["how's my week", 'week', r => r.scope === 'week'],
  ['how did I do this week', 'week', r => r.scope === 'week'],
  ['how did I do', 'week', r => r.scope === 'week'],
  ['week in review', 'week', r => r.scope === 'week'],
  ['how was today', 'week', r => r.scope === 'today'],
  ['how did my day go', 'week', r => r.scope === 'today'],
  ['today', 'today'],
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

/* ---- the calendar's own ambiguity, and the day you are looking at ---- */
{
  const y = R('schedule yoga 9 to 10');
  ok(y.length === 2 && y[0].start === '21:00' && y[0].date === '2026-12-19', `"9 to 10" at 10:00: tonight first (got ${y.map(x => x.date + ' ' + x.start)})`);
  ok(y[1].start === '09:00' && y[1].date === '2026-12-20', '…and 09:00 is offered as tomorrow, never as gone');
  const c = R('move call to 5pm');
  ok(c.length === 2 && c.every(x => x.kind === 'reschedule') && c[0].id === 3 && c[1].id === 4, 'two calls match: both offered, soonest first');
  const f = R('block 2-4pm for writing', { defaultDate: '2026-12-25' });
  ok(f[0].date === '2026-12-25', 'with Friday open in the calendar, an undated entry goes on Friday');
  const g = R('remind me at 9am to stretch', { defaultDate: '2026-12-25' });
  ok(g[0].date === '2026-12-25', 'a time already gone TODAY is not pushed to tomorrow when another day is open');
  const d = R('book dentist friday 2-3:30pm');
  ok(d[0].start === '14:00' && d[0].end === '15:30', `"2-3:30pm" borrows the pm (got ${d[0].start}–${d[0].end})`);
  const n = R('block noon to 1pm for lunch');
  ok(n[0] && n[0].kind === 'event', '"noon to 1pm" still makes an entry');
}

/* ---- a time with no verb: how people actually write an appointment
   (found by the morning walk, 2026-12-20). Entry first, reminder second,
   asking last — offered, never guessed. ---- */
{
  const c = R('call mum at 4pm for an hour');
  ok(c[0] && c[0].kind === 'event' && c[0].title === 'Call mum' && c[0].start === '16:00' && c[0].end === '17:00',
    `"call mum at 4pm for an hour" → an entry 16:00–17:00 first (got ${JSON.stringify(c[0])})`);
  ok(c.some(x => x.kind === 'remind' && x.start === '16:00') && c[c.length - 1].kind === 'ask', '…then a reminder, then asking him');
  const d = R('dentist friday 2:30pm');
  ok(d[0] && d[0].kind === 'event' && d[0].title === 'Dentist' && d[0].date === '2026-12-25' && d[0].start === '14:30', `"dentist friday 2:30pm" → Friday 14:30 (got ${JSON.stringify(d[0])})`);
  const a = R('gym at 6');
  ok(a.filter(x => x.kind === 'event').length === 2 && a[0].start === '18:00', `"gym at 6" at 10:00 → 18:00 first, 06:00 offered too (got ${a.map(x => x.kind + ' ' + x.start)})`);
  ok(one('the library').kind !== 'event' && one('hello there').kind === 'ask', 'no time, no entry: rooms and chat are untouched');
  ok(R('what is 2 + 2').every(x => x.kind !== 'event'), 'a number that is not a time is not an appointment');
}

/* ---- nothing here can move or write without the bar's press ---- */
ok(R('').length === 0, 'empty input has no readings');
for (const [t] of CASES) for (const r of R(t)) ok(!('run' in r) && typeof r !== 'function', 'a reading is data, never an action');

/* ---- permissions: narrow by construction ---- */
ok(JSON.stringify(GRANTABLE) === '["remind","note","todo","event","reschedule"]', 'only five kinds can ever be granted');
const p = cleanPermissions({ remind: true, publish: true, delete: true, move: true, open: true, all: true, note: 'yes' });
ok(JSON.stringify(p) === '{"remind":true,"note":false,"todo":false,"event":false,"reschedule":false}', `publish/delete/move/open/all cannot be stored, and only true is true (got ${JSON.stringify(p)})`);
ok(Object.values(cleanPermissions(undefined)).every(v => v === false), 'permissions default to all off');

/* ---- 🎯 "keep me on it" (slice C2b) ---- */
{
  const w1 = R('block 2-4pm for writing and keep me on it')[0];
  ok(w1.kind === 'event' && w1.watch === true && w1.start === '14:00' && w1.end === '16:00' && /🎯/.test(w1.summary) && !/🔔/.test(w1.summary),
     '"… and keep me on it" makes the entry 🎯, and the preview says so (not 🔔) — ' + JSON.stringify(w1));
  const w2 = R('block 2pm for writing, keep me on it')[0];
  ok(w2.kind === 'event' && !w2.watch && /needs an end time/.test(w2.summary) && w2.title === 'Writing',
     'with no end, the entry is offered WITHOUT 🎯 and the preview says why (never dropped quietly) — ' + JSON.stringify(w2));
  const w3 = R('writing 2-4pm and check in on me')[0];
  ok(w3.kind === 'event' && w3.watch === true && w3.title === 'Writing', '"… and check in on me" on a time with no verb — ' + JSON.stringify(w3));
  const w4 = R('schedule reading friday 9-10am and keep me on track')[0];
  ok(w4.kind === 'event' && w4.watch === true && w4.date === '2026-12-25' && w4.title === 'Reading', '"… keep me on track", on a named day — ' + JSON.stringify(w4));
  const w5 = R('block 2-4pm for writing')[0];
  ok(w5.kind === 'event' && !w5.watch && /🔔/.test(w5.summary), 'no keep, no 🎯: an entry is belled as before');
  const n1 = one('note: keep me on it');
  ok(n1.kind === 'note' && /keep me on it/.test(n1.body), 'a NOTE that ends in the words keeps them (stripped only where an entry is made)');
  const k1 = one('keep me on it');
  ok(k1.kind === 'watch' && k1.id === 1 && /Dentist/.test(k1.summary) && /halfway/.test(k1.summary),
     '"keep me on it" means the next block today with an end (the Dentist, 60 min, so halfway is said) — ' + JSON.stringify(k1));
  const k2 = one('keep me on stand-up');
  ok(k2.kind === 'watch' && k2.id === 2 && !/halfway/.test(k2.summary), '"keep me on stand-up" finds it by name, tomorrow; 15 min has no halfway — ' + JSON.stringify(k2));
  const k3 = one('keep me on call with sam');
  ok(k3.kind === 'ask' && /start and an end/.test(k3.summary), 'a block with no end cannot be kept-on, and it says what is missing — ' + JSON.stringify(k3));
  ok(one('keep me on track').kind === 'watch', '"keep me on track" = "keep me on it"');
  ok(R('keep me on it', { events: [] })[0].kind === 'ask', '"keep me on it" with nothing timed today asks, never invents a block');
  const WATCHED = EVENTS.map(e => e.id === 1 ? { ...e, watch: true } : e);
  ok(R('keep me on the dentist', { events: WATCHED })[0].kind === 'ask' && /Already/.test(R('keep me on the dentist', { events: WATCHED })[0].summary), 'already 🎯: said, not re-done');
  const s1 = R('stop checking in', { events: WATCHED })[0];
  ok(s1.kind === 'unwatch' && s1.id === 1, '"stop checking in" stops the 🎯 block now or next — ' + JSON.stringify(s1));
  ok(R('stop checking in on the dentist')[0].kind === 'ask', '"stop checking in on X" where X is not kept-on: said plainly');
  ok(!('watch' in cleanPermissions({ watch: true, unwatch: true })), 'marking a block 🎯 can never be granted: it always asks');
}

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
