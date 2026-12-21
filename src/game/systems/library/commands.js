/* ================================================================
   SYSTEMS / LIBRARY / commands — the Library's first command
   (2026-12-21, slice L2 of plans/THE-LIBRARY-STANDARD.md).

   setRead is ✅ Mark as read, and the same press taking it back. It is the
   ONE way a book becomes Read (data/reading-shelves.js: only you know when
   a book is finished), and since L2 it can be undone: a mark made by
   mistake used to be permanent.

   It moved here because of the ownership rule (ARCHITECTURE.md;
   systems/owners.js: `read` belongs to the Library). markRead() in
   ui/overlays.js wrote data.read itself; adding the un-mark there would
   have been a SECOND write from outside the owner, and npm test's ratchet
   refused it. Moving both here took the count down instead of up.

   Same contract as Today's and Records' commands:
     { ok:true, slug, on, revert:{ system:'library', op, field, slug, before, after } }
   revert(r) puts it back exactly, or, if it has changed since, changes
   nothing and returns { ok:false, conflict:true }.

   Store injected through initLibraryCommands(deps); loads in plain node.
   ================================================================ */

let deps = null;
/** deps: { getData, persist, todayKey }  (getData is a function, read at
    call time; see systems/today/commands.js for why) */
export function initLibraryCommands(d) { deps = d; }
const need = () => {
  if (!deps) throw new Error('Library commands used before initLibraryCommands()');
  const data = deps.getData();
  if (!data) throw new Error('Library commands: getData() returned nothing; the save is not loaded');
  return { ...deps, data };
};

/** ✅ Mark as read (on) or take it off (off). The value kept is the day. */
export function setRead(slug, on) {
  const { data, persist, todayKey } = need();
  if (!slug) return { ok: false, why: 'no-book' };
  if (!data.read || typeof data.read !== 'object') data.read = {};
  const before = data.read[slug] || null;
  if (!!before === !!on) return { ok: true, slug, on: !!on, already: true };
  if (on) data.read[slug] = todayKey(); else delete data.read[slug];
  persist();
  return { ok: true, slug, on: !!on,
    revert: { system: 'library', op: 'setRead', field: 'read', slug, before, after: data.read[slug] || null } };
}

export function revert(r) {
  const { data, persist } = need();
  if (!r || r.system !== 'library') return { ok: false, why: 'not-library' };
  if (r.op !== 'setRead') return { ok: false, why: 'unknown-op' };
  if (!data.read) data.read = {};
  if ((data.read[r.slug] || null) !== r.after) return { ok: false, conflict: true };
  if (r.before) data.read[r.slug] = r.before; else delete data.read[r.slug];
  persist();
  return { ok: true };
}
