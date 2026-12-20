/* ================================================================
   [LEARNING] THE EVIDENCE FOR A MODULE — counted once, for everyone.

   moduleChecklist() (data/course-format.js) is pure and takes what it is
   told. This is what tells it, from the save. It lived inside
   checklistFor() in ui/course-board.js until 2026-12-20, when the track
   record (data/track-record.js) needed the same count: two gatherers would
   be the Board and the record disagreeing about the same module, which is
   the drift course-board.js has already been bitten by twice.

   ⚠ AND IT FIXES A LIE THE OLD COUNT TOLD. checklistFor() counted
   `(data.bookNotes[slug]||[]).length`, which includes notes the MODEL wrote
   (saveAiBookNote() writes into the same store). So "Write notes as you
   read" ticked on a note the visitor never wrote. The model's words are the
   model's (CLAUDE.md rule 9, guard B; CREDIT-AND-COMMONS Part 2½ rule 3):
   only notes where !isAiNote(n) count here, and npm test holds it with a
   book that carries an AI note and none of yours.

   EVERY FIGURE IS SOMETHING THE VISITOR ACTUALLY DID:
     data.read[slug]          you pressed "mark as read"
     data.readingPos[slug]    the page you reached, saved as you read
     data.bookNotes[slug]     notes YOU wrote on that book (not the model's)
     data.courseWork[id][i]   attempts you kept at the desk
     distinct `at` dates      days, not presses

   Pure. Reads the save it is handed and writes nothing.
   ================================================================ */
import { isAiNote } from './note-versions.js';

/** Your own notes on one book, newest first as stored. Never the model's. */
export function yourBookNotes(data, slug) {
  if (!slug || !data || !data.bookNotes) return [];
  const list = data.bookNotes[slug];
  return Array.isArray(list) ? list.filter(n => n && !isAiNote(n)) : [];
}

/** The model's notes on one book: shown as the model's, never counted. */
export function modelBookNotes(data, slug) {
  if (!slug || !data || !data.bookNotes) return [];
  const list = data.bookNotes[slug];
  return Array.isArray(list) ? list.filter(n => n && isAiNote(n)) : [];
}

/** Attempts kept on one module. */
export function moduleAttempts(data, courseId, i) {
  const byCourse = data && data.courseWork && data.courseWork[courseId];
  const at = byCourse && byCourse[i];
  return Array.isArray(at) ? at : [];
}

/** The `ev` moduleChecklist() takes. `haveBook` is the caller's, because
    whether a book is on the shelf is the Library's to say, not the save's. */
export function moduleEvidence(data, course, i, { haveBook = false } = {}) {
  const s = course && Array.isArray(course.steps) ? course.steps[i] : null;
  if (!s) return {};
  const slug = s.bookSlug || '';
  const at = moduleAttempts(data, course.id, i);
  const page = slug && data && data.readingPos ? data.readingPos[slug] : 0;
  return {
    attempts: at.length,
    days: new Set(at.map(a => a && a.at).filter(Boolean)).size,
    haveBook: !!haveBook,
    bookRead: !!(slug && data && data.read && data.read[slug]),
    bookPage: typeof page === 'number' && page > 0 ? page : 0,
    bookNotes: yourBookNotes(data, slug).length,
    /* Not counted, but named: a row that says "none yet" beside a summary the
       person can SEE in the book reads as broken (rule 5, a quiet wrong thing). */
    modelNotes: modelBookNotes(data, slug).length,
  };
}
