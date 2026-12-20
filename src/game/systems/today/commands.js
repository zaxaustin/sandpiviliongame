/* ================================================================
   SYSTEMS / TODAY / commands — the first commands of the first system
   (ROADMAP step 3a, 2026-12-19).

   Every write to the day that Sebastian makes goes through here, and so do
   the form handlers that used to write the save themselves. One path in,
   not two (rule 4).

   EACH COMMAND RETURNS ITS OWN UNDO. A write returns
     { ok:true, id, revert:{ system:'today', op, field, id, date?, after } }
   where `after` is the entry exactly as written. revert(r) removes exactly
   that entry — and if the entry has been changed since (you ticked it,
   renamed it, moved it), it changes nothing and returns
     { ok:false, conflict:true, now, then }
   so the person decides. "A conflict is said, never guessed."
   (plans/SEBASTIAN-AT-A-WORD.md §0½.1: the undo must be real.)

   The store is INJECTED through initTodayCommands(deps), the same seam as
   ui/daily-tasks.js, so this file loads in plain node and is tested with a
   fake store (test/systems/today-commands.mjs). It never touches the DOM.

   Writes, persists. It does NOT log activity, chime or render: those are
   the caller's, so a form keeps its exact words and Sebastian keeps his.
   ================================================================ */

import { canWatch, CHECKIN_ANSWERS } from '../../data/watch.js';

let deps = null;
/** deps: { getData, persist, todayKey, defaultBlocks }  (getData and defaultBlocks are functions)
    getData is a FUNCTION, read at call time. overlays.js wires this while
    entities.js is still mid-load (the two import each other), so a plain
    `data` handed over then is undefined in the bundle. Found by
    test/live/today-commands.mjs on its first run; the fake store could not. */
export function initTodayCommands(d) { deps = d; }
const need = () => {
  if (!deps) throw new Error('Today commands used before initTodayCommands()');
  const data = deps.getData();
  if (!data) throw new Error('Today commands: getData() returned nothing; the save is not loaded');
  return { ...deps, data };
};

/* Several writes, one save. sendSebastianPlanToToday adds a whole plan at
   once, and persist() writes the entire save synchronously. */
let batching = 0, dirty = false;
function save() { if (batching) dirty = true; else need().persist(); }
export function batch(fn) {
  batching++;
  try { return fn(); }
  finally { if (--batching === 0 && dirty) { dirty = false; need().persist(); } }
}

/* Ids for calendar entries are numbers (Date.now(), as they always were);
   two in the same millisecond must not collide, since revert finds by id. */
let lastId = 0;
function nextId() { lastId = Math.max(Date.now(), lastId + 1); return lastId; }
const snap = (x) => JSON.stringify(x);
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/* ---- the day itself ----------------------------------------------------- */
export function ensureDay(date) {
  const { data, defaultBlocks } = need();   // defaultBlocks: a function too, same reason as getData
  const k = date || need().todayKey();
  const day = data.planner[k] || (data.planner[k] =
    { intention: '', ember: '', blocks: defaultBlocks().map(n => ({ name: n, state: 'waiting' })), sparks: [] });
  if (!day.sparks) day.sparks = [];
  return day;
}

/* ---- calendar ------------------------------------------------------------ */
/** An entry on a day. A reminder (remind:true) needs a start time to fire at. */
export function addEvent({ date, start = '', end = '', title, note = '', remind = false, watch = false } = {}) {
  const { data } = need();
  title = String(title || '').trim();
  if (!title) return { ok: false, why: 'no-title' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return { ok: false, why: 'no-date' };
  if (start && !TIME.test(start)) return { ok: false, why: 'bad-time' };
  if (end && start && end < start) return { ok: false, why: 'end-before-start' };
  if (remind && !start) return { ok: false, why: 'reminder-needs-time' };
  /* 🎯 said with the entry ("block 9-11 for writing and keep me on it"): one
     write, so one Undo takes the whole thing back. */
  if (watch && !canWatch({ date, start, end })) return { ok: false, why: 'watch-needs-start-and-end' };
  if (!data.calendar) data.calendar = [];
  const entry = { id: nextId(), date, start: start || '', end: end || '', title, note: note || '', remind: !!remind };
  if (watch) entry.watch = true;
  data.calendar.push(entry);
  save();
  return { ok: true, id: entry.id, entry,
    revert: { system: 'today', op: 'addEvent', field: 'calendar', id: entry.id, after: snap(entry) } };
}
export function addReminder(opts = {}) { return addEvent({ ...opts, remind: true }); }

/* ---- to-dos: a spark on a day's planner -----------------------------------
   "Add a task" means THIS list: the one Still Open carries forward and
   Sebastian's "send to today" has always filled. Today's Tasks (one
   structured plan per day, data.dailyTasks) is a different thing, left alone. */
export function addTask(text, { source = 'You', date } = {}) {
  text = String(text || '').trim();
  if (!text) return { ok: false, why: 'no-text' };
  const k = date || need().todayKey();
  const day = ensureDay(k);
  const spark = { id: 't' + nextId(), ts: k, text, source, done: false };
  day.sparks.unshift(spark);
  save();
  return { ok: true, id: spark.id, entry: spark,
    revert: { system: 'today', op: 'addTask', field: 'planner', date: k, id: spark.id, after: snap(spark) } };
}

/* ---- the bell has rung ------------------------------------------------------
   Bookkeeping, not your record: it stops a reminder ringing twice. Called when
   the in-app sweep rings it, when it is let pass because it is stale, and when
   the desktop clock reports it rang outside the window. Like every write it
   returns its undo, and undo puts the entry back as it was. */
export function markReminded(id, at = Date.now()) {
  const { data } = need();
  const e = (data.calendar || []).find(x => x && x.id === id);
  if (!e) return { ok: false, why: 'no-such-entry' };
  if (e.reminded) return { ok: true, id, already: true, entry: e };
  const before = snap(e);
  e.reminded = at;
  save();
  return { ok: true, id, entry: e,
    revert: { system: 'today', op: 'markReminded', field: 'calendar', id, before, after: snap(e) } };
}

/* ---- taking an entry off the calendar (P1, 2026-12-21) -----------------------
   The day view's Remove used to filter the save itself, with no way back: one
   slip of the mouse and the dentist was gone. Now its undo puts the entry back
   exactly as it was AND WHERE IT WAS in the list (`index`), so nothing that
   reads the calendar in its stored order sees a difference after the undo. */
export function removeEvent(id) {
  const { data } = need();
  const list = data.calendar || [];
  const i = list.findIndex(x => x && x.id === id);
  if (i < 0) return { ok: false, why: 'no-such-entry' };
  const [e] = list.splice(i, 1);
  save();
  return { ok: true, id, entry: e,
    revert: { system: 'today', op: 'removeEvent', field: 'calendar', id, index: i, before: snap(e) } };
}

/* 🔔 the bell on a timed entry, from the day view's switch. Turning it OFF
   forgets that it rang (`reminded`), so belling it again later can ring. */
export function setRemind(id, on) {
  const { data } = need();
  const e = (data.calendar || []).find(x => x && x.id === id);
  if (!e) return { ok: false, why: 'no-such-entry' };
  if (on && !e.start) return { ok: false, why: 'reminder-needs-time' };
  if (!!e.remind === !!on) return { ok: true, id, already: true, entry: e };
  const before = snap(e);
  e.remind = !!on;
  if (!on) delete e.reminded;
  save();
  return { ok: true, id, entry: e,
    revert: { system: 'today', op: 'setRemind', field: 'calendar', id, before, after: snap(e) } };
}

/* ---- 🎯 keep me on it (slice C2) --------------------------------------------
   THE AGREEMENT is a mark on a block you made: `watch:true`. Only a block with
   a start and an end can carry it (data/watch.js canWatch): being kept on
   something needs to know when it ends. Turning it off deletes the field, so
   an entry you never marked looks exactly as it always did. */
export function setWatch(id, on) {
  const { data } = need();
  const e = (data.calendar || []).find(x => x && x.id === id);
  if (!e) return { ok: false, why: 'no-such-entry' };
  if (on && !canWatch(e)) return { ok: false, why: 'watch-needs-start-and-end' };
  if (!!e.watch === !!on) return { ok: true, id, already: true, entry: e };
  const before = snap(e);
  if (on) e.watch = true; else delete e.watch;
  save();
  return { ok: true, id, entry: e,
    revert: { system: 'today', op: 'setWatch', field: 'calendar', id, before, after: snap(e) } };
}

/* 📍 WHERE its work happens (slice C2b): a place key you chose, '' for
   "anywhere, do not mention where I am", or null to go back to the guess
   from the title (data/watch.js whereOf). A press in the day view. */
export function setWhere(id, where) {
  const { data } = need();
  const e = (data.calendar || []).find(x => x && x.id === id);
  if (!e) return { ok: false, why: 'no-such-entry' };
  if (where !== null && where !== '' && !/^[a-z]+$/.test(String(where))) return { ok: false, why: 'no-such-place' };
  if ((where === null && !('where' in e)) || (where !== null && e.where === where)) return { ok: true, id, already: true, entry: e };
  const before = snap(e);
  if (where === null) delete e.where; else e.where = where;
  save();
  return { ok: true, id, entry: e,
    revert: { system: 'today', op: 'setWhere', field: 'calendar', id, before, after: snap(e) } };
}

/* A check-in point has been ASKED (or let go): bookkeeping, like `reminded`,
   so nothing asks twice. `rung` is { start?, mid?, end? } of times. */
export function markRung(id, points, at = Date.now()) {
  const { data } = need();
  const e = (data.calendar || []).find(x => x && x.id === id);
  if (!e) return { ok: false, why: 'no-such-entry' };
  const list = (Array.isArray(points) ? points : [points]).filter(p => p === 'start' || p === 'mid' || p === 'end');
  const fresh = list.filter(p => !(e.rung && e.rung[p]));
  if (!fresh.length) return { ok: true, id, already: true, entry: e };
  const before = snap(e);
  e.rung = { ...(e.rung || {}) };
  for (const p of fresh) e.rung[p] = at;
  save();
  return { ok: true, id, entry: e,
    revert: { system: 'today', op: 'markRung', field: 'calendar', id, before, after: snap(e) } };
}

/* YOUR ANSWER, kept as a fact about the day and never a grade.
   `checkins` is the plain history ({ point, answer, at }); `kept` is the end's
   answer, the one B3's "kept vs planned" reads. The answers each point may
   take are data/watch.js's CHECKIN_ANSWERS; anything else is refused with a
   reason rather than stored. Undo puts the entry back exactly as it was. */
export function recordCheckIn(id, { point, answer, at = Date.now() } = {}) {
  const { data } = need();
  const e = (data.calendar || []).find(x => x && x.id === id);
  if (!e) return { ok: false, why: 'no-such-entry' };
  if (!CHECKIN_ANSWERS[point]) return { ok: false, why: 'no-such-point' };
  if (!CHECKIN_ANSWERS[point].includes(answer)) return { ok: false, why: 'no-such-answer' };
  const before = snap(e);
  e.checkins = [...(Array.isArray(e.checkins) ? e.checkins : []), { point, answer, at }];
  if (point === 'end') e.kept = answer;
  save();
  return { ok: true, id, entry: e,
    revert: { system: 'today', op: 'recordCheckIn', field: 'calendar', id, before, after: snap(e) } };
}

/* ---- undo ------------------------------------------------------------------ */
/* The ops whose undo puts the entry BACK as it was (they changed one, not
   added one). One set, so a new command cannot be half-registered. */
const RESTORES = new Set(['moveEvent', 'markReminded', 'setWatch', 'markRung', 'recordCheckIn', 'setWhere', 'setRemind', 'editEvent']);
export function revert(r, { force = false } = {}) {   // force: the person saw both versions and chose to remove it anyway
  const { data } = need();
  if (!r || r.system !== 'today') return { ok: false, why: 'not-today' };
  /* a REMOVAL is undone by putting the entry back, at its old place. If an
     entry with that id is already there (undone twice), nothing changes. */
  if (r.op === 'removeEvent') {
    if (!data.calendar) data.calendar = [];
    if (data.calendar.some(x => x && x.id === r.id)) return { ok: true, already: true };
    data.calendar.splice(Math.min(Number.isInteger(r.index) ? r.index : data.calendar.length, data.calendar.length), 0, JSON.parse(r.before));
    save();
    return { ok: true };
  }
  let list;
  if (r.field === 'calendar') list = data.calendar || [];
  else if (r.field === 'planner') list = (data.planner[r.date] && data.planner[r.date].sparks) || [];
  else return { ok: false, why: 'unknown-field' };
  const i = list.findIndex(x => x && x.id === r.id);
  if (i < 0) return { ok: true, already: true };            // already gone: nothing to undo
  const now = snap(list[i]);
  if (now !== r.after && !force) return { ok: false, conflict: true, now: list[i], then: JSON.parse(r.after) };
  /* a MOVE is undone by putting the entry back exactly as it was; an ADD by
     taking it out */
  if (r.before !== undefined && RESTORES.has(r.op)) list[i] = JSON.parse(r.before);
  else list.splice(i, 1);
  save();
  return { ok: true };
}

/* ---- moving an entry ---------------------------------------------------------
   "move the dentist to 4pm", "push stand-up to tomorrow". Changing only the
   start keeps the length (a 14:00–15:00 moved to 16:00 becomes 16:00–17:00).
   A moved reminder may ring again: `reminded` is cleared. Undo puts the
   whole entry back as it was, or reports a conflict if it was edited since. */
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
const fromMin = (n) => { n = Math.max(0, Math.min(23 * 60 + 59, n)); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
export function moveEvent(id, { date, start, end } = {}) {
  const { data } = need();
  const e = (data.calendar || []).find(x => x && x.id === id);
  if (!e) return { ok: false, why: 'no-such-entry' };
  if (date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, why: 'no-date' };
  if (start && !TIME.test(start)) return { ok: false, why: 'bad-time' };
  if (end && !TIME.test(end)) return { ok: false, why: 'bad-time' };
  const before = snap(e);
  let newEnd = end;
  if (start && end === undefined && e.start && e.end) newEnd = fromMin(toMin(start) + (toMin(e.end) - toMin(e.start)));
  const nextStart = start || e.start;
  if (newEnd && nextStart && newEnd < nextStart) return { ok: false, why: 'end-before-start' };
  if (date) e.date = date;
  if (start) e.start = start;
  if (newEnd !== undefined) e.end = newEnd || '';
  delete e.reminded;
  /* A moved 🎯 block is a new agreement about time: its check-ins are asked
     afresh. What you ANSWERED (checkins, kept) stays: it happened. */
  delete e.rung;
  save();
  return { ok: true, id, entry: e,
    revert: { system: 'today', op: 'moveEvent', field: 'calendar', id, before, after: snap(e) } };
}

/* ---- ✎ editing an entry by hand (2026-12-21, STREAMLINE-FINDINGS) -------------
   The day view had Remove and no Edit: a typo in a title, or a block that
   should have been 2–4 and not 2–3, meant remove-and-retype. Every field you
   pass is replaced ('' clears a time or the note); fields you leave out stay.
   A changed day or time is a new agreement about time, as with moveEvent:
   `reminded` and `rung` are cleared, what you ANSWERED stays.

   NOTHING IS DROPPED SILENTLY. Clearing the start takes the 🔔 off (a bell
   needs a time) and a block that no longer has a start and an end cannot
   carry 🎯; both come back in `dropped` so the panel can say so, and Undo
   puts everything back. */
export function editEvent(id, { title, note, date, start, end } = {}) {
  const { data } = need();
  const e = (data.calendar || []).find(x => x && x.id === id);
  if (!e) return { ok: false, why: 'no-such-entry' };
  const next = { ...e };
  if (title !== undefined) { next.title = String(title).trim(); if (!next.title) return { ok: false, why: 'no-title' }; }
  if (note !== undefined) next.note = String(note || '').trim();
  if (date !== undefined) { if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, why: 'no-date' }; next.date = date; }
  if (start !== undefined) { if (start && !TIME.test(start)) return { ok: false, why: 'bad-time' }; next.start = start || ''; }
  if (end !== undefined) { if (end && !TIME.test(end)) return { ok: false, why: 'bad-time' }; next.end = end || ''; }
  if (next.end && next.start && next.end < next.start) return { ok: false, why: 'end-before-start' };
  if (['title', 'note', 'date', 'start', 'end'].every(k => (next[k] || '') === (e[k] || ''))) return { ok: true, id, already: true, entry: e, dropped: [] };
  const before = snap(e);
  const dropped = [];
  const timeMoved = next.date !== e.date || (next.start || '') !== (e.start || '') || (next.end || '') !== (e.end || '');
  Object.assign(e, { title: next.title, note: next.note || '', date: next.date, start: next.start || '', end: next.end || '' });
  if (timeMoved) { delete e.reminded; delete e.rung; }
  if (e.remind && !e.start) { e.remind = false; dropped.push('bell'); }
  if (e.watch && !canWatch(e)) { delete e.watch; dropped.push('watch'); }
  save();
  return { ok: true, id, entry: e, dropped,
    revert: { system: 'today', op: 'editEvent', field: 'calendar', id, before, after: snap(e) } };
}

/* ---- queries for staying on topic (read-only, no model) ----------------------- */
const DEFAULT_LEN = 30;   // an entry with a start and no end counts as half an hour
const hmOf = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const clockNow = () => (need().now ? need().now() : new Date());

/** What is happening now, and what is next, today. */
export function now({ at } = {}) {
  const { data } = need();
  const d = at || clockNow();
  const k = need().todayKey(), hm = hmOf(d), m = toMin(hm);
  const timed = (data.calendar || []).filter(e => e.date === k && e.start).sort((a, b) => a.start.localeCompare(b.start));
  const endOf = (e) => e.end ? toMin(e.end) : toMin(e.start) + DEFAULT_LEN;
  const current = timed.filter(e => toMin(e.start) <= m && m < endOf(e)).pop() || null;
  const next = timed.find(e => toMin(e.start) > m) || null;
  return { at: hm, current, next,
    untilEnd: current ? endOf(current) - m : null,
    minutesToNext: next ? toMin(next.start) - m : null,
    endsAt: current ? (current.end || fromMin(endOf(current))) : null };
}

/** The open stretches of a day between timed entries. Today starts from now. */
export function freeSlots({ date, from = '08:00', to = '22:00', min = 15, at } = {}) {
  const { data } = need();
  const k = date || need().todayKey();
  let lo = toMin(from); const hi = toMin(to);
  if (k === need().todayKey()) { const n = toMin(hmOf(at || clockNow())); lo = Math.max(lo, Math.ceil(n / 5) * 5); }
  const busy = (data.calendar || []).filter(e => e.date === k && e.start)
    .map(e => [toMin(e.start), e.end ? toMin(e.end) : toMin(e.start) + DEFAULT_LEN]).sort((a, b) => a[0] - b[0]);
  const out = []; let cur = lo;
  for (const [s, e] of busy) {
    if (s - cur >= min) out.push({ start: fromMin(cur), end: fromMin(Math.min(s, hi)) });
    cur = Math.max(cur, e);
    if (cur >= hi) break;
  }
  if (hi - cur >= min) out.push({ start: fromMin(cur), end: fromMin(hi) });
  return out.filter(s => s.start < s.end);
}

/** The calendar from a day on: what a typed name is matched against
    (matching itself is data/intents.js matchEvents — one matcher). */
export function upcomingEvents({ from } = {}) {
  const { data } = need();
  const k = from || need().todayKey();
  return (data.calendar || []).filter(e => e && e.date >= k);
}

/* ---- the query: today's plan, capped -----------------------------------------
   What Sebastian reads you when you open his bar. Deterministic, no model.
   At most `cap` lines, and the remainder is NAMED, never dropped silently
   (rule 4: every list handed on is capped and says what it left out). */
export function plan({ date, cap = 4 } = {}) {
  const { data } = need();
  const k = date || need().todayKey();
  const events = (data.calendar || []).filter(e => e.date === k)
    .sort((a, b) => (a.start || '99').localeCompare(b.start || '99'));
  const day = data.planner[k];
  const todos = ((day && day.sparks) || []).filter(s => !s.done);
  const lines = [
    /* 🎯 where he checks in (its start IS the bell, so no 🔔 beside it: the
       calendar's day draws the same rule) */
    ...events.map(e => ({ kind: 'event', text: (e.start ? e.start + ' ' : '') + e.title + (e.watch && canWatch(e) ? ' 🎯' : e.remind ? ' 🔔' : '') })),
    ...todos.map(s => ({ kind: 'todo', text: s.text })),
  ];
  const shown = lines.slice(0, cap);
  return { date: k, lines: shown, more: lines.length - shown.length,
    events: events.length, todos: todos.length, intention: (day && day.intention) || '' };
}
