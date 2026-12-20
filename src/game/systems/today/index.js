/* ================================================================
   SYSTEMS / TODAY — the front door (ROADMAP step 1½, Phase B).

   The one day: the planner, the calendar and reminders, Today's Tasks, paths, ideas.

   Code outside this system reaches it through this file. Today the door
   only RE-EXPORTS pure modules that already exist; nothing has moved.
   commands.js (step 3a): addEvent, addReminder, addTask, plan(), revert; each write returns its own undo.

   What it owns is derived from owners.js, never typed here, so the two
   cannot drift. test/architecture.mjs check F loads this file in plain
   node: no DOM, no ui/, and no name lost to an export-star collision.
   ================================================================ */
import { OWNERS, SETTINGS_OWNERS } from '../owners.js';

export * from '../../data/daily-tasks.js';
export * from '../../data/the-day.js';
export * from '../../data/watch.js';   // what is due, and when (Sebastian keeps watch, C1)

export * from './commands.js';

export const SYSTEM = 'today';
export const OWNS = Object.freeze(Object.keys(OWNERS).filter(f => OWNERS[f] === SYSTEM));
export const OWNS_SETTINGS = Object.freeze(Object.keys(SETTINGS_OWNERS).filter(k => SETTINGS_OWNERS[k] === SYSTEM));
