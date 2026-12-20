/* ================================================================
   [TODAY] SEBASTIAN KEEPS WATCH: what is due, and when.
   plans/HANDOFF-2026-12-21.md slice C1; plans/SEBASTIAN-AT-A-WORD.md slice 3.

   Pure. No DOM, no save, no clock of its own: the caller hands in `now`.
   The renderer computes the schedule from the visitor's own calendar and
   hands it to the desktop app's main process, which keeps the time (it is
   never throttled, and it is awake while the window is minimized, which the
   game loop is not). The renderer decides WHAT; the main process decides
   only WHEN.

   THE LINE THAT DOES NOT MOVE (DESIGN-PRINCIPLES objective 1):
     He asks; he doesn't watch. Only what is in the Pavilion is read: the
     bells you set on your own calendar. Never another app, a window title,
     a site, a keystroke or the screen. Off until you turn it on; one press
     quiets him for the day.
   ================================================================ */

/* The `sebWatch` settings key (owner: residents, systems/owners.js).
   C1 keys only; the tray and the hotkey add theirs when they land. Check-ins
   (C2) need no setting: each 🎯 on a block is its own, pressed, opt-in, and
   "Quiet for today" quiets them with the bells. */
export const WATCH_DEFAULTS = Object.freeze({ notify: false, mutedUntil: '' });
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Only known keys, only sane values. Anything else is unstorable. */
export function cleanWatch(w) {
  const x = w && typeof w === 'object' ? w : {};
  return {
    notify: x.notify === true,
    mutedUntil: typeof x.mutedUntil === 'string' && DAY.test(x.mutedUntil) ? x.mutedUntil : '',
  };
}

/** "Quiet for today" holds until the end of `mutedUntil`. */
export function isMuted(w, todayKey) {
  return !!(w && w.mutedUntil && todayKey && w.mutedUntil >= todayKey);
}

export const localDateKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* A reminder rung up to an hour late still helps (you opened the Pavilion at
   10:20 and the 10:00 bell is still news). Later than that it is let pass
   quietly: the same rule sweepReminders() has always kept. */
export const STALE_MIN = 60;
/* Far enough to cover the night: a window minimized at 23:00 still rings the
   08:00 bell, and the renderer re-sends the schedule well within a day. */
export const HORIZON_MIN = 36 * 60;
export const MAX_ITEMS = 50;

/* ================================================================
   🎯 KEEP ME ON IT — the agreement, and its check-ins (slice C2).

   The steward: "Someone who could not only organize my schedule but can also
   interrupt me … and help me get back on track with the proposed schedule we
   talked about together." Decided 2026-12-20: NOTIFY + CHECK IN.

   A timed block with an end can be marked 🎯 (`e.watch`). Sebastian then
   asks, at most three times: at the START, HALFWAY (blocks of 45 minutes or
   more), and at the END. The answers are a fact about the day, never a
   grade (`recordCheckIn` in systems/today/commands.js).

   ONLY THE LATEST DUE POINT RINGS. Open the Pavilion after a block has ended
   and you are asked "did you keep it?", once. The start and the middle you
   missed are let go quietly. Three notifications at once would be the nag this
   house refuses, and asking "still on it?" about a block that is over would
   be a question that has no right answer. One rule, here, for the in-app
   sweep AND the desktop clock, so the two cannot disagree.
   ================================================================ */
export const CHECKIN_POINTS = ['start', 'mid', 'end'];
export const MID_MIN_BLOCK = 45;
/* What each point may be answered with. Start and middle are about NOW; the
   end is about the block. "quiet" is not an answer: it is a switch. */
export const CHECKIN_ANSWERS = Object.freeze({
  start: ['on', 'change'],
  mid: ['on', 'back', 'change'],
  end: ['kept', 'partly', 'not'],
});
export const KEPT_WORDS = Object.freeze({ kept: 'kept it', partly: 'partly', not: 'not today' });
/* The bridge's word for a point (the main process names kinds, not points). */
export const KIND_OF_POINT = Object.freeze({ start: 'start', mid: 'checkin', end: 'end' });
export const POINT_OF_KIND = Object.freeze({ start: 'start', checkin: 'mid', end: 'end' });

const hm = (s) => { const m = /^(\d{2}):(\d{2})$/.exec(String(s || '')); if (!m) return null; const h = +m[1], n = +m[2]; return h < 24 && n < 60 ? h * 60 + n : null; };
const fmt = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

/** A block can be kept-on only with a start and an end after it. */
export function canWatch(e) {
  const s = hm(e && e.start), f = hm(e && e.end);
  return s !== null && f !== null && f > s && DAY.test((e && e.date) || '');
}

/** The check-in points of a 🎯 block: [{ point, time:'HH:MM', at (local ms) }]. */
export function checkInPoints(e) {
  if (!e || !e.watch || !canWatch(e)) return [];
  const s = hm(e.start), f = hm(e.end);
  const [y, mo, d] = e.date.split('-').map(Number);
  const at = (min) => new Date(y, mo - 1, d, Math.floor(min / 60), min % 60, 0, 0).getTime();
  const pts = [{ point: 'start', time: fmt(s), at: at(s) }];
  if (f - s >= MID_MIN_BLOCK) { const m = s + Math.round((f - s) / 2); pts.push({ point: 'mid', time: fmt(m), at: at(m) }); }
  pts.push({ point: 'end', time: fmt(f), at: at(f) });
  return pts;
}

/** What to do about a 🎯 block right now: { ring, letGo }.
    `ring` is the ONE point to ask (the latest due, unrung, within the hour's
    grace), or null; `letGo` are the points to mark rung quietly — passed,
    superseded by a later one, or answered already (an end you answered from
    the calendar needs no question). */
export function checkInDue(e, { now = new Date(), staleMin = STALE_MIN } = {}) {
  const t = now.getTime();
  const rung = (e && e.rung) || {};
  const due = checkInPoints(e).filter(p => p.at <= t && !rung[p.point]);
  if (!due.length) return { ring: null, letGo: [] };
  const last = due[due.length - 1];
  const answered = e.kept && last.point === 'end';
  const ring = (!answered && t - last.at <= staleMin * 60000) ? last : null;
  return { ring, letGo: due.filter(p => p !== ring).map(p => p.point) };
}

/** The words of one check-in, for the card, the bar and the notification. */
export function checkInWords(e, point) {
  const t = String((e && e.title) || 'Your block').slice(0, 100);
  const span = (e.start || '') + '–' + (e.end || '');
  if (point === 'start') return { title: '🎯 ' + t + ' — now', body: span + '. You asked to be kept on it. Click to check in.' };
  if (point === 'mid') return { title: '🎯 Still on ' + t + '?', body: 'Until ' + e.end + '. Click to answer: still on it, back to it, or change the plan.' };
  return { title: '🎯 ' + t + ' — done?', body: 'It was ' + span + '. Kept it, partly, or not today: a fact about the day.' };
}

/** The bells due from an hour ago to a day and a half ahead, soonest first.
    Each item: { id, entryId, at (ms), kind, title, body } where kind is
    'remind' (a bell you set) or 'start' | 'checkin' | 'end' (a 🎯 block).
    `id` names the entry AND its time, so a moved reminder is a new item.
    A 🎯 block's start check-in supersedes its bell: one tap, not two. */
export function dueSoon(calendar, { now = new Date(), staleMin = STALE_MIN, horizonMin = HORIZON_MIN } = {}) {
  const t = now.getTime();
  const out = [];
  for (const e of calendar || []) {
    if (!e || !DAY.test((e && e.date) || '')) continue;
    if (e.watch && canWatch(e)) {
      /* Past points: only the one checkInDue() would ring. Future points: all
         of them, so the clock has them while the window is minimized. */
      const { ring } = checkInDue(e, { now, staleMin });
      const rung = e.rung || {};
      for (const p of checkInPoints(e)) {
        if (rung[p.point] || (p.at <= t && !(ring && ring.point === p.point))) continue;
        if (p.point !== 'start' && e.kept) continue;
        if (p.at > t + horizonMin * 60000) continue;
        const w = checkInWords(e, p.point);
        out.push({ id: KIND_OF_POINT[p.point] + ':' + e.id + ':' + e.date + 'T' + p.time,
          entryId: e.id, at: p.at, kind: KIND_OF_POINT[p.point], title: w.title,
          body: w.body + (e.date === localDateKey(now) ? '' : ' · ' + e.date) });
      }
      continue;
    }
    if (!e.remind || e.reminded || !e.start) continue;
    const [h, m] = String(e.start).split(':').map(Number);
    if (!(h >= 0 && h < 24 && m >= 0 && m < 60)) continue;
    const [y, mo, d] = e.date.split('-').map(Number);
    const at = new Date(y, mo - 1, d, h, m, 0, 0).getTime();
    if (at < t - staleMin * 60000 || at > t + horizonMin * 60000) continue;
    out.push({
      id: 'remind:' + e.id + ':' + e.date + 'T' + e.start,
      entryId: e.id, at, kind: 'remind',
      title: '🎩 ' + String(e.title || 'Your reminder').slice(0, 100),
      body: e.start + (e.end ? '–' + e.end : '') + (e.date === localDateKey(now) ? '' : ' · ' + e.date)
        + ' · the time you set. Click to see your day.',
    });
  }
  out.sort((a, b) => a.at - b.at);
  /* Fifty bells inside a day and a half is not a plan anyone has; the cap is
     a bound on what crosses the bridge, and the count says if it bit. */
  return out.length > MAX_ITEMS ? Object.assign(out.slice(0, MAX_ITEMS), { more: out.length - MAX_ITEMS }) : out;
}

/* ---- 📍 WHERE a block's work happens (slice C2b) ---------------------------------
   The one drift Sebastian can see is inside the Pavilion: a 🎯 block names a
   room (`e.where`, a key of data/places.js), and if you have been in another
   for DRIFT_MIN minutes during it, the now strip says so, quietly, with a
   Back to it. He reads which panel is open; never what is in it.

   THE GUESS is from the title, and deliberately small: a wrong room is worse
   than none (rule 6), because the strip would tell you that you are away
   from a desk you are sitting at. So a title with no word below has NO
   guess, and no drift. The guess is shown on the block and one choice
   changes it; `where: ''` is "anywhere, do not mention where I am".
   Every value must be a real place (npm test, test/systems/watch.mjs). */
export const DRIFT_MIN = 10;
/* EXACT WORDS, not stems: a prefix guessed "Get ready" as reading, "Labour"
   as the Lab and "Notebook" as Your Notes. One word -> one room. */
const W = (place, words) => words.split(' ').map(w => [w, place]);
export const WHERE_WORDS = Object.freeze(Object.fromEntries([
  ...W('planner', 'write writes writing written journal journaling journalling draft drafting essay essays'),
  ...W('yourshelf', 'read reads reading chapter chapters'),
  ...W('notes', 'note notes'),
  ...W('learning', 'study studying studies learn learning'),
  ...W('courses', 'lesson lessons course courses coursework module modules'),
  ...W('research', 'research researching'),
  ...W('lab', 'lab experiment experiments experimenting circuit circuits solder soldering'),
  ...W('grantdesk', 'grant grants'),
  ...W('computer', 'code coding programming'),
]));
/** A place key guessed from a title, or '' when nothing says. First word wins. */
export function guessWhere(title, places) {
  for (const w of String(title || '').toLowerCase().split(/[^a-z]+/)) {
    const k = w && WHERE_WORDS[w];
    if (k && places && places[k]) return k;
  }
  return '';
}
/** Where a block's work happens: { key, how } — how is 'set' (you chose it),
    'guess' (from the title), 'anywhere' (you said so), 'none' (no guess) or
    'gone' (a room that no longer exists; said, never silently dropped). */
export function whereOf(e, places) {
  if (e && typeof e.where === 'string') {
    if (e.where === '') return { key: '', how: 'anywhere' };
    return places && places[e.where] ? { key: e.where, how: 'set' } : { key: '', how: 'gone', was: e.where };
  }
  const g = guessWhere(e && e.title, places);
  return g ? { key: g, how: 'guess' } : { key: '', how: 'none' };
}
