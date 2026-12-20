/* ================================================================
   [GROWTH] YOUR TRACK RECORD — a mirror, not a judge.

   The steward, 2026-12-20:

     "a credibility system not only for other users but also a system for
      me personally … what kind of level of courses I should make, books I
      should read … not cutting corners but gaining knowledge slowly and
      steadily … This will only be truly successful when it happens with
      everybody."

   plans/CREDIT-AND-COMMONS-FRAMEWORK.md Part 2½ is the design; this is S2a,
   the derivation. It answers, per subject, from things already in the save:
   what you MADE, which books you UNDERSTOOD (and which you have only read),
   which modules you FINISHED by their evidence, the NEXT HONEST LEVEL, and
   what to READ next. Plus, across subjects: what the Bench CORRECTED, the
   MODEL'S WORK (shown as the model's), and what the record cannot see.

   ★ DERIVED ON EVERY CALL AND NEVER STORED. No data.trackRecord: a second
   copy of your history is a second truth waiting to disagree with the
   first (growth.js's rule, records.js's, migration 003's). npm test fails
   if freshData() ever grows one.

   THE FIVE CORNER-CUTTING RULES, each a check in test/systems/track-record.mjs
   that has been broken on purpose:
     1. READ IS NOT UNDERSTOOD. A book counts as understood only with a note
        in your own words written in it. Read and silent is "read".
     2. TICKED IS NOT FINISHED. A module is finished when its checklist's
        COUNTED rows are all met by evidence (moduleChecklist, fed by the one
        gatherer in data/module-evidence.js). A tick alone finishes nothing.
     3. THE MODEL'S WORDS ARE THE MODEL'S. isAiNote() is the one definition,
        for notes AND for courses (a course carries the same `by` shape).
        Shown under modelWork, never counted as yours.
     4. CORRECTIONS COUNT FOR YOU. A Bench step where you wrote the guess down
        first and reality disagreed is the highest line in the record.
     5. NO RATE, NO SPEED, NO SCORE. Nothing here is per day, per week, a
        percentage, a total across subjects, or a level for a PERSON. Courses
        have levels; people do not. A count of notes on ONE book, with the
        first and last date, is allowed — "14 notes over three weeks" is the
        slow, steady line the steward asked to see.

   AND THE TWO HOUSE RULES THE GROWTH TREE ALREADY KEEPS:
     · EVERY LINE IS A DOOR — { fn, arg } pairs naming window exports, which
       npm test derives and checks. A line you cannot click through is not
       shown (Part 2½: "every line links to its artifact").
     · CAPPED, AND THE REMAINDER NAMED (CLAUDE.md rule 4). Each list stops at
       CAP and `more` says how many it left out.

   SUBJECTS ARE NEVER MERGED (Part 2 rule 2: electronics and Pali never
   share a standing). A subject is a course's `track`; a course with no track
   stands on its own line under its own title rather than being guessed into
   somebody else's. A book belongs to the subject of the course that reads it,
   otherwise to the shelf YOU put it on. A Hall investigation belongs to its
   own Hall track. Two sources that happen to share a word are still two
   subjects, because `from` is part of the key.

   SAYING "I DON'T KNOW" (rule 6): `unknown` holds plain sentences for what
   the record cannot see — a module nothing can count, a course with no
   level, notes that name no book. A record that pretended to see them would
   be believed.

   Pure: imports only other pure data modules. Reads the save; writes nothing.
   ================================================================ */
import { isAiNote, versionsOf, currentUser } from './note-versions.js';
import { moduleChecklist } from './course-format.js';
import { moduleEvidence, yourBookNotes, modelBookNotes } from './module-evidence.js';
import { isFriction } from './friction.js';

/* How many lines each list shows before it names the rest. */
export const CAP = 6;

/* The Bench outcomes that mean the guess was wrong. The labels are the
   Bench's own (OUTCOMES in ui/overlays.js), repeated here as words because a
   pure module cannot import a UI table; test/systems/track-record.mjs reads
   that table and fails if a key here stops existing there. */
export const CORRECTING_OUTCOMES = {
  surprised: 'worked, but not how you expected',
  failed: 'did not work',
};

const DATE = /^\d{4}-\d{2}-\d{2}/;
function day(v) {
  if (typeof v === 'number' && isFinite(v) && v > 0) {
    const d = new Date(v); return isNaN(d) ? '' : d.toISOString().slice(0, 10);
  }
  const m = typeof v === 'string' && v.match(DATE);
  return m ? m[0] : '';
}
const str = v => (typeof v === 'string' ? v.trim() : '');
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));

/* A course level, read as a number only when it is one: 101, 201, "301".
   Anything else is a level the record does not understand, said so. */
export function levelOf(course) {
  const v = course && course.level;
  const n = typeof v === 'number' ? v : (typeof v === 'string' && /^\d{3}$/.test(v.trim()) ? +v.trim() : NaN);
  return Number.isInteger(n) && n >= 100 && n < 1000 ? n : null;
}
/* One level past: 101 → 201, 201 → 301, 150 → 201. */
export function levelAfter(n) { return (Math.floor(n / 100) + 1) * 100 + 1; }

/* Whose course is it? The Board's own rule (ui/course-board.js, `mine`):
   no `by` at all, or a `by` naming the person sitting here — and never one
   a model drafted. A course received from the commons, or shipped with the
   Pavilion, carries somebody else's name and is not yours to claim. */
export function isYourCourse(c, user) {
  if (!c) return false;
  if (isAiNote(c)) return false;
  return !c.by || (!!c.by.user && c.by.user === user);
}

/* The modules of a course: steps with a body. A bare checklist line is a to-do,
   not a module, and has no evidence to finish by. */
function modulesOf(c) {
  const steps = Array.isArray(c && c.steps) ? c.steps : [];
  return steps.map((s, i) => ({ s, i })).filter(m => m.s && m.s.body);
}

/* ================================================================
   courseEvidence(data, course, { haveBook })
   Each module, judged by its evidence and nothing else. Exported because the
   room (S2b) and Sebastian's "how's my week" (S2c) will ask the same thing,
   and a second loop over modules would be the drift module-evidence.js was
   written to end.
   ================================================================ */
export function courseEvidence(data, c, opts) {
  const haveBook = (opts && typeof opts.haveBook === 'function') ? opts.haveBook : () => false;
  const mods = modulesOf(c).map(({ s, i }) => {
    const slug = s.bookSlug || '';
    const ck = moduleChecklist(s, moduleEvidence(data, c, i, { haveBook: !!(slug && haveBook(slug)) }));
    return {
      i, title: str(s.title) || ('Module ' + (i + 1)),
      countable: ck.total > 0,
      finished: ck.total > 0 && ck.done === ck.total,
      ticked: !!s.done,
    };
  });
  const countable = mods.filter(m => m.countable);
  return {
    modules: mods,
    /* WALKED WITH ITS EVIDENCE: every module that can be counted is met, at
       least one could be, and the ones nothing can count carry your tick —
       because for those your word is the only evidence there is, and the
       record says so in `unknown` rather than hiding it. */
    walked: countable.length > 0 && mods.every(m => (m.countable ? m.finished : m.ticked)),
    uncounted: mods.filter(m => !m.countable).length,
  };
}

/* ================================================================
   trackRecord(data, opts)
     opts.books     [{ slug, title, tradition }] — what is on the shelf. The
                    Library's to say (Store.allDocs()), so it is handed in;
                    defaults to data.personalLibrary.
     opts.user      the person sitting here; defaults to currentUser().
   Returns { direction, subjects, corrected, elsewhere, modelWork, unknown, more }.
   ================================================================ */
export function trackRecord(data, opts) {
  const d = data && typeof data === 'object' ? data : {};
  const o = opts || {};
  const user = typeof o.user === 'string' && o.user ? o.user : currentUser();
  const shelf = (Array.isArray(o.books) ? o.books : (Array.isArray(d.personalLibrary) ? d.personalLibrary : []))
    .filter(b => b && b.slug);
  const bySlug = new Map(shelf.map(b => [b.slug, b]));
  const haveBook = slug => bySlug.has(slug);
  const titleOf = slug => str((bySlug.get(slug) || {}).title) || slug;
  const unknown = [];

  /* ---- subjects ---------------------------------------------------- */
  const subjects = new Map();
  const subject = (from, label) => {
    const clean = str(label) || 'Untitled';
    const key = from + ':' + clean.toLowerCase();
    if (!subjects.has(key)) {
      subjects.set(key, { key, label: clean, from,
        made: [], understood: [], read: [], finished: [], next: null, toRead: [] });
    }
    return subjects.get(key);
  };

  const courses = (Array.isArray(d.courses) ? d.courses : []).filter(Boolean);
  const modelWork = [];
  const bookSubject = new Map();          // slug → subject, first course that reads it wins
  const walkedById = new Map();
  const evById = new Map();

  for (const c of courses) {
    const ev = courseEvidence(d, c, { haveBook });
    walkedById.set(c.id, ev.walked);
    evById.set(c.id, ev);
    if (c.archived && !ev.walked) continue;           // set down is not grown (growth.js)
    const door = { fn: 'openCourse', arg: c.id };
    const title = str(c.title) || 'A course';
    if (isAiNote(c)) {
      modelWork.push({ what: '"' + title + '", a course drafted with ' + (str(c.by.model) || 'a model'), link: door });
      continue;
    }
    const sub = str(c.track) ? subject('course', c.track) : subject('course', title);
    if (isYourCourse(c, user)) {
      sub.made.push({ kind: (modulesOf(c).length ? 'course' : 'checklist'), title, link: door });
    }
    for (const m of ev.modules) if (m.finished) sub.finished.push({ course: title, module: m.title, link: door });
    if (ev.uncounted && (ev.walked || ev.modules.some(m => m.finished || m.ticked))) {
      unknown.push('"' + title + '": ' + plural(ev.uncounted, 'module asks', 'modules ask')
        + ' for nothing the Pavilion can count, so your own tick stands for '
        + (ev.uncounted === 1 ? 'it' : 'them') + '.');
    }
    for (const s of (Array.isArray(c.steps) ? c.steps : [])) {
      if (s && s.bookSlug && !bookSubject.has(s.bookSlug)) bookSubject.set(s.bookSlug, sub);
    }
  }

  /* NEXT HONEST LEVEL, and WHAT TO READ — course subjects only, because only a
     course says what comes next. */
  const bySubject = new Map();
  for (const c of courses) {
    if (!c || isAiNote(c)) continue;
    const sub = str(c.track) ? subject('course', c.track) : subject('course', str(c.title) || 'A course');
    if (!bySubject.has(sub)) bySubject.set(sub, []);
    bySubject.get(sub).push(c);
  }
  for (const [sub, list] of bySubject) {
    const walked = list.filter(c => walkedById.get(c.id) && levelOf(c) !== null)
      .sort((a, b) => levelOf(b) - levelOf(a));
    const walking = list.filter(c => !c.archived && !walkedById.get(c.id));
    if (walked.length) {
      const top = walked[0], lv = levelOf(top), nx = levelAfter(lv);
      sub.next = { level: nx, link: { fn: 'openCourses' },
        reason: 'You walked "' + (str(top.title) || 'A course') + '" (' + lv + ') with its evidence, so a '
          + nx + ' is the next honest step.' };
    } else if (walking.length) {
      const known = walking.filter(c => levelOf(c) !== null).sort((a, b) => levelOf(a) - levelOf(b));
      const c = known[0] || walking[0];
      const lv = levelOf(c);
      /* WHAT TODAY CAN TAKE (B4, 2026-12-21): the first module the evidence
         does not yet meet, so "the next honest step" is one press from being
         today's work. None when every module is met (then the step is the
         course's own end, and the door is enough). */
      const ev = evById.get(c.id);
      const open = ev && ev.modules.find(x => (x.countable ? !x.finished : !x.ticked));
      sub.next = { level: lv, link: { fn: 'openCourse', arg: c.id },
        /* `ref` is "<course id>:<module index>", the shape a daily task's
           source.ref already has. A STRING, not two numbers: rule 5 below
           refuses any bare number in the record, and that guard is not bent
           for an id. */
        take: open ? { ref: String(c.id) + ':' + open.i, title: open.title } : null,
        reason: lv !== null
          ? 'Walk "' + (str(c.title) || 'A course') + '" (' + lv + ') with its evidence first. The next level is suggested only past what you can show.'
          : '"' + (str(c.title) || 'A course') + '" names no level, so I don\'t know what comes after it. Walk it first.' };
    }
    /* What the courses you are walking ask you to read, and have not been read. */
    const seen = new Set();
    for (const c of walking) {
      for (const s of (Array.isArray(c.steps) ? c.steps : [])) {
        if (!s || !s.reading) continue;
        const want = String(s.reading).toLowerCase();
        if (seen.has(want)) continue;
        seen.add(want);
        const slug = s.bookSlug || '';
        if (!slug || !haveBook(slug)) {
          sub.toRead.push({ title: str(s.reading), state: 'unshelved', link: { fn: 'openCourse', arg: c.id } });
        } else if (!(d.read && d.read[slug]) && !((d.readingPos || {})[slug] > 0)) {
          sub.toRead.push({ title: titleOf(slug), state: 'unread', link: { fn: 'openReader', arg: slug } });
        }
        /* Read but silent is not "to read" — it is in `read`, once, below. */
      }
    }
  }

  /* ---- books: understood (a note of yours) vs read (silent) ----------- */
  const slugs = new Set([
    ...Object.keys(d.bookNotes || {}),
    ...Object.keys(d.read || {}).filter(k => d.read[k]),
    ...Object.keys(d.readingPos || {}).filter(k => d.readingPos[k] > 0),
  ]);
  let offShelf = 0, rewrote = false;
  for (const slug of [...slugs].sort()) {
    const mine = yourBookNotes(d, slug);
    const theirs = modelBookNotes(d, slug);
    if (!haveBook(slug)) { if (mine.length) offShelf++; continue; }
    const link = { fn: 'openReader', arg: slug };
    if (theirs.length) modelWork.push({ what: plural(theirs.length, 'note') + ' the model wrote in ' + titleOf(slug), link });
    const read = !!(d.read && d.read[slug]) || (d.readingPos || {})[slug] > 0;
    if (!mine.length && !read) continue;
    const sub = bookSubject.get(slug) || subject('shelf', str((bySlug.get(slug) || {}).tradition) || 'Personal');
    if (mine.length) {
      const dates = mine.map(n => day(n.ts)).filter(Boolean).sort();
      sub.understood.push({ book: slug, title: titleOf(slug), notes: mine.length,
        first: dates[0] || '', last: dates[dates.length - 1] || '', link });
      if (mine.some(n => versionsOf(n).length > 1)) rewrote = true;
    } else {
      sub.read.push({ book: slug, title: titleOf(slug), link });
    }
  }
  if (offShelf) {
    unknown.push(plural(offShelf, 'book') + ' you wrote notes in ' + (offShelf === 1 ? 'is' : 'are')
      + ' no longer on your shelf, so ' + (offShelf === 1 ? 'it is' : 'they are') + ' not listed here.');
  }

  /* ---- the Hall: investigations you opened, under their own track ------ */
  const hall = d.hall || {};
  for (const inv of (Array.isArray(hall.investigations) ? hall.investigations : [])) {
    if (!inv || !inv.mine || !str(inv.question)) continue;
    subject('hall', str(inv.track) || 'Modern science').made.push({
      kind: 'investigation', title: str(inv.question), link: { fn: 'openLab' } });
  }

  /* ---- corrections: the Bench, where the guess was written down first ---- */
  const corrected = [];
  for (const b of (Array.isArray(hall.builds) ? hall.builds : [])) {
    for (const e of (b && Array.isArray(b.entries) ? b.entries : [])) {
      if (!e || !e.closed || !CORRECTING_OUTCOMES[e.outcome] || !str(e.predicted)) continue;
      corrected.push({
        what: (str(b.name) || 'A build') + ': you predicted "' + str(e.predicted) + '", and it '
          + CORRECTING_OUTCOMES[e.outcome] + '.' + (str(e.next) ? ' Next: ' + str(e.next) : ''),
        when: day(e.closed), link: { fn: 'openLab' } });
    }
  }
  corrected.sort((a, b) => (a.when < b.when ? 1 : a.when > b.when ? -1 : 0));
  if (rewrote) {
    unknown.push('A note you rewrote is not counted as a correction: an edit cannot say whether it fixed a typo '
      + 'or changed your mind. Corrections here come from the Bench, where the guess is written down first.');
  }

  /* ---- made, and tied to no subject: builds, and your own notes ---------- */
  const elsewhere = [];
  for (const b of (Array.isArray(hall.builds) ? hall.builds : [])) {
    if (b && str(b.name)) elsewhere.push({ kind: 'build', title: str(b.name), link: { fn: 'openLab' } });
  }
  let ownLogNotes = 0;
  for (const n of (Array.isArray(d.notes) ? d.notes : [])) {
    if (!n) continue;
    /* A FRICTION NOTE IS THE PAVILION'S TO-DO, NOT YOUR WORK. "fix: I could
       not find the calendar" is feedback about the house; listing it as a thing
       you made was found by LOOKING at the morning walk's picture (rule 2). */
    if (isFriction(n)) continue;
    if (isAiNote(n)) {
      modelWork.push({ what: str(n.title) || 'A note the model drafted', link: { fn: 'editNoteInLog', arg: String(n.id) } });
      continue;
    }
    const body = String(n.body || n.text || '').trim(), title = str(n.title);
    if (body.length < 20 && (!title || /^untitled/i.test(title))) continue;   // a page opened, not a thing made
    ownLogNotes++;
    elsewhere.push({ kind: 'note', title: title || body.slice(0, 60), link: { fn: 'editNoteInLog', arg: String(n.id) } });
  }
  if (ownLogNotes) {
    unknown.push('Notes in your Notes log name no book, so they cannot show that you understood one. '
      + 'Notes you write inside a book can.');
  }

  /* ---- cap everything, and name the remainder ---------------------------- */
  const more = {};
  const cap = (list, name) => { if (list.length > CAP) { more[name] = list.length - CAP; return list.slice(0, CAP); } return list; };
  const LISTS = ['made', 'understood', 'read', 'finished', 'toRead'];
  const ORDER = { course: 0, hall: 1, shelf: 2 };
  const out = [...subjects.values()]
    .filter(s => LISTS.some(k => s[k].length) || s.next)
    /* A FIXED ORDER, never by volume: courses, then the Hall, then shelves,
       each alphabetical. The subject with the most lines is not the most
       important one, and sorting by count would say it was. */
    .sort((a, b) => (ORDER[a.from] - ORDER[b.from]) || a.label.localeCompare(b.label))
    .map(s => {
      const m = {};
      const r = { ...s };
      for (const k of LISTS) { if (s[k].length > CAP) m[k] = s[k].length - CAP; r[k] = s[k].slice(0, CAP); }
      r.more = m;
      return r;
    });

  return {
    /* One sentence, yours (settings.direction, owner growth). Written in the
       room (S2b); read here and only here. */
    direction: data && data.settings && typeof data.settings.direction === 'string'
      ? data.settings.direction.trim() : '',
    subjects: out,
    corrected: cap(corrected, 'corrected'),
    elsewhere: cap(elsewhere, 'elsewhere'),
    modelWork: cap(modelWork, 'modelWork'),
    unknown,
    more,
  };
}
