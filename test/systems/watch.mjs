/* ================================================================
   test/systems/watch.mjs — what Sebastian hands the desktop clock
   (slice C1). Fixed clock: Monday 2026-12-21, 08:30 local. Plain node.
   Run by `npm test`.
   ================================================================ */
import { readFileSync } from 'node:fs';
import { dueSoon, cleanWatch, isMuted, WATCH_DEFAULTS, STALE_MIN, HORIZON_MIN, MAX_ITEMS, localDateKey }
  from '../../src/game/systems/today/index.js';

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
  ok(/KINDS\s*=\s*new Set\(\[\s*'remind'\s*\]\)/.test(main), 'the clock accepts only the kinds that exist (remind, for now): it is not a general notifier');
}

if (failures) { console.error(`✗ watch: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ watch: ${checks} checks — only your own bells, local time, an hour's grace, off until you say, and nothing else read`);
