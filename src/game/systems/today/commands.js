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
export function addEvent({ date, start = '', end = '', title, note = '', remind = false } = {}) {
  const { data } = need();
  title = String(title || '').trim();
  if (!title) return { ok: false, why: 'no-title' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return { ok: false, why: 'no-date' };
  if (start && !TIME.test(start)) return { ok: false, why: 'bad-time' };
  if (end && start && end < start) return { ok: false, why: 'end-before-start' };
  if (remind && !start) return { ok: false, why: 'reminder-needs-time' };
  if (!data.calendar) data.calendar = [];
  const entry = { id: nextId(), date, start: start || '', end: end || '', title, note: note || '', remind: !!remind };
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

/* ---- undo ------------------------------------------------------------------ */
export function revert(r, { force = false } = {}) {   // force: the person saw both versions and chose to remove it anyway
  const { data } = need();
  if (!r || r.system !== 'today') return { ok: false, why: 'not-today' };
  let list;
  if (r.field === 'calendar') list = data.calendar || [];
  else if (r.field === 'planner') list = (data.planner[r.date] && data.planner[r.date].sparks) || [];
  else return { ok: false, why: 'unknown-field' };
  const i = list.findIndex(x => x && x.id === r.id);
  if (i < 0) return { ok: true, already: true };            // already gone: nothing to undo
  const now = snap(list[i]);
  if (now !== r.after && !force) return { ok: false, conflict: true, now: list[i], then: JSON.parse(r.after) };
  list.splice(i, 1);
  save();
  return { ok: true };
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
    ...events.map(e => ({ kind: 'event', text: (e.start ? e.start + ' ' : '') + e.title + (e.remind ? ' 🔔' : '') })),
    ...todos.map(s => ({ kind: 'todo', text: s.text })),
  ];
  const shown = lines.slice(0, cap);
  return { date: k, lines: shown, more: lines.length - shown.length,
    events: events.length, todos: todos.length, intention: (day && day.intention) || '' };
}
