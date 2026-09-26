/* ================================================================
   [GROWTH] — what grew on your tree, and when.

   The steward, 2026-09-26:

     "My real problem is being able to retain people and also have a good
      workflow and a good momentum... that vibe of self-sustainability,
      being able to accumulate knowledge."

   Two surveys the same day agreed on why: the Pavilion is good at "what do
   I do today", and NOTHING SHOWS GROWTH AS GROWTH. The Records Hall is a
   flat list; the Greenhouse has promised "something that visibly grows over
   real calendar time" since July. This file is what the living tree
   (ui/tree-canvas.js) grows FROM.

   ★ DERIVED ON EVERY CALL AND NEVER STORED. A second copy of your history
   is a second truth waiting to disagree with the first (migration 003's
   sentence, and records.js's). So the backbone is gatherRecords() — the
   Pavilion's single walk of work done — and this adds only what that index
   deliberately leaves out because it would double-count THERE: notes you
   wrote, and the courses you are walking.

   THE RULES, each held by npm test:
     · UNDATED IS SKIPPED, never dated today — records.js's rule. A leaf in
       the wrong week is a lie the "new this week" glow would tell.
     · NOTHING IS SUBTRACTED FOR TIME AWAY. The tree holds what exists. A day
       you did not come is not a missing leaf; it is a day.
     · A MODEL'S WORDS ARE NOT YOUR GROWTH. isAiNote() is the one definition;
       a drafted lesson plan grows nothing until you have made it yours
       (CLAUDE.md rule 9, question 1: "never read back as the visitor's own").
     · NO TOTALS. Nothing here returns a number meant for a person. It is a
       picture of what you made, not a score of it.
     · EVERY ITEM IS PRESSABLE. Each carries the door back to what it is —
       "nothing may be a dead end" — as { fn, arg } pairs the UI escapes.

   The Pavilion's own milestones and packets you RECEIVED are not your
   growth, and are left out. The eight folds are left out on purpose too:
   the roots show no state (the fold rail's rule), so nothing may grow them.

   Pure: imports only other pure data modules.
   ================================================================ */
import { gatherRecords } from './records.js';
import { isAiNote } from './note-versions.js';

/* Growth with no branch of its own — a book read, a day worked, a note —
   gathers in the crown, over the top of the trunk. */
export const CROWN = 'crown';

/* What each thing grows as. Four words, and they are all the drawing knows. */
export const GROWTH_KINDS = {
  leaf:    'something you did — a book read, a note, a day worked, a module tried',
  blossom: 'a course you are walking',
  fruit:   'a course you walked all the way',
  gift:    'something you handed on to somebody else',
};

const DATE = /^\d{4}-\d{2}-\d{2}/;
function day(v){
  if(typeof v === 'number' && isFinite(v) && v > 0){
    const d = new Date(v); return isNaN(d) ? null : d.toISOString().slice(0, 10);
  }
  const m = typeof v === 'string' && v.match(DATE);
  return m ? m[0] : null;
}

/* The records index, turned into growth. `milestone` is the Pavilion's own
   history; `received` packets are other people's work. */
const FROM_RECORD = {
  reading:       r => ({ grows:'leaf', place:CROWN, doors:[{ fn:'openReader', arg:r.slug }] }),
  investigation: () => ({ grows:'leaf', place:CROWN, doors:[{ fn:'openLab' }] }),
  experiment:    () => ({ grows:'leaf', place:CROWN, doors:[{ fn:'openLab' }] }),
  build:         () => ({ grows:'leaf', place:CROWN, doors:[{ fn:'openLab' }] }),
  day:           () => ({ grows:'leaf', place:CROWN, doors:[{ fn:'openDailyTasks' }] }),
  work:          (r, o) => ({ grows:'leaf', place:o.branchOfCourseId(r.ref), doors:[{ fn:'openLearningDesk' }] }),
  packet:        r => (r.tags || []).includes('published')
                   ? { grows:'gift', place:CROWN, doors:[{ fn:'openCommonsTable' }] } : null,
};

/* ================================================================
   growthOf(data, opts)
     opts.courseBranch(course) -> a node id on the course tree. Passed in,
       because the fallback for a course pinned before `branch:` existed
       matches it against the STARTER shelf, and that shelf is loaded by
       Vite (import.meta.glob) — which a pure module cannot import.
     opts.bookTitle(slug) -> a title, as gatherRecords takes it.
   Returns [{ id, grows, when, place, title, doors }], newest first.
   ================================================================ */
export function growthOf(data, opts){
  if(!data || typeof data !== 'object') return [];
  const o = opts || {};
  const courseBranch = typeof o.courseBranch === 'function' ? o.courseBranch : (c => (c && c.branch) || 'own');
  const courses = Array.isArray(data.courses) ? data.courses : [];
  const byId = id => courses.find(c => String(c.id) === String(id)) || null;
  const branchOfCourseId = id => { const c = byId(id); return c ? courseBranch(c) : CROWN; };
  const out = [];

  for(const r of gatherRecords(data, o.bookTitle)){
    const f = FROM_RECORD[r.kind];
    const g = f && f(r, { branchOfCourseId });
    const when = day(r.happened);
    if(!g || !when) continue;
    out.push({ id:'r:' + r.source_key, grows:g.grows, when, place:g.place || CROWN,
               title:r.title, doors:g.doors });
  }

  /* Notes you wrote. `created` is when it grew. An untitled note with
     nothing in it is a page you opened, not something you made. */
  for(const n of (Array.isArray(data.notes) ? data.notes : [])){
    if(!n || isAiNote(n)) continue;
    const when = day(n.created);
    const body = String(n.body || n.text || '').trim();
    const title = String(n.title || '').trim();
    if(!when || (body.length < 20 && (!title || /^untitled/i.test(title)))) continue;
    out.push({ id:'n:' + n.id, grows:'leaf', when, place:CROWN, title:title || body.slice(0, 60),
               doors:[{ fn:'openNotesLog' }, { fn:'editNoteInLog', arg:String(n.id) }] });
  }

  /* The courses you are walking, and the ones you walked. Archived-and-
     unfinished is set down, not grown; archived-and-walked stays, because a
     finished course is exactly what a tree is for. */
  for(const c of courses){
    if(!c) continue;
    const steps = Array.isArray(c.steps) ? c.steps : [];
    const walked = steps.length > 0 && steps.every(s => s && s.done);
    if(c.archived && !walked) continue;
    const when = day(c.finished) || day(c.begun);
    if(!when) continue;
    out.push({ id:'c:' + c.id, grows: walked ? 'fruit' : 'blossom', when, place:courseBranch(c),
               title:c.title || 'A course', doors:[{ fn:'openCourse', arg:c.id }] });
  }

  const seen = new Set();
  return out.filter(g => !seen.has(g.id) && seen.add(g.id))
            .sort((a, b) => (a.when < b.when ? 1 : a.when > b.when ? -1 : 0));
}

/* ---- fresh growth, and coming back -----------------------------------

   Both are handed TODAY rather than reading a clock, so they are testable
   and never disagree with the day the rest of the Pavilion thinks it is. */
const toDays = k => { const d = day(k); return d ? Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5 : NaN; };

/* Grown in the last `days` days, today included. */
export function isFresh(g, today, days){
  const n = toDays(today) - toDays(g && g.when);
  return isFinite(n) && n >= 0 && n < (days || 7);
}

/* Were you away? Read from the newest activity, which every room already
   writes. Answers yes or no and nothing else: a Pavilion that tells you HOW
   LONG you were gone is keeping a tally of your absence. */
export const AWAY_AFTER_DAYS = 3;
export function cameBack(data, today){
  const last = ((data && data.activityLog) || []).map(a => day(a && a.ts)).filter(Boolean)
    .filter(d => d < String(today)).sort().pop();
  if(!last) return false;
  return toDays(today) - toDays(last) >= AWAY_AFTER_DAYS;
}
