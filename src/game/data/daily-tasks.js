/* ================================================================
   [DAILY TASKS] — what you sat down to do TODAY, at a size you can
   actually finish.

   Named by the steward, 2026-08-08, and the word is the design:

     "we can call it daily tasks instead of missions, you cant do
      missions unless you graduate lol"

   A mission is something you earn. A task is what you do this
   afternoon. `mission` stays unclaimed in KINDS for the graduated
   thing, whenever that arrives.

   WHAT THIS IS FOR, and it is not a to-do list:

     "the expiry is for the user to see so he knows that this is for
      today, so make a plan for today and what you are able to digest
      today. this also lets people taclke bigger goals like learning
      eletroinics one step at a time rather than getting over welmed."

   So the day boundary is a FRAMING DEVICE, not a stick. There is no
   countdown here, nothing turns red, and the word "overdue" does not
   appear. The only thing the date does is make you scope the work to
   a real day — and let a big goal (learn electronics) be eaten one
   sitting at a time through `source`.

   ⚠ ONE EXCEPTION, AND IT IS DELIBERATE — THE STREAK (2026-08-09).
   The paragraph above is the design and it stays the design, but the
   UI shows `🔥 N in a row · best N`, and a running tally of consecutive
   days is a stick however gently it is drawn. A day you miss makes a
   number go down; nothing else in this file can do that.

   It was put to the steward as a thing to remove and the answer was to
   KEEP IT. So this is a stated exception rather than a contradiction —
   which matters, because a document asserting something the code does
   not do is this project's oldest and most expensive failure, and the
   pace audit that found this found ten other things by looking for
   exactly that shape.

   NO GUARD IS WRITTEN FOR IT. A rule with an exception the size of the
   rule is not a rule, and a test asserting "nothing here judges you,
   except this" would be theatre. What holds it is this paragraph and
   the argument in CLAUDE.md rule 9. If the streak ever grows teeth —
   a broken-streak notice, a red number, a nag — that is the line, and
   this note is where to come back to.

   THE PAVILION SUPPORTS A REAL STUDY SESSION; IT DOES NOT SIMULATE
   ONE. The steward again, and it is why `world` exists below:

     "the tesla chain is for the user to go and do not the ai ... to
      mantian privacy and to ground the user more in what he is doing"

   The AI does no legwork. You get the book, you read it, you wire the
   circuit. This file holds the plan and names the door.

   Pure: no DOM, no imports, no reaching for `data`. The caller owns
   the store and hands it in — so npm test can hold every rule above
   rather than trusting it, the same reason carrying.js and
   the-day.js are pure.
   ================================================================ */

/* WHERE A STEP IS DONE. One table drives everything — the carrying.js
   KINDS pattern, and for the same reason: a surface that keeps its own
   list of what it accepts drifts from the list of what exists.

   `door` is a window.* opener that MUST already exist. npm test checks
   every one of them against the export block, because a step pointing
   at a door nobody wired is the dead-drop this whole feature was born
   from — `mission` sat in KINDS.places for a day with no surface at
   all, and nothing noticed. */
export const STEP_WHERE = {
  library: { icon: '📚', label: 'get a text',    door: 'openRequests' },
  /* ★ BRINGING ONE IN, which is a different act from asking the Caravan for
     one and had no row here at all. `library` is the Request Board — "get a
     text", a thing you queue. This is the drag-and-drop table, and it is the
     very first thing a new visitor does (tutorial Stage 1, beat 1), so a first
     week that could not name it was pointing at the wrong door. */
  intake:  { icon: '📥', label: 'bring a book in', door: 'openBookIntake' },
  /* ★ THE BOARD ITSELF. `desk` opens the Learning Desk, which is where a
     module's practice is DONE — right when you already have a course, and a
     door onto an empty room when you do not. This is where you go to pick one
     or write one. */
  course:  { icon: '📋', label: 'on the board',  door: 'openCourses' },
  read:    { icon: '📖', label: 'read it here',    door: 'openReader',   needsRef: true },
  plan:    { icon: '🌱', label: 'draft a lesson', door: 'writeLessonOnThisBook', needsRef: true },
  learn:   { icon: '🎓', label: 'on the path',   door: 'openLearningTree' },
  /* The Study Table is a TOOL INSIDE the Writing Desk, not a room with its own
     opener — `openStudyTable` does not exist and the guard below caught the
     first draft naming it. The honest door is the desk it lives on.

     ⚠ It moved to the Learning Desk on 2026-08-15 and this row did NOT follow
     it, deliberately: `work` is the Writing Desk and always was. The Study
     Table's new home has its own row below. */
  work:    { icon: '🔨', label: 'at the desk',   door: 'openPlanner' },
  /* ★ THE LEARNING DESK. Added 2026-08-15 so a course's own homework can be
     taken into today's tasks — the steward: "I don't know really how to do
     daily missions and tasks like this that are integrated part of the
     course." This row is the join, and `taskFromChecklist()` below is what
     walks across it. */
  desk:    { icon: '🧠', label: 'work the module', door: 'openLearningDesk' },
  build:   { icon: '⚙', label: 'at the bench',  door: 'openLab' },
  ask:     { icon: '💬', label: 'ask someone',   door: 'talkTo',       needsRef: true },
  /* ⚠ THE VARIATION SELECTOR IS LOAD-BEARING — `🗒️` is U+1F5D2 + U+FE0F, and
     the second character is not decoration.

     Seen in a screenshot 2026-09-04: beside "leave one note" this rendered as
     an empty outlined rectangle, reading as a broken checkbox next to the
     colour emoji around it. THE FIRST DIAGNOSIS WAS WRONG — it was called a
     missing glyph and "fixed" by swapping in 📝 on this one row, which left
     ~20 other sites on the old character and gave one concept two icons.

     Rendering the candidates settled it: U+1F5D2 is NOT missing. It defaults
     to TEXT presentation on Windows, so it draws as a monochrome outline while
     everything around it is colour. U+FE0F asks for emoji presentation and it
     draws as a solid notepad. Same character, same meaning, one code point
     added — and macOS, which already defaults to colour here, is unaffected.

     So every 🗒️ in the Pavilion carries it. No guard pins the glyph, which
     means nothing would have caught a half-finished sweep either. */
  note:    { icon: '🗒️', label: 'write a note',  door: 'openNotesLog' },
  /* OUT THERE, AND IT HAS NO DOOR ON PURPOSE. "Go to the town
     library." "Wire the 555 timer." "Read pages 40-60 on paper."
     This is the step that makes the Pavilion a support for real study
     rather than a replacement for it, and giving it a button would be
     pretending the app can do it for you. */
  world:   { icon: '🌍', label: 'out there',     door: null },
};
export const WHERE_KEYS = Object.keys(STEP_WHERE);

/* Every door a step can name, derived rather than listed — so npm test
   can hold them against the window exports without a second list. */
export const STEP_DOORS = [...new Set(
  WHERE_KEYS.map(k => STEP_WHERE[k].door).filter(Boolean))].sort();

export function stepDoor(where) {
  const w = STEP_WHERE[where];
  return w ? w.door : null;
}

/* ---- ★ A MODULE, AS TODAY'S TASKS -------------------------------------

   The steward, 2026-08-15:

     "I don't know really how to do daily missions and tasks like this that
      are integrated part of the course."

   Neither did the Pavilion: a course and the day were the two things that
   never touched, written down as gap 2 in MAINTAINING.md since the desk was
   built. This is the bridge, and it is a CONVERSION rather than a system —
   the checklist already knows what is left, and today's tasks already know
   how to hold a short list of things with doors on them. Nothing new is
   invented; one shape is written as the other.

   THREE RULES, and each one is a way this could have gone wrong:

     · ONLY WHAT IS NOT DONE. Taking a finished module to today's tasks would
       hand you a day of boxes already ticked, which is a machine
       congratulating you for yesterday.
     · ONLY WHAT CAN BE COUNTED. The `counted:false` rows — can you rebuild
       the theory, are you at the level — are not tasks. They are the honor
       system, they belong to the module, and a day that says "tick when you
       can rebuild the theory" turns a question you answer honestly into a box
       you clear. They stay behind on purpose.
     · IT RETURNS THE TASK; IT DOES NOT TAKE IT. `canTake()` above still
       decides whether today already has one, and the caller still needs a
       press. Pure, and it writes nothing.

   Returns null when there is nothing left to do — the caller says so plainly
   rather than taking up an empty day (rule 5).                            */
export function taskFromChecklist(course, index, list, today) {
  const c = course || {};
  const step = (c.steps || [])[index];
  if (!step || !list || !list.rows) return null;
  const steps = list.rows
    .filter(r => r.counted && !r.done)
    .map(r => ({
      /* ⚠ `text`, NOT `title`. It was `title` for a day, and every step taken
         from a course rendered as a bare ○ with no words: the board draws
         `esc(s.text)` (ui/daily-tasks.js) and todaysTaskLine() reads
         `next.text`, so Sebastian's day-read said "Next: undefined".

         The live suite passed the whole time because it asserted on
         `s.title` — THE FIELD THIS FUNCTION WROTE, not the field the board
         reads. A test that agrees with the writer instead of the reader
         proves the two halves are consistent with the test, and nothing about
         whether they are consistent with each other. The guard now renders
         the board and looks for the words. */
      text: r.text,
      where: WHERE_KEYS.includes(r.door) ? r.door : 'desk',
      /* The reference a door needs to open the RIGHT thing — the book's slug
         for `read`, the course for the desk. A door with no ref opens the
         room and leaves you to find the thing again, which is the dead-drop
         this table's own header warns about. */
      ref: r.door === 'read' ? (step.bookSlug || '') : String(c.id),
      done: false,
    }));
  if (!steps.length) return null;
  return {
    id: Date.now(),
    title: step.title || (c.title || 'A module'),
    /* Where this came from, in the SHAPE THE FIELD ALREADY HAS — `{kind, ref,
       label}`, the same one the board's own "part of X — one sitting at a
       time" line reads and the same one gatherRecords() reads. A second
       parallel `courseId` field beside it would be two answers to one
       question, and the board would go on rendering the one it already knew
       about. The ref carries the module too, because a course is not a place
       to come back to — a module is. */
    source: { kind: 'course', ref: String(c.id) + ':' + index, label: c.title || '' },
    tag: 'learning',
    taken: today, closed: false, steps,
  };
}

/* ---- ★ THE FIRST WEEK, OFFERED AND NEVER SET -------------------------

   Steward direction, 2026-09-04: if Today is empty on a new save, offer a few
   optional first-week habits — bring a book, leave a note, take one course
   step — plus one personal thing the person writes themselves.

   THIS FUNCTION DECIDES WHAT TO OFFER. It does not offer it, does not write
   it, and cannot: it is pure, it returns a shape, and the caller PREFILLS THE
   FORM with it. The visitor still presses "Set it for today", which is the
   same single press that has always created a day's work. Rule 9 question 1 —
   this writes into the visitor's record, so it needs a press, and the press it
   needs is the one that already existed.

   FOUR THINGS THAT MAKE IT AN OFFER RATHER THAN A PROGRAMME:

   · IT IS DERIVED FROM WHAT IS ACTUALLY MISSING, never a fixed list. A visitor
     who already has books and notes is not told to go and get a book; the
     Pavilion can see that they did.
   · IT STOPS FOREVER after the first task. `tasksEver` is the whole condition —
     this is a first week, not a recurring suggestion, and a hint that keeps
     coming back after you have declined it is a nag with a nicer word.
   · AT MOST TWO. The form has three slots, deliberately ("a form with ten rows
     invites ten rows"), and the third is left EMPTY on purpose — the personal
     habit is the blank one, because the steward's own instruction was that it
     be written by the person and not prescribed. An offer that fills every
     slot is a plan somebody else made.
   · IT NEVER OFFERS A DOOR ONTO NOTHING. The course step points at the
     Learning Desk only when there is a course with work left in it; otherwise
     it points at the Board, where you pick one.

   `store` is handed in, like everything else in this file:
     { catalogueCount, noteCount, tasksEver, courses }                      */
export function firstWeekOffer(store) {
  const s = store || {};
  /* Ever, not today. `beforeToday` would make this reappear on day three for
     somebody who simply had not opened the app in a while. */
  if ((s.tasksEver || 0) > 0) return null;
  const steps = [];
  if (!(s.catalogueCount || 0)) {
    steps.push({ text: 'Bring one book into the Library', where: 'intake', ref: '' });
  }
  if (steps.length < 2 && !(s.noteCount || 0)) {
    steps.push({ text: 'Open it, and leave one note beside it', where: 'note', ref: '' });
  }
  if (steps.length < 2) {
    const live = (s.courses || []).filter(c => c && !c.archived
      && (c.steps || []).length && (c.steps || []).some(x => x && !x.done));
    steps.push(live.length
      ? { text: 'Take one step of "' + (live[0].title || 'your course') + '"',
          where: 'desk', ref: String(live[0].id) }
      : { text: 'Pick one course, or write one of your own', where: 'course', ref: '' });
  }
  if (!steps.length) return null;
  return { title: 'A first week here', steps };
}

/* ---- ★ LEARNING, OR THE REST OF YOUR LIFE ----------------------------

   The steward, 2026-08-16: "this daily task can have a learning tag and the
   other daily task can have a personal tag."

   ONE FIELD, and DERIVED where it can be. A task built from a course module
   is obviously learning — nobody should have to say so — and a hand-written
   one asks, because only the person knows whether "ring the dentist" is
   study. Stored rather than recomputed on read for exactly that reason: the
   hand-written answer is information no rule can rederive.

   ⚠ THE TAG DOES NOT MAKE ANYTHING RECUR, and that is the line this feature
   was nearly built on the wrong side of. The notice at the bottom of this
   file says "Tomorrow starts empty, on purpose: this is a plan for one day,
   not a list that follows you around." A daily check-in from a resident
   sounds like a recurring task and must not be one — `retakeDailyTask()`
   already exists, and taking yesterday's work up again is one press. The
   continuity lives in YOUR hand, once a day, exactly as it did before. */
export const TASK_TAGS = {
  learning: { icon: '🎓', label: 'learning' },
  personal: { icon: '🌿', label: 'personal' },
};
export const TAG_KEYS = Object.keys(TASK_TAGS);

/* What a task is, when nobody said. A course is study; everything else is a
   life. Never guesses past that — an unknown source is `personal`, which is
   the answer that assumes least about somebody. */
export function tagOf(task) {
  const t = task || {};
  if (TASK_TAGS[t.tag]) return t.tag;
  if (t.source && t.source.kind === 'course') return 'learning';
  return 'personal';
}

/* ---- IS THIS TODAY'S? --------------------------------------------------

   COMPUTED ON READ, NEVER A TIMER. No background polling, nothing moves
   by itself — the same way due dates have always worked here. A task
   does not "expire" at midnight by any mechanism; it simply stops being
   today's the moment today is a different string.                        */
export function isToday(task, today) {
  return !!task && !task.closed && task.taken === today;
}
export function activeTask(tasks, today) {
  return (tasks || []).find(t => isToday(t, today)) || null;
}
/* THE TWO LOWER HALVES, AND THEY ARE NOT THE SAME THING.

   Found by reading the screenshot, 2026-08-08: work FINISHED TODAY was
   appearing under a heading that said "Before today", because a closed task is
   not `isToday` (isToday requires !closed) and everything not-today fell into
   one bucket. The date was right there on the card, contradicting the heading
   above it. Small, and exactly the kind of quiet lie this project keeps
   finding by looking rather than by asserting.

   So: what you already did today, and what you did before today. */
export function earlierToday(tasks, today) {
  return (tasks || []).filter(t => t && t.closed && t.taken === today);
}
export function beforeToday(tasks, today) {
  return (tasks || []).filter(t => t && t.taken && t.taken < today)
    .slice().sort((a, b) => String(b.taken || '').localeCompare(String(a.taken || '')));
}

export function stepsDone(task) {
  return ((task && task.steps) || []).filter(s => s && s.done).length;
}
export function allDone(task) {
  const steps = (task && task.steps) || [];
  return steps.length > 0 && steps.every(s => s && s.done);
}

/* ---- ONE AT A TIME ----------------------------------------------------

   data.study settled this already and wrote down the reason: "a list of
   active lessons is a second to-do list", and the-day.js is blunter — "a
   list of everything outstanding is a guilt inventory".

   Refused with a SENTENCE, never a silent no-op, because a button that
   does nothing is the house failure mode.                               */
export function canTake(tasks, today) {
  const live = activeTask(tasks, today);
  if (live) {
    return { ok: false,
      reason: 'You already have today\'s tasks — "' + (live.title || 'untitled')
            + '". Finish it, set it down, or take it up again tomorrow.' };
  }
  return { ok: true };
}

/* ---- CLOSING OUT A DAY THAT HAS PASSED --------------------------------

   Returns the log entries to write, and the tasks with `closed` set. PURE:
   the caller writes them, so this can be tested without a save.

   IDEMPOTENT, and that is the first thing to break on purpose. Opening
   the app twice on Tuesday must not write Monday's record twice — the
   guard is `closed`, set in the same pass that produces the entry.

   BOTH HALVES ARE RECORDED. What you did AND what you did not, because a
   record that only lists failures is the guilt inventory again, and one
   that only lists wins is a lie. A day where you did two of four things
   is a day you did two things.                                          */
export function closeOut(tasks, today) {
  const list = Array.isArray(tasks) ? tasks : [];
  const entries = [], next = [];
  let changed = false;
  for (const t of list) {
    if (!t || t.closed || !t.taken || t.taken >= today) { next.push(t); continue; }
    const steps = t.steps || [];
    const did = steps.filter(s => s && s.done).length;
    const left = steps.length - did;
    /* One line, in the bullet-journal shape the day's log already uses.
       `done` is true only when the whole thing was finished, so an
       unticked box in an old day is honest rather than accusing. */
    entries.push({
      dayKey: t.taken,
      entry: {
        text: '📋 ' + (t.title || 'Today\'s tasks') + ' — ' + did + ' of ' + steps.length + ' done'
            + (left ? ' (' + left + ' left)' : ''),
        kind: 'task',
        done: left === 0 && steps.length > 0,
      },
    });
    next.push({ ...t, closed: true });
    changed = true;
  }
  return { tasks: next, entries, changed };
}

/* ---- THE STREAK -------------------------------------------------------

   Days in a row with a task finished, from `lastDone` alone. No stored
   calendar: a list of dates is a thing that can disagree with itself, and
   this is one subtraction.

   FINISHING TWICE IN A DAY DOES NOT COUNT TWICE. That is the second
   sabotage case, and it is the difference between a streak and a score. */
export function streakAfter(stats, today) {
  const s = stats || {};
  const prev = s.lastDone || '';
  const done = (s.done || 0) + 1;
  if (prev === today) return { ...s, done: s.done || 0, sameDay: true };   // already counted
  const gap = prev ? daysApart(prev, today) : null;
  const streak = gap === 1 ? (s.streak || 0) + 1 : 1;
  return {
    done,
    streak,
    best: Math.max(s.best || 0, streak),
    lastDone: today,
  };
}
/* Whole days between two YYYY-MM-DD keys. the-day.js has daysBetween()
   for the same job; this file is pure and importless by design, and one
   subtraction is cheaper than a dependency that would make it otherwise. */
export function daysApart(a, b) {
  const pa = Date.parse(a + 'T00:00:00'), pb = Date.parse(b + 'T00:00:00');
  if (isNaN(pa) || isNaN(pb)) return null;
  return Math.round((pb - pa) / 86400000);
}

/* WHAT THE VISITOR IS TOLD, at the top of the board. The framing, in one
   sentence, because the date is the whole point and it is not a threat. */
/* The word "late" does not appear, and neither does "overdue" — not even to
   deny them. Denying a thing plants it, and the test below fails on either
   word precisely so a future edit cannot reintroduce the framing by being
   reassuring about it. */
export const TASKS_NOTICE =
  'Today\'s tasks — sized to what you can actually finish today. Tomorrow starts empty, '
  + 'on purpose: this is a plan for one day, not a list that follows you around.';
