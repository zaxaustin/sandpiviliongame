/* ================================================================
   SYSTEMS / LIBRARY — the front door (ROADMAP step 1½, Phase B).

   Your books: the shelves, the reader's place, marks, requests, the review queue.

   Code outside this system reaches it through this file. Today the door
   only RE-EXPORTS pure modules that already exist; nothing has moved.
   Book text lives in the storage homes; this system owns the catalogue and your place in it.

   What it owns is derived from owners.js, never typed here, so the two
   cannot drift. test/architecture.mjs check F loads this file in plain
   node: no DOM, no ui/, and no name lost to an export-star collision.
   ================================================================ */
import { OWNERS, SETTINGS_OWNERS } from '../owners.js';

export * from '../../data/book-storage.js';
export * from '../../data/chapters.js';
export * from '../../data/marks.js';
export * from '../../data/shelf-rules.js';
export * from '../../data/book-title.js';
export * from '../../data/demo-shelf.js';
export * from '../../data/reading-shelves.js';
export * from '../../data/library-growth.js';
export * from '../../data/shelf-share.js';   // To read · Reading · Read, derived (L2)
export * from './commands.js';                    // setRead + revert: ✅ Mark as read, undoable (L2)

export const SYSTEM = 'library';
export const OWNS = Object.freeze(Object.keys(OWNERS).filter(f => OWNERS[f] === SYSTEM));
export const OWNS_SETTINGS = Object.freeze(Object.keys(SETTINGS_OWNERS).filter(k => SETTINGS_OWNERS[k] === SYSTEM));
