# Data architecture: where information lives, who owns it, how it moves

*Written 2026-12-19, one of four founding documents, alongside
[ARCHITECTURE.md](ARCHITECTURE.md), [DESIGN-PRINCIPLES.md](DESIGN-PRINCIPLES.md)
and [ROADMAP.md](ROADMAP.md).*

**Status: §1 to §4 describe the code as it is (measured 2026-12-19). The owner
column in §2 is AGREED (2026-12-19)**, and it becomes code (`OWNERS`) and
an `npm test` guard in ROADMAP step 1. CLAUDE.md's "The database, and what it
may gate" remains the authority on the database homes; this document does not
restate its reasoning.

---

## 1 · The homes

| Home | Holds | Source of truth? | If it is missing |
|---|---|---|---|
| **The save**: one localStorage key, `sandPavilionSave.v2` | everything you did: days, notes, courses, progress, settings. 50 top-level fields (§2) | **yes, for all of it** | always present (per browser origin: `:5173`, `:4173` and the app are three separate saves) |
| **The database**: Postgres in Docker, or embedded PGlite under userData | the book catalogue, chapters, and a **searchable mirror** of notes and records | **for the catalogue and chapters, yes. For notes and records, NO**: it is a mirror the save rebuilds (`syncNotes` prunes rows whose `save_key` is not in the save) | soft failure: `null`, and features that need search say so |
| **Book text files** under userData | a personal book's full text, one `.txt` each | yes | the shelf keeps the catalogue row, and the reader says where the text went |
| **MinIO** (Docker, optional) | book text beyond the local cap, shareable between machines | yes, for what it holds | Inner-court infrastructure; nothing in Outer needs it |
| **Memory only** (`state` in `entities.js`) | what is on screen, open views, chat threads in flight, the last prompt sent | no; lost on reload, deliberately | — |

**Tables** (`tools/schema.sql` + `tools/migrations/`): `books`, `chapters`,
`chapter_scans`, `notes`, `records`, `book_health` (which nothing writes; see
MAINTAINING). **The renderer never sends SQL.** It asks for a named query in
`electron/db.cjs` (`searchNotes`, `chaptersFor`, `upsertNote`, …). Adding a
migration means adding a file to `tools/migrations/` and nothing else.

---

## 2 · Every save field, and its owner

The 50 top-level fields of `freshData()` (49 until `butlerLog` joined, 2026-12-19) in `entities.js`. The **owner** is the
only system that may write the field (ARCHITECTURE §4, rule 1). The **writes**
column counts places in `src/game/` outside `data/` that mention the field
(2026-12-19), as a rough measure of how scattered it is today.

### World
| field | what it is | mentions |
|---|---|---|
| `pos` | scene and x/y, written by `persist()` | 9 |
| `waypoints` | your own links list | 5 |
| `fish`, `fishLog` | the pond | 2, 4 |
| `seenWelcome` | first-visit flag | 2 |

### Today
| field | what it is | mentions |
|---|---|---|
| `planner` | per-day blocks and the Writing Desk's day | 36 |
| `calendar` | Sebastian's calendar: events and reminders. An entry's `reminded` (ms) marks a bell rung, by the in-app sweep or the desktop clock, through `Today.markReminded`. **🎯 (slice C2, 2026-12-20):** `watch` (true, or absent; only on an entry with a start and an end, through `Today.setWatch`), `rung` (`{start?, mid?, end?}`, ms each: which check-ins were asked, through `Today.markRung`; cleared by a move), `checkins` (`[{point, answer, at}]`, your answers in order, through `Today.recordCheckIn`), `kept` (`'kept'`/`'partly'`/`'not'`, the end answer, read by the schedule mirror, `data/schedule-mirror.js`, Growth, since 2026-12-21: derived on every call, never stored). **📍 (C2b):** `where` (a `data/places.js` key you chose, `''` for "anywhere", or absent for the guess from the title; through `Today.setWhere`; kept by a move). Every one is a fact about the day, never a score. Drift itself is **never stored**: it lives in memory in `ui/watch.js` and is gone on reload. | 12 |
| `dailyTasks` | Today's Tasks, newest first; only today's entry is live | 17 |
| `taskStats` | done, streak, best, lastDone (see DESIGN-PRINCIPLES, objective 2) | 7 |
| `paths` | ideas you pick up and walk; no due dates | 14 |
| `ideas` | captured ideas, before they become paths | 12 |

### Library
| field | what it is | mentions |
|---|---|---|
| `personalLibrary` | your books' catalogue rows (the text is elsewhere, §1). A row may carry `sharing` (its copyright verdict) and, **since L6 (2026-12-21)**, `received: {from, on, passOn}` on a book that came in a shared shelf: `passOn` is `'free'` or `'declared'`, so handing it on again asks for your own declaration rather than passing a private copy off as free | 23 |
| `myShelves` | your named shelves | 10 |
| `catalogEdits` | the steward's override layer over catalogue cards | 7 |
| `read` | which books you have finished: `{slug: 'YYYY-MM-DD'}`, the day you pressed ✅ Mark as read. **The only stored part of 📚 To read · 📖 Reading · ✅ Read (L2, 2026-12-21)**: the other two are derived on every call by `data/reading-shelves.js` from `readingPos` and your own notes, never stored. Written only through `Library.setRead` (`systems/library/commands.js`), undoable | 18 |
| `readingPos` | where you are in each book | 13 |
| `bookMarks` | chapter marks by hand | 15 |
| `bookRequests` | books asked for | 4 |
| `reviewQueue` | the Caravan's drafts awaiting review | 17 |

### Records
| field | what it is | mentions |
|---|---|---|
| `notes` | your notes: one list, every room writes here | 46 |
| `noteMeta` | folders and tags, a side-map keyed by note | 16 |
| `noteReach` | 🔒 sealed · 🔎 askable · 🏛 published, per note. Absent means askable | 14 |
| `bookNotes` | margin notes on books | 24 |
| `chatNotes` | autosaved chat notes (autosave protects authorship) | 5 |
| `activityLog` | the short readable log, capped at 60 | 6 |
| `carrying` | the backpack: what is in hand, and therefore what grounds a resident | 28 |
| `inventory` | **vestigial.** Read once by `carryMigrate()`, then emptied. Never written. **Kept past step 2:** `carryMigrate()` needs the catalogue, so it is not a pure numbered migration (§5) | 5 |

### Learning
| field | what it is | mentions |
|---|---|---|
| `courses` | your courses, pinned or authored, with progress | 48 |
| `curriculum` | Learning Tree progress | 11 |
| `myLessons` | lessons you wrote; merged with the built-in curriculum by `allNodes()` | 9 |
| `courseWork` | attempts per module: `{courseId: {moduleIndex: [attempt…]}}` | 3 |
| `courseArtifacts` | what a module asked you to make | 6 |
| `study` | the one lesson you are studying: `{id, since}` | 7 |
| `tutorial` | `started`, `ready`, `graduated`. **The stage is derived, never stored**; `npm test` fails on a fourth field | 10 |
| `temple` | the Eightfold Path reflections | 11 |

### Growth
| field | what it is | mentions |
|---|---|---|
| `badges` | first-time actions earned | 6 |

*Everything else Growth shows is derived (§3).*

### Residents
| field | what it is | mentions |
|---|---|---|
| `aiConnections` | the configured model connections | 9 |
| `agentMemory` | per-resident distilled memory | 10 |
| `standing` | your standing instructions per resident | 8 |
| `messages` | the residents' own messages to you | 10 |
| `butlerLog` | **Sebastian's ledger** (2026-12-19): each thing he did at your word — your words, a summary, and the `revert` record its system command returned. Capped at 200, newest first; an undo is its own entry | new |
| `ttsSettings` | voice engine, voice and rate. `kokoroReady` is never trusted from the save | 27 |

### Research (Inner court)
| field | what it is | mentions |
|---|---|---|
| `hall` | investigations, experiments, dissections, builds | **75** |
| `workshop` | docs and research projects | 30 |
| `grantProjects` | the Grant Desk | 8 |

### Community
| field | what it is | mentions |
|---|---|---|
| `commons` | `received`, `published`, `taken` packets | 13 |
| `grove` | bequests: `plantings` and `seeds` | 19 |
| `missions` | mission state (the gate is on the claim) | 8 |

### Storage service (not a system)
| field | what it is |
|---|---|
| `saveVersion` | **the migration key** (since 2026-12-20). Read from the save AS LOADED, stamped by `migrate()` (§5) |
| `settings` | a bag of keys. **Each key gets an owner:** `carryForwardSparks` → Today, `localBookCap` → Library, `sebPermissions` → Residents (`{remind, note, todo, event, reschedule}`, all false until you say "always"; `cleanPermissions()` in `data/intents.js` makes anything else unstorable), `sebWatch` → Residents (2026-12-20: `{notify, mutedUntil}`, how Sebastian reaches you: Windows notifications off until you turn them on, quiet until the end of a day; `cleanWatch()` in `data/watch.js` makes anything else unstorable), `direction` → Growth (2026-12-20: one sentence, the visitor's own, *where you are going*; read by `trackRecord()` in `data/track-record.js`, written in the track record's room from B2. **The track record itself is NOT a field** — it is derived on every open, and `test/systems/track-record.mjs` fails if `freshData()` grows one), and any new key names its owner in `OWNERS` |

**Two stray reads to resolve in step 1:** `data.profile` (read by
`initNoteAuthor` in `overlays.js`, absent from `freshData()`) and `data.hits`
(read by the Caravan). Either give each an owner and a default, or remove the
read.

---

## 3 · Derived, never stored

These are computed from §2 on every read. Storing any of them would create a
second copy that must agree with the first, which is CLAUDE.md rule 4's exact
shape.

| what | computed by | from |
|---|---|---|
| your walk stage, and the quest | `stageState()`, `data/tutorial.js` | badges, tasks, lessons, the shelf |
| what is waiting today | `theDayItems()`, `data/the-day.js` | calendar, tasks, paths, notes |
| standing in a course, what's missing | `courseStanding()`, `moduleChecklist()`, `data/course-format.js` | courses, courseWork, courseArtifacts |
| the living tree | `data/growth.js` | notes, courses, books, lessons |
| the course tree | `data/course-tree.js` | courses, myLessons, commons |
| the Records index | `gatherRecords()`, `data/records.js` | nearly everything |
| where a book's text is | `storageOf()`, `data/book-storage.js` | the book's own pointer |
| readiness to graduate | `readyChecks()` | courses, notes, tutorial |

**Rule:** a new feature that wants a counter, level or status field must first
show it cannot be derived from what is already saved.

---

## 4 · How information moves

### Writing (target; today only the extracted rooms come close)
```
a press → a handler on window → System.command(args, author)
        → validates against its rules (data/*.js, pure)
        → writes ITS OWN slice of `data`
        → persist()                         ← one per command, not per line
        → (desktop) mirror to the database via a named query
```
- **Authorship is a parameter of the command.** A resident's draft is written
  as the resident's (`byLine`, `isAiNote`) and never read back as the
  visitor's.
- **Nothing writes without a press.** Allowed exceptions are listed in
  CLAUDE.md rule 9 (`sweepReminders`, chat-note autosave, …).

### Reading
Panels call system **queries**. Queries read the slice and the derived
functions in §3. The renderer reads `state` and never mutates it.

### Reaching a model
```
what you carry (Records.carrying)  ──┐
note reach (🔒 never, 🔎 if asked) ──┼→ fitToBudget() in tokens → pathwayBlock()
shelf lookup (metadata only)       ──┤      capped, remainder named
passages (BM25, one book's pages)  ──┘   → the one detected connection (🏠 / ☁ labelled)
```
- A resident may **name** a catalogued book; it may only **quote** one you are
  carrying.
- Sealed notes never reach a model. Askable notes are searched only when the
  question asks for them.

### Leaving the machine
Only as a **file a person deliberately handed over**: a packet (the Commons
Table) or a bequest (the Inheritance Hall). Every shared text carries its
licence and source (`visibility.js`, `sourcing.js`). There is no upload, no
sync and no telemetry. **Tomorrow's sync service changes the transport, not
this rule** (ARCHITECTURE §7).

---

## 5 · Migrations

**Built 2026-12-20 (ROADMAP step 2).** `src/game/services/storage/migrations.js`
holds `MIGRATIONS = [ {to, what, run(data)}, … ]`. Each runs once, for a save
whose version is below its `to`, and the save is stamped afterwards. Migration
2 is the 50 lazy lines that ran in `entities.js` on every boot, moved verbatim
and in order. The load is now:

```js
const loaded = Store.load();
export const data = Object.assign(freshData(), loaded || {});
migrate(data, savedVersion(loaded));        // the LOADED save's number
/* then the fields never trusted from a save (kokoroReady), every boot */
```

**The rules:**
- **Never edit a migration that has shipped.** A change is a new entry with
  the next number; some save in the world was written by every version.
- **The version comes from the save as loaded**, never from `data`: the merge
  would give a save with no number the fresh one, and it would skip its own
  migration. `test/systems/migrations.mjs` holds this with a save that has a
  partial nested slice and no number (a save with no slice at all gets a whole
  one from the merge, so it cannot catch it: the first version of the check
  used one and passed with the bug in).
- **A new visitor takes the same road** (no save means version 1), so there is
  one path and no fallback.
- **`freshData()` declares the whole shape, nested fields included.** The suite
  measures every migrated save against that declaration, never against a
  booted save, because a target built by running the migrations is built by
  the thing under test. (`hall.dissections` was the one nested field only a
  lazy line created; it is declared now.)
- **A save from a newer Pavilion** is left alone and keeps its number.
- Migrations are pure (no imports, no DOM, no `persist()`), so they are tested
  in plain node, and they are the storage service's **migration zone**
  (`MIGRATION_ZONES` in `owners.js`): exempt from the write ratchet, with
  `npm test` failing on a zone drawn anywhere but a storage file or the load.

**Not done, on purpose:**
- `freshData()` assembled from each system's `fresh()` slice: a reshuffle with
  nothing to gain until a system's panels move (step 3).
- **`inventory` stays.** Its lift into `carrying` (`carryMigrate()`) looks books
  up in the catalogue and runs after the title screen, so it is not a pure
  numbered migration. It can become migration 3 if the label is allowed to
  fall back to the slug, or go once no save older than 2026-08-07 is left.
- A deep default-fill per slice in place of the shallow merge: not needed while
  `freshData()` declares every nested field and a numbered migration fills the
  older partial slices. Revisit if a slice grows a third level.

---

## 6 · Decided: the day stays in the save, for now

*Decided 2026-12-19: the steward followed the recommendation below. Revisit
one system at a time once its slice sits behind a front door.*

Today the save (localStorage) is the source of truth for the whole day, and the
database mirrors notes and records for search.

| | keep the save as the source (today) | make PGlite the source on desktop |
|---|---|---|
| web build | works unchanged | **needs the save as a fallback anyway**: the web build has no database |
| size ceiling | ~5 MB per origin; text already lives outside | effectively none |
| two homes for one thing | one source plus one mirror | two sources (desktop vs web), which is rule 4's shape unless the web build is made read-only or dropped |
| risk | low | a large migration of the most important data |

**Recommendation: keep the save as the single source for now.** Make the slice
boundaries real first (ROADMAP steps 1 to 3), because a system that owns its
slice behind a front door can later change *where* that slice is stored
without any caller noticing. That is the moment to decide, one system at a
time, starting with the largest (Records).
