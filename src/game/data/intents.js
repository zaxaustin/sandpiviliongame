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
     event     "block 2-4pm for writing", "book a call with Sam tomorrow at 3
               for an hour", "schedule the dentist friday at 2:30pm"
     reschedule "move the dentist to 4pm", "push stand-up to monday",
               "push writing back 30 minutes"   (matched in ctx.events)
     now       "what's next", "what should I be doing"
     free      "when am I free tomorrow"
     ask       anything else

   ctx: { now, places, events (the calendar from today on), defaultDate
   (the day the calendar is showing, so an undated phrase lands there) }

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
  let date = null, times = [], slots = [], duration = 0, relative = false;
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

    /* a LENGTH first, so "for 2 hours" is never read as a clock:
       "for an hour", "for 90 minutes", "for 2 hours", "for half an hour" */
    if ((m = cut(/\sfor\s+(?:(half an hour)|(an?|\d{1,3}(?:\.5)?)\s*(m|mins?|minutes?|h|hrs?|hours?)\b)/i))) {
      duration = m[1] ? 30 : Math.round((/^an?$/i.test(m[2]) ? 1 : parseFloat(m[2])) * (/^h/i.test(m[3]) ? 60 : 1));
    }
    /* a RANGE: "2-4pm", "from 9 to 11", "14:00–15:30", "11-1pm" */
    if ((m = cut(/\s(?:from\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|—|to|until|till)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?(?=\s)/i))) {
      const h1 = +m[1], m1 = +(m[2] || 0), h2 = +m[4], m2 = +(m[5] || 0);
      let a1 = (m[3] || '').toLowerCase(), a2 = (m[6] || '').toLowerCase();
      if (h1 <= 23 && h2 <= 23 && m1 <= 59 && m2 <= 59) {
        const conv = (h, ap) => (ap === 'pm' && h < 12 ? h + 12 : ap === 'am' && h === 12 ? 0 : h);
        if (a2 && !a1) a1 = (h1 === 12 || h1 <= h2) ? a2 : (a2 === 'pm' ? 'am' : 'pm');   // 2-4pm → 2pm; 11-1pm → 11am
        if (a1 && !a2) a2 = a1;
        const mk = (s1, s2) => { let e = s2; if (e <= s1) e += 12 * 60; return e < 24 * 60 ? { start: fromMin(s1), end: fromMin(e) } : null; };
        if (a1 || h1 > 12 || h2 > 12 || h1 === 0) {
          const s = mk(conv(h1, a1) * 60 + m1, conv(h2, a2) * 60 + m2);
          if (s) slots = [s];
        } else {
          /* AMBIGUOUS, like "at 3": "9 to 11" is morning or night. Both. */
          const am = mk((h1 % 12) * 60 + m1, (h2 % 12) * 60 + m2);
          const pm = mk((h1 % 12 + 12) * 60 + m1, (h2 % 12 + 12) * 60 + m2);
          slots = [am, pm].filter(Boolean);
          if (pmFirst(h1, am && am.start, pm && pm.start)) slots.reverse();
        }
      }
    }
    /* the clock: "at 3", "at 3pm", "3:30 pm", "15:30", "noon" */
    if (slots.length) { /* a range already set the clock */ }
    else if (cut(/\s(?:at\s+)?noon\b/i)) times = ['12:00'];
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
          times = pmFirst(h, am, pm) ? [pm, am] : [am, pm];
        }
      }
    }
  }
  if (!slots.length) slots = times.map(t => ({ start: t }));
  if (duration) slots = slots.map(s => s.end ? s : { ...s, end: fromMin(Math.min(23 * 60 + 59, toMin(s.start) + duration)) });
  times = slots.map(s => s.start);
  return { rest: rest.replace(/\s+/g, ' ').trim(), date, times, slots, duration, relative };

  /* which reading of an ambiguous hour comes first: the next one still ahead
     today; on another day, afternoon for 1–6 ("at 3" is rarely 3 a.m.) */
  function pmFirst(h, am, pm) {
    const nowHM = hhmm(now.getHours(), now.getMinutes());
    const sameDay = !date || date === keyOf(now);
    return !!((sameDay && am && am <= nowHM && pm > nowHM) || (!sameDay && h < 7) || (sameDay && am > nowHM && h < 7));
  }
}
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
const fromMin = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');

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
  /* The day a phrase means when it names none: today, or the day the calendar
     is showing (ctx.defaultDate) — so "block 2-4 for writing" typed while
     looking at Friday goes on Friday. The preview always names the day. */
  const day0 = ctx.defaultDate || keyOf(now);
  const nowHM = hhmm(now.getHours(), now.getMinutes());
  const goneToday = (w, t) => !w.date && !w.relative && day0 === keyOf(now) && t <= nowHM;
  const range = (s) => s.start + (s.end ? '–' + s.end : '');
  /* 🎯 "… and keep me on it" (slice C2b): said with a new entry, it marks the
     entry for check-ins. Stripped ONLY where an entry is made (below), so a
     note that happens to end in these words keeps them. Needs an end time;
     without one the reading says so rather than dropping it quietly. */
  const KEEP = /(?:\s*[,;]\s*|\s+)(?:and\s+)?(?:keep\s+me\s+on\s+(?:it|track|task|this)|check\s+in\s+(?:on|with)\s+me)[.!]*$/i;
  const keep = KEEP.test(text) && !/^(?:keep|check)\b/i.test(text);
  const textE = keep ? text.replace(KEEP, '').trim() : text;
  const bell = (s) => keep && s.end ? ' 🎯 he checks in' : ' 🔔' + (keep ? ' · 🎯 needs an end time, so no check-ins (say “' + s.start + '–…”)' : '');

  /* friction — the positive loop. Checked first: "fix: the reader lost my page" */
  if ((m = text.match(/^(fix|friction|bug)\s*:\s*([\s\S]+)/i))) {
    return { readings: [noteFrom(m[2], { friction: true, tags: ['friction'],
      summary: 'Note the friction: “' + m[2].trim().slice(0, 80) + '”' })] };
  }

  /* note. "add a note" / "new note" (S3, 2026-12-21): the scout typed "add a
     note: …" and got a TO-DO titled "A note: …", because the calendar's
     "add …" below caught it first and, with no time, made a to-do. */
  if ((m = text.match(/^(?:note|jot(?:\s+down)?|write\s+down|make\s+a\s+note(?:\s+of)?|take\s+a\s+note|(?:add|new|save)\s+(?:a\s+)?note)\s*(?::|that\b|-)?\s*([\s\S]+)/i))) {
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
      return { readings: [{ kind: 'todo', text: cap1(what), date: w.date || day0, needsTime: true,
        summary: 'No time given, so: a to-do for ' + niceDate(w.date || day0, now) + ': “' + cap1(what) + '” (add “at 4” to make it a reminder)' }] };
    }
    return { readings: w.times.map(t => {
      let date = w.date || day0;
      /* a clock time already gone today, with no day said, means tomorrow —
         and the preview says "tomorrow" so you see it (Right View) */
      if (goneToday(w, t)) date = keyOf(plusDays(now, 1));
      return { kind: 'remind', title: cap1(what), date, start: t,
        summary: 'Remind you: “' + cap1(what) + '” · ' + niceDate(date, now) + ' ' + t };
    }) };
  }

  /* moving an entry — "move the dentist to 4pm", "push stand-up to tomorrow",
     "push writing back 30 minutes". Matched against ctx.events (the calendar
     from today on); more than one match → every one is a reading. */
  const VERB_MOVE = '(?:move|push|reschedule|shift|bump)';
  if ((m = text.match(new RegExp('^' + VERB_MOVE + '\\s+(.+?)\\s+(back|later|forward|earlier|up)\\s+(?:by\\s+)?(?:(half an hour)|(an?|\\d{1,3})\\s*(m|mins?|minutes?|h|hrs?|hours?))[.!]*$', 'i')))) {
    const delta = (m[3] ? 30 : (/^an?$/i.test(m[4]) ? 1 : +m[4]) * (/^h/i.test(m[5] || 'h') ? 60 : 1)) * (/back|later/i.test(m[2]) ? 1 : -1);
    const hits = matchEvents(m[1], ctx.events).filter(e => e.start);
    const readings = hits.slice(0, 4).map(e => {
      const s = toMin(e.start) + delta;
      if (s < 0 || s >= 24 * 60) return null;
      const start = fromMin(s), end = e.end ? fromMin(Math.min(23 * 60 + 59, toMin(e.end) + delta)) : undefined;
      return { kind: 'reschedule', id: e.id, title: e.title, date: e.date, start, end,
        summary: 'Move “' + e.title + '” ' + niceDate(e.date, now) + ' ' + e.start + ' → ' + start + (end ? '–' + end : '') };
    }).filter(Boolean);
    if (readings.length) return { readings };
    return { readings: [{ kind: 'ask', text, summary: 'Nothing timed on the calendar called “' + m[1] + '” from today on. Ask Sebastian instead' }] };
  }
  if ((m = text.match(new RegExp('^' + VERB_MOVE + '\\s+(.+?)\\s+(?:to|until|till)\\s+(.+?)[.!]*$', 'i')))) {
    const w = parseWhen(m[2], now);
    const hits = matchEvents(m[1], ctx.events);
    if (!hits.length) return { readings: [{ kind: 'ask', text, summary: 'Nothing on the calendar called “' + m[1] + '” from today on. Ask Sebastian instead' }] };
    if (!w.date && !w.slots.length) return { readings: [{ kind: 'ask', text, summary: 'Move it to when? Try “to 4pm” or “to tomorrow”' }] };
    const readings = [];
    for (const e of hits.slice(0, 3)) {
      for (const s of (w.slots.length ? w.slots.slice(0, 2) : [null])) {
        const date = w.date || e.date;
        readings.push({ kind: 'reschedule', id: e.id, title: e.title, date, start: s ? s.start : undefined, end: s ? s.end : undefined,
          summary: 'Move “' + e.title + '” ' + niceDate(e.date, now) + (e.start ? ' ' + e.start : '') + ' → ' + niceDate(date, now) + (s ? ' ' + range(s) : (e.start ? ' ' + e.start : '')) });
      }
    }
    return { readings };
  }

  /* an entry on the calendar — "block 2-4pm for writing", "schedule the
     dentist friday at 2:30pm", "book a call with Sam tomorrow at 3 for an hour".
     A timed entry is belled (🔔 in the preview): the point is that it reaches
     you when it starts. "add …" with no time or day is a to-do, not an entry. */
  if ((m = textE.match(/^(schedule|block(?:\s+out)?|book|put|add)\s+([\s\S]+)/i))
      && !/^add\s+(?:a\s+)?(?:task|to-?do)\b/i.test(textE) && !/\s+to\s+(?:my\s+)?(?:list|to-?dos?|tasks|today)$/i.test(textE)) {
    /* a length said FIRST ("block out 30 minutes for email") is the same as
       one said after ("… for 30 minutes") */
    const said = m[2].replace(/^(half an hour|(?:an?|\d{1,3}(?:\.5)?)\s*(?:m|mins?|minutes?|h|hrs?|hours?))\s+(?:for\s+)?([\s\S]+)$/i,
      (all, len, rest) => rest + ' for ' + len);
    const w = parseWhen(said, now);
    const what = cap1(w.rest.replace(/^(?:time\s+)?(?:for|in|on)\s+/i, '').replace(/\s+(?:on|at|for|from|in)$/i, '')
      .replace(/\s+(?:on|in)\s+(?:the\s+|my\s+)?calendar$/i, '').trim());
    if (!what) return { readings: [{ kind: 'ask', text, summary: 'Ask Sebastian' }] };
    if (!w.slots.length) {
      if (/^add$/i.test(m[1]) && !w.date) return { readings: [{ kind: 'todo', text: what, date: day0, summary: 'A to-do for ' + niceDate(day0, now) + ': “' + what + '” (give it a time to put it on the calendar)' }] };
      const date = w.date || day0;
      return { readings: [{ kind: 'event', title: what, date, start: '', end: '', remind: false,
        summary: 'On the calendar: “' + what + '” · ' + niceDate(date, now) + ' (no set time)' + (keep ? ' · 🎯 needs a start and an end, so no check-ins' : '') }] };
    }
    return { readings: w.slots.slice(0, 2).map(s => {
      const date = goneToday(w, s.start) ? keyOf(plusDays(now, 1)) : (w.date || day0);
      return { kind: 'event', title: what, date, start: s.start, end: s.end || '', remind: true, watch: !!(keep && s.end),
        summary: 'On the calendar: “' + what + '” · ' + niceDate(date, now) + ' ' + range(s) + bell(s) };
    }) };
  }

  /* 🎯 keep me on an entry already on the calendar (slice C2b): "keep me on
     it" (the block you are in, or the next one today), "keep me on writing"
     (by name). Never grantable: marking a block always asks first. */
  const timedFromToday = (ctx.events || []).filter(e => e && e.start && e.end && e.date >= keyOf(now));
  const nowOrNext = (list) => {
    const todays = list.filter(e => e.date === keyOf(now)).sort((a, b) => a.start.localeCompare(b.start));
    return todays.filter(e => e.start <= nowHM && nowHM < e.end).pop() || todays.find(e => e.start > nowHM) || null;
  };
  const blockWords = (e) => '“' + e.title + '” · ' + niceDate(e.date, now) + ' ' + e.start + '–' + e.end;
  if ((m = text.match(/^(?:keep\s+me\s+on\s+(?:(it|track|task|this)|(.+?))|check\s+in\s+on\s+me(?:\s+(?:for|during|with|about)\s+(.+?))?)[.!?]*$/i))) {
    const named = m[2] || m[3];
    const hits = named ? matchEvents(named, timedFromToday) : [nowOrNext(timedFromToday)].filter(Boolean);
    if (!hits.length) return { readings: [{ kind: 'ask', text, summary: named
      ? 'Nothing with a start and an end called “' + named + '” from today on. Give it both and I can keep you on it'
      : 'Nothing on now or next today with an end time. Try “block 2-4pm for writing and keep me on it”' }] };
    const open = hits.filter(e => !e.watch);
    if (!open.length) return { readings: [{ kind: 'ask', text, summary: 'Already keeping you on ' + blockWords(hits[0]) + '. (“stop checking in on ' + hits[0].title.toLowerCase() + '” to stop)' }] };
    return { readings: open.slice(0, 3).map(e => ({ kind: 'watch', id: e.id, title: e.title, date: e.date, start: e.start, end: e.end,
      summary: 'Keep you on ' + blockWords(e) + ' 🎯 he checks in at the start, ' + (toMin(e.end) - toMin(e.start) >= 45 ? 'halfway ' : '') + 'and the end' })) };
  }
  if ((m = text.match(/^(?:stop|don'?t|do\s+not)\s+check(?:ing)?\s+in(?:\s+on\s+(?:me\s+(?:for|during|about)\s+)?(.+?))?[.!]*$/i))) {
    const kept = timedFromToday.filter(e => e.watch);
    const hits = m[1] && !/^me$/i.test(m[1]) ? matchEvents(m[1], kept) : [nowOrNext(kept)].filter(Boolean);
    if (!hits.length) return { readings: [{ kind: 'ask', text, summary: 'Nothing you asked me to keep you on' + (m[1] ? ' called “' + m[1] + '”' : ' now or next today') + '. (Quiet for today is in What Sebastian has done)' }] };
    return { readings: hits.slice(0, 3).map(e => ({ kind: 'unwatch', id: e.id, title: e.title, date: e.date,
      summary: 'Stop checking in on ' + blockWords(e) })) };
  }

  /* what now — staying on topic */
  if (/^(?:now|next|focus|what'?s next|what(?:'s| is) now|what(?:'s| is) on now|what should i (?:be )?(?:do|doing|work on|working on)(?: now)?|what am i (?:supposed to be )?doing(?: now)?)[?.!]*$/i.test(low)) {
    return { readings: [{ kind: 'now', summary: 'What you are on now, and what is next' }] };
  }
  /* free time */
  if ((m = low.match(/^(?:when am i free|am i free|free time|what(?:'s| is) free|free slots?|when do i have time|gaps)\b\s*(.*?)[?.!]*$/i))) {
    const w = parseWhen(m[1], now);
    const date = w.date || day0;
    return { readings: [{ kind: 'free', date, summary: 'Your free time ' + niceDate(date, now) }] };
  }

  /* to-do */
  if ((m = text.match(/^(?:to-?do|task|add\s+(?:a\s+)?(?:task|to-?do))\s*:?\s*([\s\S]+)/i))
   || (m = text.match(/^add\s+([\s\S]+?)\s+to\s+(?:my\s+)?(?:list|to-?dos?|tasks|today)$/i))) {
    const w = parseWhen(m[1], now);
    const what = cap1(w.rest || m[1].trim());
    const date = w.date || day0;
    return { readings: [{ kind: 'todo', text: what, date, summary: 'A to-do for ' + niceDate(date, now) + ': “' + what + '”' }] };
  }

  /* how's my week — the schedule mirror (B3), read aloud with no model */
  if ((m = low.match(/^(?:how(?:'s| is| was| did)\s+(?:my|the|this)\s+(week|day)(?:\s+go)?|how\s+did\s+i\s+do(?:\s+(?:this\s+week|today))?|how\s+(?:is|was|did)\s+today(?:\s+go)?|my\s+week|week\s+in\s+review|(?:weekly|week)\s+review|review\s+(?:my|the|this)\s+week)[?.!]*$/i))) {
    const scope = /day|today/.test(low) ? 'today' : 'week';
    return { readings: [{ kind: 'week', scope, summary: scope === 'today' ? 'How today went, from your calendar and your answers' : 'How your week is going, from your calendar and your answers' }] };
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
  /* A TIME WITH NO VERB — "call mum at 4pm for an hour", "dentist friday
     2:30". Found by the morning walk (test/live/dogfood-walk.mjs, 2026-12-20):
     it is how people actually write an appointment, and it fell through to
     "Ask Sebastian", which needs a model. Never a guess: the entry is offered
     first, a reminder second, asking him last, and nothing is written until
     you press. Checked before a room's name, because a time makes it a plan. */
  {
    const w = parseWhen(textE, now);
    const what = cap1(w.rest.replace(/\s+(?:on|at|for|from|in|by)$/i, '').trim());
    if (w.slots.length && what && /[a-z]{2}/i.test(what)) {
      const dated = (s) => goneToday(w, s.start) ? keyOf(plusDays(now, 1)) : (w.date || day0);
      const s0 = w.slots[0];
      return { readings: [
        ...w.slots.slice(0, 2).map(s => ({ kind: 'event', title: what, date: dated(s), start: s.start, end: s.end || '', remind: true, watch: !!(keep && s.end),
          summary: 'On the calendar: “' + what + '” · ' + niceDate(dated(s), now) + ' ' + range(s) + bell(s) })),
        { kind: 'remind', title: what, date: dated(s0), start: s0.start,
          summary: 'Or just a reminder: “' + what + '” · ' + niceDate(dated(s0), now) + ' ' + s0.start },
        { kind: 'ask', text, summary: 'Or ask Sebastian' }] };
    }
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
export const GRANTABLE = Object.freeze(['remind', 'note', 'todo', 'event', 'reschedule']);

/* Calendar entries matching what someone typed ("the dentist", "stand-up"):
   every word must appear in the title. Soonest first. */
export function matchEvents(query, events) {
  const stop = new Set(['the', 'my', 'a', 'an', 'with', 'to']);
  const words = String(query || '').toLowerCase().split(/[\s-]+/).filter(w => w.length > 1 && !stop.has(w));
  if (!words.length) return [];
  const flat = (s) => String(s).toLowerCase().replace(/-/g, ' ');
  return (events || []).filter(e => e && e.title && words.every(w => flat(e.title).includes(w)))
    .sort((a, b) => (a.date + (a.start || '99')).localeCompare(b.date + (b.start || '99')));
}
export function cleanPermissions(p) {
  const out = {};
  for (const k of GRANTABLE) out[k] = !!(p && p[k] === true);
  return out;
}
