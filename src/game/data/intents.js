/* ================================================================
   [INTENTS] — what Sebastian understood you to mean. Pure, deterministic,
   no model (CLAUDE.md rule 7). plans/SEBASTIAN-AT-A-WORD.md, slice 1.

   This is why the bar works the same on a terrible local model or on none:
   the five commands are understood by THIS file, and a model is only ever
   asked when nothing here matches (kind 'ask', your words handed on as
   yours).

     open      "open the calendar", "go to the lab", "take me to my shelf"
     today     "today", "what's on today", "my day", "agenda"
     note      "note: …", "write down …", "jot …"
               "fix: …" / "friction: …" / "bug: …" → a note tagged friction
     todo      "todo: …", "add task …", "add … to my list"
     remind    "remind me to stretch at 4", "remind me in 20 minutes to …"
     ask       anything else

   RIGHT VIEW, not a guess: parseIntent returns READINGS. One reading means
   it is sure. More than one ("at 3" is 03:00 or 15:00; "open the desk" is
   two desks) means the bar shows them all and you choose; the most likely
   is first. A reminder with no time is not invented a time: its readings
   offer it as a to-do instead.
   ================================================================ */

/* ---- dates ------------------------------------------------------------ */
export function keyOf(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const plusDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const hhmm = (h, m) => String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY_RE = '(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?';
const dayIndex = (w) => DAYS.findIndex(d => d.startsWith(w.slice(0, 3)));

/* "2:00 PM Call", "10:30-11:30 Writing", "9am Meditate" → { start, end?, title }
   or null when there's no leading time. Moved here from ui/overlays.js
   (2026-12-19) so there is ONE reader of a written time; "Send this plan to
   today" imports it. Kept deliberately forgiving: a butler writes for a
   person, not a parser, so we read what a person would write. */
export function parseScheduleTime(raw) {
  const m = raw.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?)?\s*[-–—:.)]?\s*(.+)$/i);
  if (!m) return null;
  const to24 = (h, min, ap) => {
    h = parseInt(h, 10); min = min ? parseInt(min, 10) : 0;
    if (ap) { ap = ap.toLowerCase(); if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; }
    if (h > 23 || min > 59) return null;
    return hhmm(h, min);
  };
  const start = to24(m[1], m[2], m[3]); if (!start) return null;
  const title = (m[7] || '').trim(); if (title.length < 2) return null; // a bare time with no activity isn't schedulable
  const end = m[4] ? to24(m[4], m[5], m[6] || m[3]) : undefined;      // borrow the start's am/pm if the end leaves it off
  return { start, end, title };
}

/* Find the WHEN inside a sentence and take it out.
   Returns { rest, date?, times:[ 'HH:MM', … ] } — `times` has two entries
   when the clock is ambiguous ("at 3"), nearest-future first. */
export function parseWhen(text, now = new Date()) {
  let rest = ' ' + text + ' ';
  let date = null, times = [], relative = false;
  const cut = (re) => { const m = rest.match(re); if (m) rest = rest.replace(m[0], ' '); return m; };

  /* "in 20 minutes", "in an hour", "in 2 hours" — a moment, date and time both */
  let m = cut(/\s(?:in)\s+(an?|\d{1,3})\s*(m|mins?|minutes?|h|hrs?|hours?)\b/i);
  if (m) {
    const n = /^an?$/i.test(m[1]) ? 1 : parseInt(m[1], 10);
    const at = new Date(now.getTime() + n * (/^h/i.test(m[2]) ? 3600e3 : 60e3));
    date = keyOf(at); times = [hhmm(at.getHours(), at.getMinutes())]; relative = true;
  }
  if (!relative) {
    if (cut(/\s(?:on\s+)?today\b/i) || cut(/\s(?:this\s+)?(?:tonight|this evening)\b/i)) date = keyOf(now);
    else if (cut(/\s(?:on\s+)?tomorrow\b/i)) date = keyOf(plusDays(now, 1));
    else if ((m = cut(new RegExp('\\s(?:on\\s+|next\\s+|this\\s+)?(' + DAY_RE + ')\\b', 'i')))) {
      /* the coming one, never today ("monday" said on a Monday means next week) */
      const want = dayIndex(m[1].toLowerCase());
      let n = (want - now.getDay() + 7) % 7; if (n === 0) n = 7;
      date = keyOf(plusDays(now, n));
    } else if ((m = cut(/\s(?:on\s+)?(\d{4})-(\d{2})-(\d{2})\b/))) date = m[1] + '-' + m[2] + '-' + m[3];

    /* the clock: "at 3", "at 3pm", "3:30 pm", "15:30", "noon" */
    if (cut(/\s(?:at\s+)?noon\b/i)) times = ['12:00'];
    else if ((m = cut(/\s(?:at\s+)?(\d{1,2}):(\d{2})\s*(am|pm|a\.m\.|p\.m\.)?(?=\s)/i))
          || (m = cut(/\s(?:at\s+)?(\d{1,2})()\s*(am|pm|a\.m\.|p\.m\.)(?=\s)/i))
          || (m = cut(/\sat\s+(\d{1,2})()(?=\s)/i))) {
      let h = parseInt(m[1], 10); const min = m[2] ? parseInt(m[2], 10) : 0;
      const ap = (m[3] || '').toLowerCase().replace(/\./g, '');
      if (h <= 23 && min <= 59) {
        if (ap === 'pm' && h < 12) h += 12;
        if (ap === 'am' && h === 12) h = 0;
        if (ap || h === 0 || h > 12) times = [hhmm(h, min)];
        else {
          /* AMBIGUOUS: "at 3" is 03:00 or 15:00 (and "at 12" is noon or
             midnight). Both readings, the next one still ahead first. */
          const am = hhmm(h === 12 ? 0 : h, min), pm = hhmm(h === 12 ? 12 : h + 12, min);
          const nowHM = hhmm(now.getHours(), now.getMinutes());
          const sameDay = !date || date === keyOf(now);
          times = (sameDay && am <= nowHM && pm > nowHM) || (!sameDay && h < 7) || (sameDay && am > nowHM && h < 7)
            ? [pm, am] : [am, pm];
        }
      }
    }
  }
  return { rest: rest.replace(/\s+/g, ' ').trim(), date, times, relative };
}

/* ---- rooms ---------------------------------------------------------------- */
/* Words people use for a room that are not its label. Small on purpose;
   each must point at a real key in PLACES (npm test checks). */
export const ROOM_WORDS = {
  library: 'yourshelf', shelf: 'yourshelf', books: 'yourshelf', 'my shelf': 'yourshelf', 'my books': 'yourshelf',
  desk: 'planner', 'writing desk': 'planner', notes: 'notes', 'my notes': 'notes',
  calendar: 'calendar', schedule: 'calendar', lab: 'lab', tree: 'greenhouse', 'my tree': 'greenhouse',
  courses: 'courses', missions: 'missions', records: 'records', computer: 'computer',
};
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\b(the|a|an|my|your)\b/g, ' ')
  .replace(/'s\b/g, '').replace(/\s+/g, ' ').trim();

export function matchPlaces(query, places) {
  const q = norm(query);
  if (!q) return [];
  const raw = String(query).toLowerCase().replace(/^(the|my)\s+/, '').trim();
  const alias = ROOM_WORDS[raw] || ROOM_WORDS[q];
  if (alias && places[alias]) return [alias];
  const exact = Object.keys(places).filter(k => k === q || norm(places[k].label) === q);
  if (exact.length) return exact;
  const words = q.split(' ').filter(w => w.length > 2);
  if (!words.length) return [];
  return Object.keys(places).filter(k => {
    const hay = norm(places[k].label) + ' ' + k;
    return words.every(w => hay.split(' ').some(h => h.startsWith(w)));
  });
}

/* ---- the reader ------------------------------------------------------------- */
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function noteFrom(text, extra = {}) {
  const t = text.trim();
  const nl = t.indexOf('\n');
  const first = (nl < 0 ? t : t.slice(0, nl)).trim();
  const title = first.length > 60 ? first.slice(0, 57).replace(/\s+\S*$/, '') + '…' : first;
  return { kind: 'note', title: cap1(title || 'Untitled note'), body: t, ...extra };
}
function niceDate(key, now) {
  if (key === keyOf(now)) return 'today';
  if (key === keyOf(plusDays(now, 1))) return 'tomorrow';
  const d = new Date(key + 'T00:00:00');
  return DAYS[d.getDay()].replace(/^./, c => c.toUpperCase()) + ' ' + key;
}

/** ctx: { now?: Date, places?: PLACES }. Returns { readings: [intent…] }. */
export function parseIntent(input, ctx = {}) {
  const now = ctx.now || new Date();
  const places = ctx.places || {};
  let text = String(input || '').trim();
  if (!text) return { readings: [] };
  text = text.replace(/^(?:sebastian|seb)\s*[,:]?\s+/i, '').replace(/^(?:please|could you|can you|would you)\s+/i, '').trim();
  const low = text.toLowerCase();
  let m;

  /* friction — the positive loop. Checked first: "fix: the reader lost my page" */
  if ((m = text.match(/^(fix|friction|bug)\s*:\s*([\s\S]+)/i))) {
    return { readings: [noteFrom(m[2], { friction: true, tags: ['friction'],
      summary: 'Note the friction: “' + m[2].trim().slice(0, 80) + '”' })] };
  }

  /* note */
  if ((m = text.match(/^(?:note|jot(?:\s+down)?|write\s+down|make\s+a\s+note(?:\s+of)?|take\s+a\s+note)\s*(?::|that\b|-)?\s*([\s\S]+)/i))) {
    const n = noteFrom(m[1]);
    return { readings: [{ ...n, summary: 'A note: “' + n.title + '”' }] };
  }

  /* reminder */
  if ((m = text.match(/^(?:remind\s+me|reminder\s*:?|set\s+a\s+reminder)\s*(?:to\s+|that\s+|about\s+)?([\s\S]+)/i))) {
    const w = parseWhen(m[1], now);
    const what = w.rest.replace(/^(?:to|that|about)\s+/i, '').replace(/\s+(?:to|at|on)$/i, '').trim();
    if (!what) return { readings: [{ kind: 'ask', text, summary: 'Ask Sebastian' }] };
    if (!w.times.length) {
      /* no time: never invent one. Offer it as a to-do, or ask for a time. */
      return { readings: [{ kind: 'todo', text: cap1(what), date: w.date || keyOf(now), needsTime: true,
        summary: 'No time given, so: a to-do for ' + niceDate(w.date || keyOf(now), now) + ': “' + cap1(what) + '” (add “at 4” to make it a reminder)' }] };
    }
    const nowHM = hhmm(now.getHours(), now.getMinutes());
    return { readings: w.times.map(t => {
      let date = w.date || keyOf(now);
      /* a clock time already gone today, with no day said, means tomorrow —
         and the preview says "tomorrow" so you see it (Right View) */
      if (!w.date && !w.relative && t <= nowHM) date = keyOf(plusDays(now, 1));
      return { kind: 'remind', title: cap1(what), date, start: t,
        summary: 'Remind you: “' + cap1(what) + '” · ' + niceDate(date, now) + ' ' + t };
    }) };
  }

  /* to-do */
  if ((m = text.match(/^(?:to-?do|task|add\s+(?:a\s+)?(?:task|to-?do))\s*:?\s*([\s\S]+)/i))
   || (m = text.match(/^add\s+([\s\S]+?)\s+to\s+(?:my\s+)?(?:list|to-?dos?|tasks|today)$/i))) {
    const w = parseWhen(m[1], now);
    const what = cap1(w.rest || m[1].trim());
    const date = w.date || keyOf(now);
    return { readings: [{ kind: 'todo', text: what, date, summary: 'A to-do for ' + niceDate(date, now) + ': “' + what + '”' }] };
  }

  /* today's plan */
  if (/^(?:today|my day|agenda|plan|today'?s plan|what'?s (?:on )?(?:for )?today|what(?:'s| is) (?:my|the) (?:plan|day|agenda)(?: today)?|read (?:me )?(?:my |today'?s |the )?(?:plan|day))[?.!]*$/i.test(low)) {
    return { readings: [{ kind: 'today', summary: "Read you today's plan" }] };
  }

  /* open a room */
  if ((m = text.match(/^(?:open|go\s+to|take\s+me\s+to|show(?:\s+me)?|visit)\s+(.+?)[.!]*$/i))) {
    const hits = matchPlaces(m[1], places);
    if (hits.length) return { readings: hits.slice(0, 4).map(k => ({ kind: 'open', place: k,
      label: places[k].label, door: places[k].door, summary: 'Open ' + places[k].icon + ' ' + places[k].label })) };
    return { readings: [{ kind: 'ask', text, summary: 'No room called “' + m[1] + '”. Ask Sebastian instead' }] };
  }
  /* a room's own name, said alone */
  if (text.split(/\s+/).length <= 4) {
    const hits = matchPlaces(text, places);
    if (hits.length === 1 || (hits.length > 1 && hits.length <= 4 && norm(text).length > 3)) {
      return { readings: [...hits.slice(0, 4).map(k => ({ kind: 'open', place: k,
        label: places[k].label, door: places[k].door, summary: 'Open ' + places[k].icon + ' ' + places[k].label })),
        { kind: 'ask', text, summary: 'Or ask Sebastian' }] };
    }
  }
  return { readings: [{ kind: 'ask', text, summary: 'Ask Sebastian' }] };
}

/* The kinds a standing permission may name — ONE kind each, nothing implies
   another, and there is no "all". Publishing, deleting and moving you are
   not here and can never be stored (plans/SEBASTIAN-AT-A-WORD.md §0½.2). */
export const GRANTABLE = Object.freeze(['remind', 'note', 'todo']);
export function cleanPermissions(p) {
  const out = {};
  for (const k of GRANTABLE) out[k] = !!(p && p[k] === true);
  return out;
}
