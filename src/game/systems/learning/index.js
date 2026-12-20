/* ================================================================
   SYSTEMS / LEARNING — the front door (ROADMAP step 1½, Phase B).

   Courses, lessons, the curriculum, coursework, the tutorial stages.

   Code outside this system reaches it through this file. Today the door
   only RE-EXPORTS pure modules that already exist; nothing has moved.
   data/starter-courses.js is NOT re-exported: it uses Vite's import.meta.glob and cannot load in plain node.

   What it owns is derived from owners.js, never typed here, so the two
   cannot drift. test/architecture.mjs check F loads this file in plain
   node: no DOM, no ui/, and no name lost to an export-star collision.
   ================================================================ */
import { OWNERS, SETTINGS_OWNERS } from '../owners.js';

export * from '../../data/course-format.js';
export * from '../../data/course-tree.js';
export * from '../../data/tutorial.js';
export * from '../../data/course-prompt.js';
export * from '../../data/plan-to-lesson.js';
export * from '../../data/lesson-doc.js';
export * from '../../data/course-folder.js';
export * from '../../data/module-evidence.js';

export const SYSTEM = 'learning';
export const OWNS = Object.freeze(Object.keys(OWNERS).filter(f => OWNERS[f] === SYSTEM));
export const OWNS_SETTINGS = Object.freeze(Object.keys(SETTINGS_OWNERS).filter(k => SETTINGS_OWNERS[k] === SYSTEM));
