/* ================================================================
   [GROWTH] THE SCHEDULE MIRROR — slice B3 (CREDIT-AND-COMMONS S2c).

   The steward, 2026-12-20: "what's a good schedule … not cutting corners
   but gaining knowledge slowly and steadily", and, 2026-12-21, Stage 1:
   "finish the schedule mirror and 'how's my week?' in Sebastian".

   What your own week says, read from two things you made: the calendar
   (and your answers when Sebastian checked in on a 🎯 block — `kept`,
   written by recordCheckIn) and the planner's blocks (tended, rested,
   waiting). Plus a few plain observations, each with its reason.

   ★ A MIRROR, NOT A JUDGE — the track record's rule 5, held here too and
   tested in test/systems/schedule-mirror.mjs:
     · NO RATE, NO SCORE, NO PERCENTAGE. Answers are LISTS OF NAMES with
       their days. "Kept: Writing (Mon), Stand-up (Tue)" is a fact; "67%
       kept" is a grade. Hours toward a subject are a fact about the
       calendar, never summed across subjects.
     · RESTED IS A CHOICE. A block you rested is never counted against you
       and never appears beside the ones you did not keep.
     · NO ANSWER IS NOT "NOT". A block nobody answered is "no answer yet",
       never folded into "not today".
     · EVERY OBSERVATION CARRIES ITS REASON, and none says what you should
       do. A judging word in any line fails npm test (JUDGING below).
     · SAYING "I DON'T KNOW" (rule 6): which time fed which subject is
       matched by the subject's own words in a block's title, and the word
       that matched is shown. With no course of your own, it says it cannot
       tell rather than guessing.

   THE NUMBERS ARE CONSTANTS, NOT SETTINGS, ON PURPOSE. The day is counted
   as 08:00–22:00, which is Today.freeSlots()'s default, and "late" is a
   start at or after 23:00. A settings key nobody can set from the screen is
   a field that rots; when there is a press to change them, they become one.

   Pure: reads the save, writes nothing, no DOM. DERIVED ON EVERY CALL AND
   NEVER STORED, like the track record it sits beside.
   ================================================================ */
import { KEPT_WORDS, canWatch, localDateKey } from './watch.js';
import { currentUser } from './note-versions.js';
import { isYourCourse } from './track-record.js';

export const MIRROR = Object.freeze({ dayFrom: '08:00', dayTo: '22:00', late: '23:00' });
export const LIST_CAP = 4;
const DEFAULT_LEN = 30;          // an entry with a start and no end counts as half an hour (Today's rule)

/* Words that judge. No line this module produces may contain one. */
export const JUDGING = ['should', 'well done', 'good job', 'behind', 'failed', 'failure', 'overdue',
  'slipped', 'have to give', 'lazy', 'score', 'per day', 'per week', 'rate', '%', 'only managed'];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const fromMin = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const keyDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

/** "Mon 21 Dec" */
export function dayLabel(k) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(k || '')) return '';
  const d = keyDate(k);
  return DAY_NAMES[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
}
/** The seven local date keys, Monday to Sunday, of the week holding `k`. */
export function weekOf(k) {
  const d = keyDate(k);
  const back = (d.getDay() + 6) % 7;            // Monday = 0
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - back);
  return Array.from({ length: 7 }, (_, i) => localDateKey(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)));
}
/** "3 h 30", "45 min", "2 h" */
export function hoursWords(min) {
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return m + ' min';
  return m ? h + ' h ' + String(m).padStart(2, '0') : h + ' h';
}
const lenOf = (e) => (e.end && TIME.test(e.end) ? Math.max(0, toMin(e.end) - toMin(e.start)) : DEFAULT_LEN);

/* Capped list with the remainder named (CLAUDE.md rule 4). */
function capped(list) {
  return { items: list.slice(0, LIST_CAP), more: Math.max(0, list.length - LIST_CAP) };
}

/* ---- which subject a block feeds --------------------------------------
   A subject is a course of YOURS (not the model's): its track, or its title
   when it has none — the track record's own rule. A block feeds it when the
   block's title holds the subject's whole name, or one of its words of five
   letters or more. The word that matched is returned so the screen can say
   why; a match nobody can see the reason for is a guess dressed as a fact. */
const STOP = new Set(['about', 'after', 'again', 'their', 'there', 'these', 'thing', 'things', 'which',
  'while', 'where', 'other', 'first', 'every', 'course', 'module', 'basics', 'introduction', 'intro',
  'slowly', 'writing', 'reading', 'study', 'practice', 'learning']);
function subjectsOf(data, user) {
  const out = new Map();
  for (const c of (Array.isArray(data.courses) ? data.courses : [])) {
    if (!c || c.archived || !isYourCourse(c, user)) continue;
    const label = str(c.track) || str(c.title);
    if (!label) continue;
    const words = label.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 5 && !STOP.has(w));
    if (!out.has(label.toLowerCase())) out.set(label.toLowerCase(), { label, words });
  }
  return [...out.values()];
}
function subjectOfTitle(title, subjects) {
  const t = ' ' + String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
  for (const s of subjects) {
    const whole = ' ' + s.label.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    if (whole.trim() && t.includes(whole)) return { subject: s.label, word: s.label };
  }
  for (const s of subjects) {
    const w = s.words.find(w => t.includes(' ' + w + ' '));
    if (w) return { subject: s.label, word: w };
  }
  return null;
}

/* ================================================================
   scheduleMirror(data, { now, week })
     now    a Date (the clock; tests pin it)
     week   any date key in the week to read; defaults to today's week
   ================================================================ */
export function scheduleMirror(data, opts) {
  const d = data && typeof data === 'object' ? data : {};
  const o = opts || {};
  const now = o.now instanceof Date ? o.now : new Date();
  const today = localDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const keys = weekOf(o.week && /^\d{4}-\d{2}-\d{2}$/.test(o.week) ? o.week : today);
  const inWeek = new Set(keys);
  const cal = (Array.isArray(d.calendar) ? d.calendar : [])
    .filter(e => e && inWeek.has(e.date) && str(e.title))
    .sort((a, b) => (a.date + (a.start || '99')).localeCompare(b.date + (b.start || '99')));
  const door = (e) => ({ fn: 'calSelectDay', arg: e.date });
  const ended = (e) => e.date < today || (e.date === today && toMin(e.end) <= nowMin);

  /* ---- kept, as you answered it ---- */
  const answers = { kept: [], partly: [], not: [], unanswered: [], ahead: [] };
  for (const e of cal) {
    if (!e.watch || !canWatch(e)) continue;
    const row = { id: e.id, title: e.title, date: e.date, day: dayLabel(e.date), start: e.start, end: e.end, link: door(e) };
    if (!ended(e)) answers.ahead.push(row);
    else if (KEPT_WORDS[e.kept]) answers[e.kept].push(row);
    else answers.unanswered.push(row);
  }

  /* ---- the planner: what you tended and rested, by name ---- */
  const days = keys.map(k => {
    const p = d.planner && d.planner[k];
    const blocks = p && Array.isArray(p.blocks) ? p.blocks : [];
    const named = (state) => blocks.filter(b => b && b.state === state).map(b => str(b.name)).filter(Boolean);
    return { date: k, day: dayLabel(k), isToday: k === today,
      intention: str(p && p.intention), tended: named('tended'), rested: named('rested'),
      entries: cal.filter(e => e.date === k).length };
  });

  /* ---- toward what: time per subject, never summed across them ---- */
  const subjects = subjectsOf(d, o.user || currentUser());
  const toward = new Map();
  let other = 0;
  const unknown = [];
  for (const e of cal) {
    if (!e.start || !TIME.test(e.start)) continue;
    const min = lenOf(e);
    const hit = subjects.length ? subjectOfTitle(e.title, subjects) : null;
    if (!hit) { other += min; continue; }
    if (!toward.has(hit.subject)) toward.set(hit.subject, { subject: hit.subject, minutes: 0, blocks: [] });
    const t = toward.get(hit.subject);
    t.minutes += min;
    t.blocks.push({ title: e.title, day: dayLabel(e.date), word: hit.word, link: door(e) });
  }
  if (!subjects.length) {
    unknown.push('Which time fed which subject: I don\'t know. That needs a course of your own on the Course Board, '
      + 'so a block called after its subject can be matched to it.');
  }

  /* ---- plain observations, each with its reason ---- */
  const observations = [];
  const todays = cal.filter(e => e.date === today);
  const timedToday = todays.filter(e => e.start && TIME.test(e.start));
  const lo = toMin(MIRROR.dayFrom), hi = toMin(MIRROR.dayTo);
  const keysOk = inWeek.has(today);
  if (keysOk) {
    const busy = timedToday.reduce((n, e) => {
      const s = Math.max(lo, toMin(e.start)), en = Math.min(hi, toMin(e.start) + lenOf(e));
      return n + Math.max(0, en - s);
    }, 0);
    /* ALL the timed minutes, and how many of them fall outside the counted
       day, said separately. Found by LOOKING (rule 2), 2026-12-21: two blocks
       at 00:00 summed to nothing inside 08:00–22:00 and the line read "none
       of them timed" about two timed entries. */
    const timedAll = timedToday.reduce((n, e) => n + lenOf(e), 0);
    const outside = timedAll - busy;
    if (todays.length) {
      observations.push({ kind: 'capacity', link: { fn: 'calSelectDay', arg: today },
        text: todays.length + (todays.length === 1 ? ' entry' : ' entries') + ' on the calendar today'
          + (timedAll ? ', ' + hoursWords(timedAll) + ' of it timed' + (outside ? ' (' + hoursWords(outside) + ' outside ' + MIRROR.dayFrom + '–' + MIRROR.dayTo + ')' : '')
                      : ', none of them timed') + '.',
        why: 'The day is counted as ' + MIRROR.dayFrom + '–' + MIRROR.dayTo + '; an entry with no end counts as half an hour.' });
    }
    /* the longest free stretch left today: the gaps between timed entries,
       from now (rounded up to five minutes) to the end of the counted day */
    const gaps = [];
    let cur = Math.max(lo, Math.ceil(nowMin / 5) * 5);
    const spans = timedToday.map(e => [toMin(e.start), toMin(e.start) + lenOf(e)]).sort((a, b) => a[0] - b[0]);
    for (const [s, en] of spans) {
      if (Math.min(s, hi) > cur) gaps.push([cur, Math.min(s, hi)]);
      cur = Math.max(cur, en);
    }
    if (hi > cur) gaps.push([cur, hi]);
    const best = gaps.reduce((b, g) => (!b || g[1] - g[0] > b[1] - b[0] ? g : b), null);
    if (best && best[1] - best[0] >= 15) {
      observations.push({ kind: 'free', link: { fn: 'calSelectDay', arg: today },
        text: 'The longest free stretch left today is ' + fromMin(best[0]) + '–' + fromMin(best[1])
          + ' (' + hoursWords(best[1] - best[0]) + ').',
        why: 'Counted from now to ' + MIRROR.dayTo + ', between your timed entries.' });
    } else if (nowMin < hi) {
      observations.push({ kind: 'free', link: { fn: 'calSelectDay', arg: today },
        text: 'No stretch of a quarter of an hour is free between now and ' + MIRROR.dayTo + ' today.',
        why: 'Counted between your timed entries.' });
    }
    /* today's task, and whether any time is set aside for it */
    const task = (Array.isArray(d.dailyTasks) ? d.dailyTasks : []).find(t => t && t.taken === today && !t.closed);
    if (task && !timedToday.length) {
      observations.push({ kind: 'task', link: { fn: 'openDailyTasks' },
        text: 'Today\'s task, “' + str(task.title) + '”, has no time on the calendar yet.',
        why: 'There is no timed entry on today\'s calendar.' });
    }
  }
  const late = cal.filter(e => e.start && TIME.test(e.start) && toMin(e.start) >= toMin(MIRROR.late));
  if (late.length) {
    observations.push({ kind: 'late', link: door(late[0]),
      text: late.length + (late.length === 1 ? ' entry starts' : ' entries start') + ' at or after ' + MIRROR.late
        + ' this week: ' + late.slice(0, LIST_CAP).map(e => e.title + ' (' + dayLabel(e.date) + ')').join(', ')
        + (late.length > LIST_CAP ? ', and ' + (late.length - LIST_CAP) + ' more' : '') + '.',
      why: 'A start at or after ' + MIRROR.late + ' is counted as late.' });
  }

  return {
    today, week: keys, from: dayLabel(keys[0]), to: dayLabel(keys[6]),
    answers: Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, capped(v)])),
    days,
    toward: [...toward.values()].sort((a, b) => a.subject.localeCompare(b.subject))
      .map(t => ({ ...t, hours: hoursWords(t.minutes), blocks: t.blocks.slice(0, LIST_CAP), more: Math.max(0, t.blocks.length - LIST_CAP) })),
    other: other ? hoursWords(other) : '',
    observations,
    unknown,
  };
}

/* ---- the one line ------------------------------------------------------
   What Sebastian says at the top of the calendar: the single most useful
   plain fact about today, from the mirror. Replaces butlerAdvisoryLine's
   graded sentences ("something may have to give", "well done"). Facts, an
   offer where there is one, and never a verdict. */
export function mirrorLine(data, opts) {
  const m = scheduleMirror(data, opts);
  const unansweredToday = m.answers.unanswered.items.filter(r => r.date === m.today);
  if (unansweredToday.length) {
    const r = unansweredToday[0];
    return { kind: 'answer', id: r.id, date: r.date, text: '“' + r.title + '” ended at ' + r.end + ' and has no answer yet. Kept it, partly, or not today?', link: r.link };
  }
  const by = (k) => m.observations.find(o => o.kind === k);
  if (by('task')) return by('task');
  const cap = by('capacity'), free = by('free');
  if (cap) return { kind: 'capacity', text: cap.text + (free ? ' ' + free.text : ''), link: cap.link };
  const t0 = keyDate(m.today);
  const tomorrow = localDateKey(new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + 1));
  const tomorrows = (Array.isArray((data || {}).calendar) ? data.calendar : []).filter(e => e && e.date === tomorrow).length;
  return { kind: 'empty', link: { fn: 'calSelectDay', arg: m.today },
    text: 'Nothing on the calendar today.' + (tomorrows ? ' Tomorrow has ' + tomorrows + (tomorrows === 1 ? ' entry.' : ' entries.') : ' Nothing tomorrow either.') };
}

/* Every sentence the mirror can produce, flattened — what the JUDGING guard
   reads, and what the bar and the room render. One list, so a new sentence
   cannot escape the guard. */
export function mirrorTexts(m) {
  const out = [];
  for (const o of m.observations) out.push(o.text, o.why);
  for (const u of m.unknown) out.push(u);
  return out;
}
