/* ================================================================
   test/systems/watch.mjs — what Sebastian hands the desktop clock
   (slice C1). Fixed clock: Monday 2026-12-21, 08:30 local. Plain node.
   Run by `npm test`.
   ================================================================ */
import { readFileSync } from 'node:fs';
import { dueSoon, cleanWatch, isMuted, WATCH_DEFAULTS, STALE_MIN, HORIZON_MIN, MAX_ITEMS, localDateKey,
  checkInPoints, checkInDue, canWatch, CHECKIN_ANSWERS, KEPT_WORDS, KIND_OF_POINT, POINT_OF_KIND, MID_MIN_BLOCK,
  WHERE_WORDS, guessWhere, whereOf, DRIFT_MIN }
  from '../../src/game/systems/today/index.js';
import { PLACES } from '../../src/game/data/places.js';

let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error('✗ watch: ' + msg); } };
const now = new Date(2026, 11, 21, 8, 30, 0);
const T = '2026-12-21', TOMORROW = '2026-12-22';
const CAL = [
  { id: 1, date: T, start: '09:00', end: '09:30', title: 'Stand-up', remind: true },
  { id: 2, date: T, start: '08:00', title: 'Rang late is still news', remind: true },        // 30 min past: within the hour
  { id: 3, date: T, start: '07:00', title: 'Long past', remind: true },                       // 90 min past: let go
  { id: 4, date: T, start: '10:00', title: 'Already rung', remind: true, reminded: 1 },
  { id: 5, date: T, start: '11:00', title: 'Not belled', remind: false },
  { id: 6, date: T, start: '', title: 'No time', remind: true },
  { id: 7, date: TOMORROW, start: '08:00', title: 'Tomorrow morning', remind: true },          // 23.5 h ahead
  { id: 8, date: '2026-12-23', start: '09:00', title: 'Too far', remind: true },               // 48.5 h ahead
  { id: 9, date: T, start: '25:00', title: 'Nonsense time', remind: true },
  null,
];
const items = dueSoon(CAL, { now });
const ids = items.map(i => i.entryId);

ok(JSON.stringify(ids) === JSON.stringify([2, 1, 7]), `the bells due are 2, 1, 7 in time order; got ${JSON.stringify(ids)}`);
ok(items.every(i => i.kind === 'remind' && typeof i.id === 'string' && Number.isFinite(i.at)), 'every item has a kind, a string id and a time');
ok(items[1].at === new Date(2026, 11, 21, 9, 0).getTime(), 'the time is LOCAL: 09:00 on the 21st, not 09:00 UTC');
ok(items[1].title.includes('Stand-up') && items[1].body.startsWith('09:00–09:30'), 'the toast names the entry and its time');
ok(!items[1].body.includes(T) && items[2].body.includes(TOMORROW), 'a bell for another day says which day');
ok(items[0].id !== dueSoon([{ ...CAL[1], start: '08:05' }], { now })[0].id, 'a MOVED bell is a new item (the id carries the time), so it can ring again');
ok(!ids.includes(3), `a bell more than ${STALE_MIN} min past is let go, as sweepReminders always did`);
ok(!ids.includes(4) && !ids.includes(5) && !ids.includes(6), 'only bells that are set, timed and not yet rung');
ok(!ids.includes(8), `nothing beyond ${HORIZON_MIN / 60} hours ahead`);
ok(!ids.includes(9), 'a nonsense time is skipped, never scheduled');
ok(dueSoon(undefined, { now }).length === 0 && dueSoon([], { now }).length === 0, 'no calendar, no bells');
{
  const many = Array.from({ length: MAX_ITEMS + 7 }, (_, i) => ({ id: 100 + i, date: T, start: '12:00', title: 'x' + i, remind: true }));
  const r = dueSoon(many, { now });
  ok(r.length === MAX_ITEMS && r.more === 7, `capped at ${MAX_ITEMS}, and the remainder is named (${r.more})`);
}
ok(localDateKey(now) === T, 'localDateKey reads the local date');

/* ---- the setting: only known keys, only sane values ---- */
ok(JSON.stringify(cleanWatch(undefined)) === JSON.stringify(WATCH_DEFAULTS), 'no setting is the defaults');
ok(cleanWatch({}).notify === false, 'notifications are OFF until you turn them on');
ok(cleanWatch({ notify: 'yes' }).notify === false && cleanWatch({ notify: 1 }).notify === false, 'only a real true turns them on');
ok(cleanWatch({ notify: true }).notify === true, 'true is true');
ok(!('spy' in cleanWatch({ spy: true, windowTitles: true })), 'an unknown key is unstorable (nothing can be smuggled into the setting)');
ok(cleanWatch({ mutedUntil: 'tomorrow' }).mutedUntil === '' && cleanWatch({ mutedUntil: T }).mutedUntil === T, 'quiet-until is a date or nothing');
ok(isMuted({ mutedUntil: T }, T) && !isMuted({ mutedUntil: T }, TOMORROW), '"Quiet for today" ends with the day');
ok(!isMuted({ mutedUntil: '' }, T) && !isMuted(null, T), 'no quiet set, not muted');

/* ---- HE ASKS; HE DOESN'T WATCH: the clock is handed bells, and reads nothing else ---- */
{
  const main = readFileSync(new URL('../../electron/watch.cjs', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  for (const [what, re] of [['the screen', /desktopCapturer|capturePage/], ['other windows', /getAllWindows|getFocusedWindow\(\)\.getTitle|getTitle\(/],
    ['keystrokes', /globalShortcut|before-input-event|uiohook|iohook/], ['the network', /\bnet\.|https?\.request|fetch\(/],
    ['other apps', /child_process|exec\(|spawn\(/]]) {
    ok(!re.test(main), `electron/watch.cjs reaches for ${what}. The clock is handed the bells you set, and reads nothing else`);
  }
  /* DERIVED, not typed (rule 4): the clock's kinds are the bell plus the
     check-in kinds data/watch.js names, exactly — no more. */
  const m = /KINDS\s*=\s*new Set\(\[([^\]]*)\]\)/.exec(main);
  const kinds = m ? [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]).sort() : [];
  const want = ['remind', ...Object.values(KIND_OF_POINT)].sort();
  ok(JSON.stringify(kinds) === JSON.stringify(want), `the clock accepts exactly the kinds that exist (${want.join(', ')}), got (${kinds.join(', ')}): it is not a general notifier`);
  ok(/powerMonitor\.getSystemIdleTime\(\)/.test(main) && !/getSystemIdleState|getActiveWindow|activeWindow/.test(main),
     'the only thing read about the machine is ONE number, the idle seconds — never what you are doing');
}

/* ---- 🎯 KEEP ME ON IT (slice C2): the points, and only the latest due rings ---- */
{
  const B = { id: 11, date: T, start: '09:00', end: '11:00', title: 'Writing', watch: true, remind: true };
  const P = checkInPoints(B);
  ok(P.map(p => p.point + '@' + p.time).join(' ') === 'start@09:00 mid@10:00 end@11:00', 'a two-hour 🎯 block is asked at start, halfway and end: ' + P.map(p => p.point + '@' + p.time).join(' '));
  ok(checkInPoints({ ...B, end: '09:30' }).map(p => p.point).join() === 'start,end', `a block under ${MID_MIN_BLOCK} minutes is not interrupted in the middle`);
  ok(checkInPoints({ ...B, watch: false }).length === 0 && checkInPoints({ ...B, end: '' }).length === 0, 'no 🎯, or no end: no check-ins');
  ok(!canWatch({ date: T, start: '10:00', end: '09:00' }) && !canWatch({ date: T, start: '10:00' }) && canWatch(B), 'only a block with a start and a later end can be kept-on');
  /* at 08:30 everything is ahead: the clock gets all three, and NOT the bell (one tap, not two) */
  const ahead = dueSoon([B], { now });
  ok(ahead.map(i => i.kind).join() === 'start,checkin,end', 'ahead of a 🎯 block, the clock is handed start, check-in, end: ' + ahead.map(i => i.kind).join());
  ok(!ahead.some(i => i.kind === 'remind'), 'its bell is superseded by the start check-in: one tap, not two');
  ok(ahead[0].title.includes('Writing — now') && ahead[1].title.includes('Still on Writing?') && ahead[2].title.includes('Writing — done?'), 'each check-in says what it asks');
  /* at 11:20, the block is over: only "done?" rings; the start and middle are let go */
  const late = new Date(2026, 11, 21, 11, 20);
  const d = checkInDue(B, { now: late });
  ok(d.ring && d.ring.point === 'end' && d.letGo.join() === 'start,mid', 'opened after the block: ask "done?" ONCE, let the missed start and middle go: ' + JSON.stringify(d));
  ok(dueSoon([B], { now: late }).map(i => i.kind).join() === 'end', 'and the clock is handed only that one');
  /* at 10:05, mid is due and start was missed */
  const mid = checkInDue(B, { now: new Date(2026, 11, 21, 10, 5) });
  ok(mid.ring && mid.ring.point === 'mid' && mid.letGo.join() === 'start', 'halfway: ask "still on it?", let the missed start go');
  ok(!checkInDue({ ...B, rung: { start: 1, mid: 1 } }, { now: new Date(2026, 11, 21, 10, 5) }).ring, 'a point already asked is not asked again');
  ok(!checkInDue(B, { now: new Date(2026, 11, 21, 12, 30) }).ring && checkInDue(B, { now: new Date(2026, 11, 21, 12, 30) }).letGo.length === 3,
     `more than ${STALE_MIN} min after the end: nothing rings, all three are let go quietly`);
  ok(!checkInDue({ ...B, kept: 'kept' }, { now: late }).ring, 'an end already answered (from the calendar) is not asked');
  ok(dueSoon([{ ...B, kept: 'partly' }], { now }).map(i => i.kind).join() === 'start', 'answered early: only the start is still asked');
  const moved = dueSoon([{ ...B, start: '09:15', end: '11:15' }], { now });
  ok(moved[0].id !== ahead[0].id, 'a moved block is a new item (the id carries the time)');
  for (const p of ['start', 'mid', 'end']) ok(CHECKIN_ANSWERS[p].length >= 2, `${p} has its answers`);
  ok(CHECKIN_ANSWERS.end.join() === 'kept,partly,not' && KEPT_WORDS.not === 'not today', 'the end is answered kept it / partly / not today — a fact, never a grade');
  ok(Object.keys(POINT_OF_KIND).every(k => KIND_OF_POINT[POINT_OF_KIND[k]] === k), 'kinds and points map both ways');
}

/* ---- THE REAL electron/watch.cjs, in plain node: the idle hold ---------------
   It writes to SP_NOTIFY_LOG instead of the OS, and `require('electron')` in
   plain node is only a path string, so the clock itself runs here, in
   milliseconds. test/live/watch.cjs still proves the whole path minimized. */
{
  const { createRequire } = await import('node:module');
  const { mkdtempSync, readFileSync: rf, existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const log = join(mkdtempSync(join(tmpdir(), 'sp-watch-')), 'notify.log');
  process.env.SP_NOTIFY_LOG = log;
  const W = createRequire(import.meta.url)('../../electron/watch.cjs');
  const lines = () => existsSync(log) ? rf(log, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l).id) : [];
  const t0 = Date.now();
  const it = (id, kind, ago) => ({ id, kind, at: t0 - ago, entryId: 1, title: 't', body: 'b' });
  W.setIdleProbe(() => 0);
  W.schedule([it('remind:1', 'remind', 1000), it('start:2', 'start', 1000), it('spy:3', 'spy', 1000), it('end:9', 'end', 2 * 3600e3)]);
  ok(lines().join() === 'remind:1,start:2', 'the clock rings a bell and a check-in, refuses a kind that does not exist, lets a stale one go: ' + lines().join());
  W.setIdleProbe(() => W.IDLE_HOLD_S + 1);
  W.schedule([it('remind:1', 'remind', 1000), it('start:2', 'start', 1000), it('checkin:4', 'checkin', 1000), it('remind:5', 'remind', 1000)]);
  ok(lines().join() === 'remind:1,start:2,remind:5', 'AWAY: a bell you set still rings; the check-in WAITS (not drift): ' + lines().join());
  W.setIdleProbe(() => 3);
  W.tick();
  ok(lines().join() === 'remind:1,start:2,remind:5,checkin:4', 'back at the keyboard: the waiting check-in is asked, once');
  W.tick();
  ok(lines().length === 4, 'and never twice');
  delete process.env.SP_NOTIFY_LOG;
}

/* ---- 📍 where a block's work happens (slice C2b) ---- */
{
  const words = Object.entries(WHERE_WORDS);
  ok(words.length >= 20, 'the guess table is there (' + words.length + ' words)');
  for (const [w, k] of words) ok(k in PLACES && PLACES[k].ov, `WHERE_WORDS['${w}'] -> '${k}', which is not a room with a panel in places.js`);
  const g = (t) => guessWhere(t, PLACES);
  ok(g('Writing') === 'planner' && g('Read Walden') === 'yourshelf' && g('EE 101 lesson 3') === 'courses' && g('Lab: soldering') === 'lab',
     'the guess finds the room a title names: ' + [g('Writing'), g('Read Walden'), g('EE 101 lesson 3'), g('Lab: soldering')].join(','));
  ok(g('Get ready') === '' && g('Labour of love') === '' && g('Notebook shopping') === '' && g('Morning pages') === '',
     'EXACT words: "ready", "labour", "notebook" guess nothing (a wrong room is worse than none)');
  ok(g('Writing then reading') === 'planner', 'the first word that names a room wins');
  ok(JSON.stringify(whereOf({ title: 'Writing' }, PLACES)) === '{"key":"planner","how":"guess"}', 'no `where`: the guess, labelled a guess');
  ok(JSON.stringify(whereOf({ title: 'Writing', where: 'lab' }, PLACES)) === '{"key":"lab","how":"set"}', 'your choice beats the guess');
  ok(JSON.stringify(whereOf({ title: 'Writing', where: '' }, PLACES)) === '{"key":"","how":"anywhere"}', '"anywhere" means no room, by your say');
  ok(JSON.stringify(whereOf({ title: 'Morning pages' }, PLACES)) === '{"key":"","how":"none"}', 'no guess and no choice: no room, and no drift');
  const gone = whereOf({ title: 'Writing', where: 'ballroom' }, PLACES);
  ok(gone.how === 'gone' && gone.key === '' && gone.was === 'ballroom', 'a room that no longer exists is SAID (gone), never a silent fallback to the guess');
  ok(DRIFT_MIN === 10, 'drift is ten minutes, as agreed (plans/HANDOFF §C2)');
}

if (failures) { console.error(`✗ watch: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ watch: ${checks} checks — only your own bells, local time, an hour's grace, off until you say, and nothing else read`);
