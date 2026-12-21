/* ================================================================
   [LIBRARY] THE THREE READING SHELVES — To read · Reading · Read.
   Built 2026-12-21: slice L2 of plans/THE-LIBRARY-STANDARD.md.

   COPIED, ON PURPOSE. Open Library's reading log and Goodreads both keep
   exactly three shelves for "you and this book", and anyone who has used
   either already knows what they mean. The steward: "look at what is
   already established in online libraries and copy those existing
   systems — we are just putting it together."

   WHAT IS NOT COPIED: there, you move a book between shelves by hand. Here
   every shelf is DERIVED from what you actually did, so nothing new is
   stored and nothing can disagree with the page you are on:

     ✅ Read      you pressed "Mark as read"            data.read[slug]
     📖 Reading   you turned past the first page, or      data.readingPos[slug] > 0
                  left a note of your OWN on it            yourBookNotes() — never
                                                           the model's (rule 9, B)
     📚 To read   it is on your shelf and neither          (everything else)

   "Read" stays a press because only you know when a book is finished:
   reaching the last page is not the same as having read it, and a book you
   abandoned at page 3 may well be read enough. That is the visitor's call.

   No counts are judged, nothing is a goal, there is no challenge to beat
   (the Goodreads yearly challenge is a score, and THE-THREE-TIERS rules out
   scores). Pure: reads the save it is handed and writes nothing.
   ================================================================ */
import { yourBookNotes } from './module-evidence.js';

export const READING_SHELVES = Object.freeze([
  Object.freeze({ key: 'to-read', icon: '📚', label: 'To read', why: 'on your shelf, not started yet' }),
  Object.freeze({ key: 'reading', icon: '📖', label: 'Reading', why: 'a page kept, or a note of your own on it' }),
  Object.freeze({ key: 'read',    icon: '✅', label: 'Read',    why: 'you marked it read' }),
]);
export const READING_KEYS = Object.freeze(READING_SHELVES.map(s => s.key));

/** 'to-read' | 'reading' | 'read' for one book. */
export function readingShelf(slug, data) {
  if (!slug || !data) return 'to-read';
  if (data.read && data.read[slug]) return 'read';
  const page = data.readingPos && data.readingPos[slug];
  if (Number.isInteger(page) && page > 0) return 'reading';
  if (yourBookNotes(data, slug).length) return 'reading';
  return 'to-read';
}

/** { 'to-read': n, reading: n, read: n } over a list of slugs. */
export function readingCounts(slugs, data) {
  const out = { 'to-read': 0, reading: 0, read: 0 };
  for (const s of slugs || []) out[readingShelf(s, data)]++;
  return out;
}

/** One plain line for a book, e.g. "📖 Reading · page 4" or "✅ Read on 2026-12-21".
    A fact about what you did, never a verdict. */
export function readingLine(slug, data) {
  const k = readingShelf(slug, data);
  if (k === 'read') {
    const when = data.read[slug];
    return '✅ Read' + (typeof when === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(when) ? ' on ' + when : '');
  }
  if (k === 'reading') {
    const page = data.readingPos && data.readingPos[slug];
    return '📖 Reading' + (Number.isInteger(page) && page > 0 ? ' · page ' + (page + 1) : '');
  }
  return '📚 To read';
}
