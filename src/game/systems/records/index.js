/* ================================================================
   SYSTEMS / RECORDS — the front door (ROADMAP step 1½, Phase B).

   Everything you wrote down: notes, book notes, chat notes, the activity log, the backpack.

   Code outside this system reaches it through this file. Today the door
   only RE-EXPORTS pure modules that already exist; nothing has moved.
   commands.js (step 3a): addNote (with its author) and revert; each write returns its own undo.

   What it owns is derived from owners.js, never typed here, so the two
   cannot drift. test/architecture.mjs check F loads this file in plain
   node: no DOM, no ui/, and no name lost to an export-star collision.
   ================================================================ */
import { OWNERS, SETTINGS_OWNERS } from '../owners.js';

export * from '../../data/carrying.js';
export * from '../../data/note-reach.js';
export * from '../../data/note-versions.js';
export * from '../../data/records.js';
export * from '../../data/friction.js';

export * from './commands.js';

export const SYSTEM = 'records';
export const OWNS = Object.freeze(Object.keys(OWNERS).filter(f => OWNERS[f] === SYSTEM));
export const OWNS_SETTINGS = Object.freeze(Object.keys(SETTINGS_OWNERS).filter(k => SETTINGS_OWNERS[k] === SYSTEM));
