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
   C1 keys only; the tray, the hotkey and check-ins add theirs when they land. */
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

/** The bells due from an hour ago to a day and a half ahead, soonest first.
    Each item: { id, entryId, at (ms), kind:'remind', title, body }.
    `id` names the entry AND its time, so a moved reminder is a new item. */
export function dueSoon(calendar, { now = new Date(), staleMin = STALE_MIN, horizonMin = HORIZON_MIN } = {}) {
  const t = now.getTime();
  const out = [];
  for (const e of calendar || []) {
    if (!e || !e.remind || e.reminded || !e.start || !DAY.test(e.date || '')) continue;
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
