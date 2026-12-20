/* ================================================================
   SYSTEMS / WORLD — the front door (ROADMAP step 1½, Phase B).

   The map and the walk: rooms, scenes, position, waypoints, the pond.

   Code outside this system reaches it through this file. Today the door
   only RE-EXPORTS pure modules that already exist; nothing has moved.
   Rendering and movement stay in main.js / scenes.js / render.js until Phase C.

   What it owns is derived from owners.js, never typed here, so the two
   cannot drift. test/architecture.mjs check F loads this file in plain
   node: no DOM, no ui/, and no name lost to an export-star collision.
   ================================================================ */
import { OWNERS, SETTINGS_OWNERS } from '../owners.js';

export * from '../../data/places.js';

export const SYSTEM = 'world';
export const OWNS = Object.freeze(Object.keys(OWNERS).filter(f => OWNERS[f] === SYSTEM));
export const OWNS_SETTINGS = Object.freeze(Object.keys(SETTINGS_OWNERS).filter(k => SETTINGS_OWNERS[k] === SYSTEM));
