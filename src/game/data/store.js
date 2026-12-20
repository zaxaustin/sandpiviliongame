import { SEED_LIBRARY } from './seed.js';

/* ----- The library, read synchronously. Every call site (renderShelf,
   Quill's grounding, the Index, …) calls Store.listDocs/getDoc/allDocs
   mid-render, so this has to be synchronous and always ready.
   It is the bundled seed plus the books you added yourself. There is no
   remote catalogue and no fetch: a hosted mirror lived here until
   2026-08-02 and was removed outright rather than left dormant, per
   CLAUDE.md's standing decision. Deleting it also retired a real hazard —
   the fallback path was the only path anyone actually ran, which meant it
   was load-bearing while still being written and tested as a fallback. */
let libraryDocs = SEED_LIBRARY;
let librarySource = 'seed';

/* ----- The personal shelf — books the user added themselves, living in
   their own save (and, on desktop, the app's own data folder), never in
   the shipped seed. Registered as a getter rather than imported
   directly because entities.js (which owns `data`) already imports this
   file — a function handed in at startup breaks the cycle. Personal docs
   are appended after the certified library everywhere, and each carries
   `personal:true` so every surface can say plainly whose shelf it's on. */
let personalDocsFn = null;
export function registerPersonalDocs(fn){ personalDocsFn = fn; }
function personalDocs(){
  try{ return (personalDocsFn && personalDocsFn()) || []; }catch(e){ return []; }
}
/* ----- The steward's override layer. A certified entry lives in `seed.js`,
   which is source code and so cannot be edited from inside the running game. So a librarian's corrections are kept as a thin
   patch keyed by slug in the save, applied on every read here. The book's
   text is never touched: only its catalogue card — title, attribution,
   licence, source, summary, which shelf it stands on, and whether it's
   hidden. Exportable from the Steward's Index, so a real correction can be
   folded back into `seed.js` and stop being an override. */
let overridesFn = null;
export function registerCatalogOverrides(fn){ overridesFn = fn; }
function overrides(){
  try{ return (overridesFn && overridesFn()) || {}; }catch(e){ return {}; }
}
function applyOverrides(list){
  const ov = overrides();
  if(!ov || !Object.keys(ov).length) return list;
  const out=[];
  for(const d of list){
    const o = ov[d.slug];
    if(!o){ out.push(d); continue; }
    if(o.hidden) continue; // a steward pulled it from the shelves
    out.push({ ...d, ...stripMeta(o), doc:{ ...d.doc, ...(o.summary!==undefined?{summary:o.summary}:{}) }, edited:true });
  }
  return out;
}
function stripMeta(o){ const { summary, hidden, editedAt, ...rest } = o; return rest; }
/* ================================================================
   EVERY BOOK HAS A CATEGORY, AND THIS IS THE BUG THAT HID A LIBRARY.

   Found 2026-08-10, and it is the answer to "i cant find my books in the
   library ... this issue keeps happening the books havent been working
   for a while."

   The Index groups by `category` and filters to the selected one, which
   defaults to `classical`. Only ONE source ever set that field —
   seed.js, via `SEED_LIBRARY.map(d => ({ category:'classical', ...d }))`.

   docFromRow() (the database) does not set it. shelveAsPersonal() (your
   own imports) does not set it. So every book that was actually YOURS
   arrived with `category: undefined`, matched no category tab, and the
   Index rendered ZERO CARDS while the shelf line underneath it correctly
   said "326 Docker". The catalogue was loaded the whole time; the room
   was filtering it all out.

   It was invisible precisely because the seed books DID have a category.
   A shelf of twenty-seven stubs rendered perfectly and hid the fact that
   nothing else could — which is CLAUDE.md rule 1, stated as a bug:
   "TEST THE PLAYER'S BOOKS, NOT THE SEED."

   Fixed HERE rather than at the two sources, because this is the single
   gate every reader passes through — listDocs, getDoc, allDocs, the
   Index, the Stacks, Quill's grounding. A default applied at one seam
   cannot drift; two sources each remembering to set a field is rule 4's
   exact shape and is how this happened.

   `personal` is the honest default: a book from the database or from an
   import is one YOU brought in. The steward's override layer still wins,
   so re-filing a book by hand keeps working.
   ================================================================ */
/* THE CATEGORY IS DERIVED FROM THE SHELF, not defaulted to one bucket.

   The first fix here put every categoryless book in `personal`, which made
   the books visible again but dropped all 415 into a single tab — beside
   the Archive Desk's own documents, which are also `personal`. That is what
   "it looks like its saving my notes as books" is: not notes becoming
   books, but books and notes sharing one heap.

   `tradition` is the shelf a book is actually on and every book has one, so
   the category can be READ rather than guessed. Deterministic, rule 7, and
   it gives the Index a real spread instead of one enormous tab. */
const SHELF_CATEGORY = {
  'Fiction': 'fiction',
  'Non-fiction': 'non-fiction',
  'Science': 'non-fiction',
  'Classics': 'classical',
  'Theravada': 'classical', 'Mahayana': 'classical', 'Daoism': 'classical',
  'Chinese': 'classical', 'Hindu': 'classical', 'Tantra': 'classical',
  'Christian': 'classical', 'Native American': 'classical', 'Practice': 'classical',
  'Personal': 'personal',
};
export function categoryForShelf(shelf){
  return SHELF_CATEGORY[shelf] || 'personal';
}
function withCategory(docs){
  return docs.map(d => d && d.category ? d : { ...d, category: categoryForShelf(d && d.tradition) });
}
/* THE SAVE WINS, IN ONE PLACE. A real card beats a filename-derived one on
   every field, and a shelf the visitor assigned beats a null every time. Used
   by hydrateFromDb() on the way down from the database AND by mergedDocs() when
   the same slug arrives from both directions — two copies of this rule would
   disagree within a week, which is rule 4's shape.

   ⚠ `personal` is carried deliberately. Without it a book that has been through
   the database loses its 👤 badge and stops looking like yours. */
function mergeSaveOverRow(base, own){
  if(!own) return base;
  if(!base) return own;
  return {
    ...base,
    title:       own.title       || base.title,
    attribution: own.attribution || base.attribution,
    license:     own.license     || base.license,
    source_url:  own.source_url  || base.source_url,
    tradition:   own.tradition   || base.tradition,
    kind:        own.kind        || base.kind,
    personal:    own.personal    || base.personal,
    added:       own.added       || base.added,
    doc: { ...base.doc, ...own.doc,
           fullText: (own.doc && own.doc.fullText) || base.doc.fullText },
  };
}

/* ⚠ ONE ENTRY PER SLUG, AND UNTIL 2026-08-18 THERE WAS NOT.

   This was a plain `libraryDocs.concat(personalDocs())`. hydrateFromDb() pushes
   the visitor's own books UP into Postgres (it has to — notes.slug is a foreign
   key into books) and pulls them back DOWN into libraryDocs on the next boot.
   So every personal book that survived one restart appeared in the catalogue
   TWICE: once hydrated, once from the save.

   Measured on the steward's machine: the Index showed 431 personal books and
   the sorter, which reads data.personalLibrary directly, showed 367. The
   duplicates are visibly identical rows — the same title, twice, one marked
   NEW — and they are why removing a book and adding it again looked broken.

   THE SAME BUG IS ALREADY ANTICIPATED TWENTY LINES BELOW, for the seed:
   "The seed is concatenated, never merged, so a seed book arriving back from
   the database would appear TWICE... Filtered by slug rather than trusted not
   to happen." One case was filtered and the other was not — and since
   SEED_LIBRARY is [] the filtered case does nothing, while the unfiltered one
   is now every book in the Pavilion. */
function mergedDocs(){
  const p = personalDocs();
  if(!p.length) return withCategory(applyOverrides(libraryDocs));
  const bySlug = new Map();
  const order = [];
  for(const d of libraryDocs){
    if(!d || !d.slug) continue;
    if(!bySlug.has(d.slug)) order.push(d.slug);
    bySlug.set(d.slug, d);
  }
  for(const d of p){
    if(!d || !d.slug) continue;
    if(!bySlug.has(d.slug)) order.push(d.slug);
    bySlug.set(d.slug, mergeSaveOverRow(bySlug.get(d.slug), d));
  }
  return withCategory(applyOverrides(order.map(s => bySlug.get(s))));
}
/* DROP A SLUG FROM THE HYDRATED CATALOGUE. libraryDocs is filled ONCE at boot
   (see hydrateFromDb — every read is synchronous and mid-render, so it cannot
   be a query), which means deleting a book from the save and from the database
   still leaves it on screen until a restart. This is the third place a removal
   has to reach, and it is the one that makes the removal look like it worked. */
export function forgetDoc(slug){
  const before = libraryDocs.length;
  libraryDocs = libraryDocs.filter(d => d.slug !== slug);
  return before !== libraryDocs.length;
}

/* Kept as a resolved promise so the handful of callers that await it (the
   title screen's status line) need no change. There is nothing to wait for
   any more: the catalogue is the bundled seed plus whatever you added, and
   that is the whole design. See CLAUDE.md's 2026-07-12 standing decision. */
const libraryReady = Promise.resolve();

/* ================================================================
   [THE DATABASE, IF THERE IS ONE] — added 2026-08-03.

   The local Postgres holds what the Pavilion KNOWS about a book: its card,
   its shelf, its chapters, its health. MinIO still holds the text. This is
   the one place the two meet.

   WHY THIS IS A ONE-TIME HYDRATION AND NOT A QUERY BEHIND allDocs().
   Every call site above calls listDocs/getDoc/allDocs *mid-render*, so the
   read has to be synchronous and always ready. A query is not. So the
   catalogue is pulled ONCE at startup into the same in-memory list the seed
   fills, and nothing downstream changes. Queries are used only for the
   genuinely new things — search, the sorter's next twenty, a book's
   chapters — all of which already run in async handlers.

   IT MERGES UPWARD, AND THAT IS THE IMPORTANT PART. The rows loaded by
   tools/load-library.mjs came from MinIO object NAMES: guessed titles, no
   author, no licence, and no shelf. The real cards are in the save. So
   hydration is a union in which the save WINS on every field it has, and
   the shelves the visitor has already assigned are written back up into the
   database rather than being replaced by nulls. Getting this backwards
   would silently erase a sorting session, which is the exact class of bug
   test/live/librarian-safety.mjs exists to prevent.

   AND IT IS ENTIRELY OPTIONAL. No desktop bridge, no database, no Docker:
   every function here returns null or false and the Pavilion is exactly
   what it was. That is a release gate, not a preference — the beta ships to
   people who have never installed a container.
   ================================================================ */
function bridge(){
  const b = (typeof window !== 'undefined') && window.desktopBridge;
  return (b && typeof b.dbQuery === 'function') ? b : null;
}
export function dbAvailable(){ return !!bridge(); }

export async function dbQuery(name, params){
  const b = bridge(); if(!b) return null;
  try { return await b.dbQuery(name, params); } catch(e){ return null; }
}
export async function dbWrite(name, params){
  const b = bridge(); if(!b || !b.dbWrite) return null;
  try { return await b.dbWrite(name, params); } catch(e){ return null; }
}

/* WHICH HOME, for the one line that tells the visitor. Everything else in
   this file deliberately cannot tell the difference — the whole design is
   that a panel asks for 'searchNotes' and never learns where it ran. This
   exists so a person can be told, and for nothing else.
   -> { up, kind:'docker'|'embedded'|null, label, error } or null in a browser. */
export async function dbStatus(){
  const b = bridge(); if(!b || !b.dbStatus) return null;
  try { return await b.dbStatus(); } catch(e){ return null; }
}

/* A database row -> the shape every panel in this app already expects.
   `doc.fullText.storage` is how the Reader finds the text in MinIO, exactly
   as a hand-shelved book does today. */
function docFromRow(r, bucket){
  return {
    slug: r.slug,
    title: r.title,
    attribution: r.attribution || '',
    license: r.license || '',
    source_url: r.source_url || '',
    tradition: r.shelf || 'Personal',
    kind: r.kind || 'book',
    part: r.part || undefined,
    personal: true,
    fromDb: true,
    health: r.health || 'ok',
    doc: {
      summary: '',
      sections: [],
      /* TWO HOMES, IN THE ORDER THE APP WRITES THEM. shelveAsPersonal tries
         MinIO first and a local file second, so reading them back the same
         way means a hydrated card can never disagree with what actually
         happened. `local_file` arrived with migration 005: without it, a
         book whose text is a real .txt under userData came back from the
         database as a card with NO text at all — openable only because the
         save happened to still have its own copy of the pointer. */
      fullText: r.text_key ? { storage: { bucket, key: r.text_key } }
              : r.local_file ? { storage: { personal: r.local_file } }
              : undefined,
    },
  };
}

/* Called once at startup, before the world is drawn. Returns a small report
   so the title screen can say plainly where the shelves came from. */
export async function hydrateFromDb(opts = {}){
  const bucket = opts.bucket || 'sand-pavilion-library';
  const rows = await dbQuery('catalogue');
  if(!rows) return { ok:false, books:0, pushed:0 };     // no database at all

  /* AN EMPTY DATABASE IS NOT THE SAME AS NO DATABASE, and until 2026-08-04
     this function could not tell the difference — it returned early on zero
     rows, so nothing was ever written UP. That was invisible while the only
     database was the steward's, which has had 294 books in it since the day
     it was created. The embedded one starts empty on every machine, which
     makes the empty case the COMMON case: books stayed empty forever, and
     with it every join that hangs off books — notes (slug is a foreign key
     into it), v_notes_by_book, v_note_counts.

     So the push below happens either way, and it carries the books the save
     has that the database does not. */
  const mine = personalDocs();
  const bySlug = new Map(mine.map(d => [d.slug, d]));

  /* THE SAVE WINS. A real card beats a filename-derived one on every field,
     and a shelf the visitor assigned beats a null every time. */
  const merged = rows.map(r => {
    const own = bySlug.get(r.slug);
    const base = docFromRow(r, bucket);
    if(!own) return base;
    bySlug.delete(r.slug);              // matched; not a new book
    return mergeSaveOverRow(base, own); // the one definition, shared with mergedDocs()
  });

  /* Only claim the library came from the database when it actually did.
     An empty database leaves the seed + save exactly as they were.

     The seed is concatenated, never merged, so a seed book arriving back
     from the database would appear TWICE. It can arrive now: the push below
     sends the seed up as well, because notes.slug is a foreign key into
     books and a note on a seed book has to have somewhere to point. Filtered
     by slug rather than trusted not to happen. */
  const seedSlugs = new Set(SEED_LIBRARY.map(d => d.slug));
  if(rows.length){
    libraryDocs = SEED_LIBRARY.concat(merged.filter(d => !seedSlugs.has(d.slug)));
    librarySource = 'postgres';
  }

  /* Carry the save's real cards back UP, so the database stops being wrong
     and the next run needs none of this. Best-effort: if the write fails the
     app is unaffected, because the in-memory merge above already happened.

     `bySlug` still holds every book the save has that the database has NOT —
     on a first run against the embedded database, that is all of them. They
     go up too, or the database can never learn about a book the visitor
     added, and notes about it have nowhere to hang.

     THE SEED GOES UP AS WELL, and that is not tidiness. `notes.slug` is a
     foreign key into books, writeMany is one transaction, and a single note
     on a seed book would therefore roll back the entire note index — every
     note unsearchable because of one. The seed books are real books on the
     visitor's shelf; the database may as well know them. Their double is
     filtered on the way back down, just above. */
  const outgoing = merged
    .concat([...bySlug.values()])
    .concat(SEED_LIBRARY.filter(d => !merged.some(m => m.slug === d.slug)
                                  && !bySlug.has(d.slug)));
  const pushed = outgoing.filter(d => d.tradition && d.tradition !== 'Personal').length;
  const b = bridge();
  if(b && b.dbWriteMany && outgoing.length){
    const params = outgoing.map(d => [
      d.slug, d.title || '', d.attribution || '', d.license || '', d.source_url || '',
      (d.tradition && d.tradition !== 'Personal') ? d.tradition : null,
      d.kind || 'book', d.part || null,
      (d.doc && d.doc.fullText && d.doc.fullText.storage && d.doc.fullText.storage.key) || null,
      null,
      /* THE LOCAL FILE GOES UP TOO, since migration 005. Before it, a book
         whose text was written to userData rather than MinIO pushed a row
         with no pointer at all — 89 of the steward's 415 looked, from the
         database's side, like books owned on paper with nothing behind
         them, while 59 real .txt files sat on disk. Losing the save meant
         losing the only record of which file was which book. */
      (d.doc && d.doc.fullText && d.doc.fullText.storage && d.doc.fullText.storage.personal) || null,
    ]);
    try { await b.dbWriteMany('upsertCard', params); } catch(e){ /* best effort */ }
  }
  return { ok: rows.length > 0, books: merged.length, pushed,
           seeded: bySlug.size, unmatched: bySlug.size };
}

/* MIRROR THE NOTES, so they can be searched as one body of text.

   The save owns them; the database indexes them. That direction never
   reverses — `notes.save_key` is UNIQUE precisely so a note can be carried
   up repeatedly without ever being duplicated, and nothing down here is
   read back into the save.

   Takes the output of gatherNotes(), which already unifies the six separate
   stores (data.notes, bookNotes, chatNotes, research, grant, hall) into one
   shape with a stable key. That function existed before this did; migration
   002 was written against its key format on purpose.

   PRUNING IS PART OF SYNCING, not an extra. A note deleted from the save
   that survives in the index is a search result you cannot open — the silent
   wrong answer, which is worse here than showing nothing.

   Best-effort throughout: this is derived data. If it fails, search is stale
   until the next sync and nothing else notices. */
let lastNoteSig = null;
export async function syncNotes(notes, opts = {}){
  const b = bridge();
  if(!b || !b.dbWriteMany || !Array.isArray(notes)) return null;

  /* Callers sync before searching, which means on every keystroke. Re-writing
     three hundred unchanged notes each time is work nobody asked for, so the
     set is fingerprinted first: the keys, and the length of what is in them.
     Not a hash of the text — this only has to notice CHANGE, and any edit
     moves either a key or a length. */
  const sig = notes.length + '|' + notes.map(n => n.key + ':' + (n.text||'').length).join(',');
  if(!opts.force && sig === lastNoteSig) return { ok:true, n:notes.length, skipped:true };

  const rows = notes.map(n => {
    /* WHERE IN THE BOOK, AND WHEN — the two fields that make a pile of notes
       organisable later, asked for 2026-08-07: "for the backend we should have
       something like page number and date added or something to help with
       orgnization later".

       Both already exist as columns (migration 002: chapter_idx, page,
       created) and both are sent here. What changed today is WHICH notes carry
       them: this comment used to say "book notes carry a chapter index and
       page; the others carry neither", and that was true until gatherNotes()
       learned to convert a My Note's 1-based `book.page` into the same 0-based
       `page` a book note uses. So a note written at the Writing Desk ABOUT
       page 12 of a book now indexes at page 12 instead of NULL.

       ONE BASE REACHES THE DATABASE, and it is the reader's. Two bases in one
       column would make every ORDER BY quietly wrong by one.

       An ABSENT field still beats a guessed one (the reader's rule): a note
       that genuinely belongs to no page sends null and sorts last, rather than
       being filed at page 1. */
    const ch   = Number.isInteger(n.ch)   ? n.ch   : null;
    const page = Number.isInteger(n.page) ? n.page : null;
    return [
      n.source || 'mynotes',
      n.slug || null,
      ch, page,
      (n.title || '').slice(0, 300),
      n.text || '',
      null,                                   // tags: not in the save yet
      n.folder || null,
      (n.date || '').slice(0, 10) || null,    // DATE column wants YYYY-MM-DD
      n.key,
    ];
  }).filter(r => r[9] && r[5]);               // a note with no key or no body
                                              // cannot be indexed or found

  try {
    if(rows.length) await b.dbWriteMany('upsertNote', rows);
    if(b.dbWrite) await b.dbWrite('pruneNotes', [rows.map(r => r[9])]);
    lastNoteSig = sig;                    // only after it actually landed
    return { ok:true, n: rows.length };
  } catch(e){ return null; }
}

let lastRecordSig = null;
/* Mirror the visitor's own history into the records index.

   Same shape as syncNotes above and for the same reason: the Records Hall
   opens often, and re-writing an unchanged history every time is work
   nobody asked for. Fingerprinted on the source_keys, which is exactly what
   changes when something is added or removed.

   NO PRUNE, unlike notes, and the difference is deliberate. A note that is
   deleted should leave the index — a hit you cannot open is a silent wrong
   answer. But `records` also carries the `hidden` flag the visitor sets
   themselves, and a prune keyed on "what the save currently produces" would
   erase that choice the first time it ran. Hiding never deletes; neither
   does this. */
/* ---- WHAT THE READER FOUND, KEPT --------------------------------------

   The app has computed a book's chapters on every open since findChapters()
   was written, and thrown the answer away on close. So `chapters` and
   `chapter_scans` — in the schema from the start, with views and named
   queries built on them — were written by nothing but the MinIO loader, and
   were empty on every install that is not the steward's.

   This is what makes "which of my books have no chapters?" answerable at all,
   and it is deliberately the ONLY way that question gets an answer: it learns
   from books you have actually opened, and any panel over it must say so
   rather than implying it swept a library it has never read.

   ONE BOOK AT A TIME, on purpose. notes.slug and chapters.slug are both
   foreign keys into `books`, and syncNotes writes every note in a single
   transaction — so one note on a book the database has never heard of takes
   the whole batch down with it (MAINTAINING.md, the fresh-database bugs).
   Here the unit is one book, so a book that cannot be written cannot poison
   anyone else's chapters.

   THE CARD GOES FIRST for that same reason: the FK needs the row to exist,
   and on a fresh database it will not yet.

   `marks` is findChapters(pages).marks — [{page, label}] — and `how` is its
   route: 'toc' | 'headings' | 'numerals' | 'none'. A scan that found nothing
   IS RECORDED, with how:'none'. That row is the only thing separating "this
   book has no chapters" from "nobody has opened it", and the whole honesty of
   v_needs_chapters rests on it. */
let lastChapterSig = {};
export async function syncChapters(slug, marks, how, doc, opts = {}){
  const b = bridge();
  if(!b || !b.dbWrite || !slug) return null;
  const list = Array.isArray(marks) ? marks : [];

  // re-writing an unchanged division on every open is work nobody asked for
  const sig = how + '|' + list.map(m => m.page + ':' + m.label).join(',');
  if(!opts.force && lastChapterSig[slug] === sig) return { ok:true, n:list.length, skipped:true };

  try {
    if(doc){
      /* ELEVEN PARAMETERS SINCE MIGRATION 005 — text_key AND local_file.
         This call still passed ten when the column landed and Postgres
         refused the whole prepared statement ("bind message supplies 10
         parameters, but prepared statement requires 11"), which took down
         chapter syncing entirely. Caught by docker-home.cjs, which is the
         container suite earning its keep. npm test now counts them. */
      await b.dbWrite('upsertCard', [slug, doc.title || slug, doc.attribution || null,
        doc.license || null, doc.source_url || null, doc.shelf || null,
        doc.kind || 'book', doc.part || null, null, doc.pages || null, null]);
    }
    await b.dbWrite('clearDetectedChapters', [slug]);
    if(list.length && b.dbWriteMany){
      const source = (how === 'none') ? 'headings' : how;   // CHECK has no 'none'
      await b.dbWriteMany('addDetectedChapter',
        list.map((m, i) => [slug, i + 1, m.page, String(m.label || '').slice(0, 300), source]));
    }
    await b.dbWrite('recordChapterScan', [slug, how || 'none', list.length]);
    lastChapterSig[slug] = sig;          // only after it actually landed
    return { ok:true, n:list.length };
  } catch(e){ return null; }
}

export async function syncRecords(records, opts = {}){
  const b = bridge();
  if(!b || !b.dbWriteMany || !Array.isArray(records)) return null;

  const sig = records.length + '|' + records.map(r => r.source_key).join(',');
  if(!opts.force && sig === lastRecordSig) return { ok:true, n:records.length, skipped:true };

  const rows = records.map(r => ([
    r.kind, (r.title || '').slice(0, 300), r.detail || null, r.happened,
    r.ref || null, r.opener || null, r.slug || null,
    Array.isArray(r.tags) ? r.tags : [], r.source_key,
  ])).filter(r => r[0] && r[1] && r[3] && r[8]);   // kind, title, date, key are
                                                   // all NOT NULL in the schema
  try {
    if(rows.length) await b.dbWriteMany('upsertRecord', rows);
    lastRecordSig = sig;
    return { ok:true, n: rows.length };
  } catch(e){ return null; }
}

/* ================================================================
   [STORE] — the adapter. Player save data (load/save/reset) stays
   local-only — there's no account system yet to hang a network save
   on. Library reads are the one piece Phase 3 actually wires up today.
   ================================================================ */
export const Store = (() => {
  const KEY = 'sandPavilionSave.v2';
  let mem = null, ls = null;
  /* AN UNREADABLE SAVE IS KEPT, NEVER OVERWRITTEN (2026-12-20, the code-health
     audit). load() used to swallow a JSON.parse failure and return null;
     entities.js then started a fresh Pavilion and its first persist() wrote
     the empty save over the only copy of everything, with no word. Now the
     unreadable text is copied, untouched, to its own key first, and save()
     refuses to write over the main key unless that copy is safely made.
     `corrupt` says what happened so the boot can say it out loud. */
  let corrupt = null;   // { key, bytes, kept:boolean, why }
  try { // feature-detect: works when deployed; falls back to memory in previews
    const t = '__sp_probe'; window.localStorage.setItem(t,'1'); window.localStorage.removeItem(t);
    ls = window.localStorage;
  } catch(e) { ls = null; }
  return {
    mode: ls ? 'local' : 'memory',
    load(){
      if(ls){
        let raw = null;
        try { raw = ls.getItem(KEY); } catch(e) { corrupt = { key: null, bytes: 0, kept: false, why: 'could not be read at all (' + (e && e.message || e) + ')' }; return mem; }
        try { return JSON.parse(raw || 'null'); }
        catch(e) {
          const key = KEY + '.unreadable-' + Date.now();
          let kept = false, copyWhy = '';
          try { ls.setItem(key, raw); kept = ls.getItem(key) === raw; if (!kept) copyWhy = 'the copy did not read back the same'; }
          catch(e2) { kept = false; copyWhy = String(e2 && e2.message || e2); }
          corrupt = { key: kept ? key : null, bytes: (raw || '').length, kept, why: kept ? String(e && e.message || e) : copyWhy };
          return null;
        }
      }
      return mem;
    },
    /** null, or what happened to a save that could not be read at boot. */
    get corrupt(){ return corrupt; },
    // returns false if the write actually failed (e.g. quota exceeded) so a
    // caller can warn the visitor instead of silently losing their progress
    save(data){
      mem = data;
      /* the one copy of an unreadable save was NOT kept elsewhere: never write
         over it. The session runs in memory, and the boot said so. */
      if(corrupt && !corrupt.kept) return false;
      if(ls){ try { ls.setItem(KEY, JSON.stringify(data)); return true; } catch(e){ return false; } }
      return true; // memory-only mode "succeeds" by design — already surfaced via the preview-mode banner
    },
    reset(){
      mem = null;
      if(ls){ try { ls.removeItem(KEY); } catch(e){} }
    },
    // Library access — the bundled seed plus your own books. No network, no
    // remote catalogue, nothing to wait for.
    get libraryMode(){ return librarySource; },
    libraryReady,
    registerPersonalDocs,
    registerCatalogOverrides,
    // the database — Docker Postgres or the built-in one, see the block above
    dbAvailable, dbQuery, dbWrite, dbStatus, hydrateFromDb, syncNotes, syncRecords, syncChapters,
    forgetDoc,
    allDocs(){ return mergedDocs(); },
    listDocs(tradition){ return mergedDocs().filter(d => d.tradition === tradition); },
    getDoc(slug){ return mergedDocs().find(d => d.slug === slug) || null; },

    /* There is no server-side search any more, and there was never a good
       reason for one at this scale. Returning null is the documented signal
       for "fall back to local substring matching," which is what every caller
       already does — see renderSearch() in overlays.js. Kept as a function
       rather than deleted so the fallback stays a deliberate branch instead of
       becoming an implicit one. */
    async searchDocs(){ return null; },

  };
})();
