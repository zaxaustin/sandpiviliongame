/* ================================================================
   [LIBRARY GROWTH] — the Library showing the bricks you laid (L5).

   The steward, 2026-12-21, while this was being built:

     "let life be the progression! where this is the ultimate grind
      because it is real and infinite. we are not racing to the sky but
      providing a place where we can build the foundations to reach there
      one brick at a time."

   So ONE BRICK IS ONE REAL THING YOU DID, and this file is the whole of
   how the Library turns your acts into something you can see:

     · shelfCase(data) — what Your Shelf's bookcase in the room looks like.
       One spine per book you brought in, in the order you brought them;
       a ✅ book wears a gold band. Empty at none, on purpose: the empty
       case and its waiting label card are the invitation. Past what one
       small case holds, books lie stacked on top. There is no "full" and
       no top to reach: the case shows the shape, Your Shelf says the rest.
       ★ THE TARDIS RULE (the steward, the same afternoon: "we can make it
       like a tardis its bigger on the inside lol"). The case in the room
       stays one tile however many books you bring; step inside (press E,
       Your Shelf opens) and it holds every one of them. Outside is a
       glance at the shape of your library; inside has no ceiling. So the
       case must never grow a second tile or start counting: that would be
       the outside trying to be the inside.
     · libraryBadgesDue(data) — the growth badges whose act has happened
       and which you do not hold yet. Each is awarded ONCE, from a press
       (ui/overlays.js names every one literally, which smoke counts).

   THE RULES, held by test/systems/library-growth.mjs:
     · DERIVED, NEVER STORED. Nothing here writes, and nothing here is
       kept: the picture is recomputed from personalLibrary and read.
     · THE DEMO SHELF IS NOT YOUR BRICK. Five books from one press of
       "See a demo shelf" were chosen by us, not you (slug `demo-`).
     · NOTHING IS TAKEN AWAY FOR TIME. A case never empties while you are
       gone; a badge is never revoked.
     · NO NUMBERS FOR A PERSON. Nothing here returns a count meant to be
       shown; the thresholds are drawing decisions, not goals.

   Pure: no DOM, no imports.
   ================================================================ */

/* Two cubbies of six: what one tile-sized case can show and still read
   as separate books. A drawing constant, never a target. */
export const SHELF_CASE_SLOTS = 12;

/* Warm, muted spines that sit in the room's palette. */
const SPINES = ['#c8574a', '#4a6a8a', '#e0a43c', '#7fa36b', '#8a5a8a', '#b07a4a', '#5a8a86', '#a8a08a'];

function hash(s){
  let h = 2166136261;
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* The books that are yours: brought in by you, not handed over by the demo. */
export function yourOwnBooks(data){
  return ((data && data.personalLibrary) || []).filter(b => b && b.slug && !String(b.slug).startsWith('demo-'));
}

export function shelfCase(data){
  const books = yourOwnBooks(data);
  const read = (data && data.read) || {};
  const spines = books.slice(0, SHELF_CASE_SLOTS).map(b => ({
    color: SPINES[hash(String(b.slug)) % SPINES.length],
    read: !!read[b.slug],
    tall: hash(String(b.slug) + '~') % 3,   // three heights, so a row looks like books and not a bar chart
  }));
  const beyond = books.length - spines.length;
  /* lying on top: one for any beyond the case, more as the library keeps
     going; the last step is open-ended, because the library is */
  const stack = beyond <= 0 ? 0 : beyond < 30 ? 1 : beyond < 120 ? 2 : 3;
  return { spines, stack, empty: books.length === 0 };
}

/* A shelf you named with books on it: three, because one book on a shelf is
   a book with a label and three is a shelf. */
export const OWN_SHELF_BOOKS = 3;

export function ownShelfFilled(data){
  const names = (data && data.myShelves) || [];
  const books = yourOwnBooks(data);
  return names.some(n => books.filter(b => b.tradition === n).length >= OWN_SHELF_BOOKS);
}

/* The growth badges whose act has already happened and which are not held.
   `first-finished` is not here: it is awarded by the ✅ press itself, which
   is the only way data.read gains a book. */
export function libraryBadgesDue(data){
  const held = (data && data.badges) || {};
  const due = [];
  if (!held['own-book'] && yourOwnBooks(data).length > 0) due.push('own-book');
  if (!held['own-shelf'] && ownShelfFilled(data)) due.push('own-shelf');
  return due;
}
