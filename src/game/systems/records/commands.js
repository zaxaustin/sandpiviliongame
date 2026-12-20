/* ================================================================
   SYSTEMS / RECORDS / commands — the first Records command
   (ROADMAP step 3a, 2026-12-19).

   addNote puts a note at the top of data.notes and says WHO wrote it
   (data/note-versions.js byLine): words the visitor typed are theirs, a
   model's words are stamped as the model's and never read back as the
   visitor's (CLAUDE.md rule 9). Same contract as Today's commands:

     { ok:true, id, revert:{ system:'records', op, field, id, after } }

   revert(r) removes exactly that note, or — if it has been edited since —
   changes nothing and returns { ok:false, conflict:true, now, then }.

   Store injected through initRecordsCommands(deps); loads in plain node.
   ================================================================ */

let deps = null;
/** deps: { getData, persist, todayKey, newId? }  (getData is a function,
    read at call time; see systems/today/commands.js for why) */
export function initRecordsCommands(d) { deps = d; }
const need = () => {
  if (!deps) throw new Error('Records commands used before initRecordsCommands()');
  const data = deps.getData();
  if (!data) throw new Error('Records commands: getData() returned nothing; the save is not loaded');
  return { ...deps, data };
};
const snap = (x) => JSON.stringify(x);
export function newNoteId() { return Date.now() + '-' + Math.random().toString(36).slice(2, 7); }

/** A note. `by` is a byLine() record; without one the note carries no stamp,
    exactly like a note started by hand at the desk always has. */
export function addNote({ title = 'Untitled note', body = '', by, tags } = {}) {
  const { data, persist, todayKey } = need();
  const t = todayKey();
  const note = { id: (need().newId || newNoteId)(), title: String(title), body: String(body), created: t, updated: t };
  if (by) note.by = by;
  if (Array.isArray(tags) && tags.length) note.tags = tags.map(String);
  data.notes.unshift(note);
  persist();
  return { ok: true, id: note.id, entry: note,
    revert: { system: 'records', op: 'addNote', field: 'notes', id: note.id, after: snap(note) } };
}

export function revert(r, { force = false } = {}) {   // force: the person saw both versions and chose to remove it anyway
  const { data, persist } = need();
  if (!r || r.system !== 'records') return { ok: false, why: 'not-records' };
  if (r.field !== 'notes') return { ok: false, why: 'unknown-field' };
  const i = data.notes.findIndex(n => n && n.id === r.id);
  if (i < 0) return { ok: true, already: true };
  const now = snap(data.notes[i]);
  if (now !== r.after && !force) return { ok: false, conflict: true, now: data.notes[i], then: JSON.parse(r.after) };
  data.notes.splice(i, 1);
  persist();
  return { ok: true };
}
