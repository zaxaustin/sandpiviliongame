/* ================================================================
   SYSTEMS / RESEARCH — the front door (ROADMAP step 1½, Phase B).

   The Hall, the Workshop, the Grant Desk: experiments and the evidence they produce.

   Code outside this system reaches it through this file. Today the door
   only RE-EXPORTS pure modules that already exist; nothing has moved.
   Nothing is pure enough to re-export yet; every research write still lives in ui/overlays.js. Step 8 fills this door.

   What it owns is derived from owners.js, never typed here, so the two
   cannot drift. test/architecture.mjs check F loads this file in plain
   node: no DOM, no ui/, and no name lost to an export-star collision.
   ================================================================ */
import { OWNERS, SETTINGS_OWNERS } from '../owners.js';

export const SYSTEM = 'research';
export const OWNS = Object.freeze(Object.keys(OWNERS).filter(f => OWNERS[f] === SYSTEM));
export const OWNS_SETTINGS = Object.freeze(Object.keys(SETTINGS_OWNERS).filter(k => SETTINGS_OWNERS[k] === SYSTEM));
