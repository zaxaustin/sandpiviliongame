# Architecture: how the Sand Pavilion is built

*Written 2026-12-19, one of four founding documents, alongside
[DESIGN-PRINCIPLES.md](DESIGN-PRINCIPLES.md) (why),
[DATA-ARCHITECTURE.md](DATA-ARCHITECTURE.md) (where information lives) and
[ROADMAP.md](ROADMAP.md) (in what order).*

**Status: AGREED 2026-12-19, as the target shape. The code is not there yet.**
The steward agreed the nine systems, direct calls between them, and every room
merge in §3 (decisions recorded in §9). Every section says what is true today
and what is intended, and keeps them separate. When this document and the code
disagree about *today*, the code wins and this file is wrong. Fix it in the
same commit. [docs/ARCHITECTURE-BRIEF.md](docs/ARCHITECTURE-BRIEF.md) (2026-08-10)
is the older outside-reviewer brief; this file supersedes its "shape of the
code" section.

---

## 1 · In one paragraph

The Sand Pavilion is **one application, one release, one codebase**: a vanilla
ES-module game front over a real local tool (library, notes, day, courses, AI
residents), shipped as an Electron desktop app plus a web build. Internally it
is divided into **systems**. Each owns a slice of the information, the rules
for changing it, and the panels that show it. Systems sit above a small set of
shared **services** (storage, search, AI, voice, files), which sit above
**local storage**. Remote services are a future sync target and are **never
required**.

---

## 2 · The layers

```
┌──────────────────────────────────────────────────────────────────────┐
│ EXPERIENCE   the walkable world, rooms, panels, residents, the menu │
│              main.js · scenes.js · render.js · places.js · ui/*     │
├──────────────────────────────────────────────────────────────────────┤
│ SYSTEMS      each owns its data, its rules, its commands, its panels│
│   World · Today · Library · Records · Learning · Growth ·           │
│   Residents · Research · Community                                  │
├──────────────────────────────────────────────────────────────────────┤
│ SERVICES     shared by every system; own no visitor data            │
│   storage (save + db bridge) · search (lookup, retrieval, BM25) ·   │
│   AI (provider, grounding, charters) · voice (tts) · files (epub,   │
│   images, bundles) · sync (named only, not built)                   │
├──────────────────────────────────────────────────────────────────────┤
│ LOCAL STORAGE  localStorage save · PGlite/Postgres · book files ·   │
│                MinIO (optional, Docker)                             │
├ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┤
│ REMOTE (tomorrow, optional)  identity · a Commons server ·          │
│                              shared Postgres + object storage       │
└──────────────────────────────────────────────────────────────────────┘
```

**Calls go DOWN only.** Experience calls systems; systems call services and,
through their front doors, other systems; services call storage. A service
never imports a system, and `data/` rules never import UI. **This last one is
already true:** no file in `src/game/data/` imports `ui/`, `entities.js` or
`main.js` (measured 2026-12-19). It becomes an `npm test` guard in ROADMAP
step 1.

---

## 3 · The systems

Nine systems. The list is the steward's 2026-12-19 example, adjusted. Records
is new, because notes are written by almost every other system. Sharing and
permissions are folded into Community, because permission to share is a rule
of the commons, not a system with data of its own. Growth owns almost nothing
on purpose: it is a *view* over everything else.

| System | Serves objective | What it is | Owns (see DATA-ARCHITECTURE) | Court |
|---|---|---|---|---|
| **World** | 1 arrive | the grounds, scenes, walking, the Hearth, the pond, waypoints, the menu as router | position, waypoints, fishing, first-visit flags | Outer |
| **Today** | 1, 3 | the arrival surface and the day: tasks, calendar, planner, reminders, paths, ideas, **Sebastian's command bar** | planner, calendar, dailyTasks, taskStats, paths, ideas | Outer |
| **Library** | 2, 3 | your books: shelves, reader, intake, catalogue, storage, the Caravan | personalLibrary, myShelves, catalogEdits, read, readingPos, bookMarks, bookRequests, reviewQueue | Outer (Caravan and catalogue editing: Inner) |
| **Records** | 2, 3 | everything you wrote and everything in hand: notes, margins, chat notes, the log, the backpack, note reach | notes, noteMeta, noteReach, bookNotes, chatNotes, activityLog, carrying | Outer |
| **Learning** | 2, 3 | courses, the course tree, lessons, the study, the walk (tutorial), the Eightfold Path | courses, curriculum, myLessons, courseWork, courseArtifacts, study, tutorial, temple | Outer |
| **Growth** | 2 | the living tree, the Greenhouse, badges. **Derived on read; it stores nothing it could compute** | badges (only) | Outer |
| **Residents** | 3 | the AI residents, their memory, standing instructions, messages, connections, voice | aiConnections, agentMemory, standing, messages, ttsSettings | Outer |
| **Research** | 3 | the Science Hall, Lab, Bench, Research Desk, Grant Desk | hall, workshop, grantProjects | **Inner** |
| **Community** | 4 | the Commons Table, packets, bequests (Inheritance Hall), missions, receipts | commons, grove, missions | reading: Outer · giving, claiming: Inner |

`saveVersion` and `settings` belong to the **storage service**, not to a
system. `settings` is split into keys, each owned by one system (see
DATA-ARCHITECTURE).

### Every room, assigned

The 29 doors in `data/places.js`. "Merge" means two doors answer the same
question for the visitor, so the streamlining is to make them one, never to
delete what either does. **Every merge below was agreed by the steward on
2026-12-19.** Rooms move only when their ROADMAP step comes up.

**The two distinctions the steward attached to the merges, and they bind every
one:**

> **Merge the interface, not the underlying capabilities.** *"The Library
> browser must still support searching, reading, managing shelves, and viewing
> the catalogue. A simpler door must not mean a less capable room."*

> **Demoting to the Inner court is not deleting.** *"Research, the Caravan,
> catalogue editing, and other advanced tools should remain available to people
> who want them."*

**So every merge step starts by listing what each old room can do, and ends
with a live test proving the merged room still does all of it.** A merge that
loses a capability is a regression, however tidy it looks.

| System | Rooms today (`places.js` key) | Streamlining proposal |
|---|---|---|
| World | hearth, the pond, waypoints | the Hearth becomes **the arrival** (§5) |
| Today | planner (Writing Desk), calendar, plus non-place panels: The Day, Still Open, Upcoming, Stand-up, Paths, Idea capture, Today's Tasks | **merge** The Day, Still Open, Upcoming and the Stand-up into one ☀ Today. The Writing Desk stays the editor |
| Library | yourshelf, intake, index, catalog, review (Caravan Desk), plus the Stacks and Manage Library | **merge** Your Shelf, the Index and the Stacks into one Library browser. The catalogue editor and the Caravan Desk move Inner |
| Records | notes, records (Records Hall), archive (Archive Desk), plus Activity and the backpack | **merge** Notes, the Records Hall and the Archive Desk into one Records room. Activity becomes a tab |
| Learning | learning (Learning Desk), courses (Course Board), tree (Learning Tree), folds (Eightfold Path) | **merge** the Learning Tree into the Course Board's tree: one tree of courses, not two |
| Growth | greenhouse, badges | the Greenhouse is the one growth surface |
| Residents | residents (Residents' Board), computer, plus Connections, Voice, Standing, Prompt inspector | the Residents' Board is dormant: take it off the menu until it does something |
| Research | hall, lab, research, grantdesk | **Merge** into one Research room with four benches, **kept in the Inner court** |
| Community | commons, inheritance, alexandria, missions, requests, notice, coffee | Commons Table: read in Outer, give in Inner. Missions: Inner. Notice Board and the Counter are dormant: off the menu. Requests becomes a Library tab |

If every merge is agreed, the Outer menu goes from **29 doors to about 12**,
and nothing anyone built is lost.

---

## 4 · The rules that make it modular

Without these, the systems above are only folder names.

1. **ONE OWNER PER FIELD.** Every top-level field of the save belongs to exactly
   one system, listed in `DATA-ARCHITECTURE.md` and in code as `OWNERS` in
   [`src/game/systems/owners.js`](src/game/systems/owners.js) (built
   2026-12-19). Only the owner's files write it. Everyone else calls the owner.
   `test/architecture.mjs` counts every write from outside the owner and holds
   the count as a **ratchet**: it may only fall.
   *Today: **151 writes** from outside their owner (the ratchet's own count),
   and `overlays.js` alone calls `persist()` **173 times**. This is the single
   biggest health problem, and `overlays.js`'s size is its symptom.*
2. **EACH SYSTEM HAS ONE FRONT DOOR.** `systems/<name>/index.js` exports the
   commands (verbs that change state, each ending in one `persist()`) and the
   queries (reads). Other systems import only the front door, never its insides.
3. **COMMANDS ARE WHERE RULE 9 LIVES.** A command that writes visitor words
   takes an `author` (`'visitor'` or a resident key). A command that moves the
   visitor is only reachable from a handler bound to a press. One choke point
   per system instead of 151 scattered writes is what makes authorship
   enforceable rather than hoped for.
4. **DERIVED, NEVER STORED.** If it can be computed from what is saved (stage,
   quest, growth, what is waiting today, standing in a course, the records
   index), it is computed on read. Two stores that must agree is rule 4's exact
   shape.
5. **SYSTEMS TALK BY DIRECT CALLS.** When saving a note should also log
   activity and maybe award a badge, the Records command calls
   `Growth.award()` and `Records.log()` itself. **No general event bus**
   (decided 2026-12-19: *"direct call is better for debugging"*). Events hide
   the flow, and a hidden flow is how a silent failure happens (rule 5). A
   stack trace through direct calls shows exactly who caused what. Growth
   needs no events at all, because it is derived on read.
6. **SERVICES OWN NO VISITOR DATA.** The AI service builds context from what
   systems hand it. The storage service saves what systems give it. A service
   that starts keeping its own copy of visitor data has become a system and
   must be named as one.
7. **NO BACKGROUND WORK.** No timers that call a model, no sync, no upload.
   Clock comparisons (reminders) are fine.
8. **ABSENT OR LOCKED, NEVER DEGRADED.** One code path plus a visibility
   check, never two implementations.

---

## 5 · The experience layer

- **`main.js`**: the loop, input, audio and the dispatch from a station to a
  room. Stays small (422 lines).
- **`data/places.js` is the router.** Every room and its one keystroke; the
  menu is derived from it, and `npm test` crosses it with `scenes.js` both
  ways. The `scene` field already answers "which court is this room in?". The
  Inner court is a value there, not a new mechanism.
- **Panels belong to their system:** `systems/<name>/ui/*.js`, each wired
  through one `initX(deps)` call (the seam `ui/daily-tasks.js` established).
  **The first one is `systems/growth/ui/track-record.js`** (2026-12-20): born
  there rather than moved, owned by its path, its one write (`settings.direction`)
  legal without touching the ratchet. `npm test`'s inline-handler guard now scans
  every `systems/*/ui/` file as well as `ui/`, derived from the directory, so
  panels moving here cannot quietly escape the project's oldest guard.
- **The window-export block** (every inline `onclick` must be on `window`)
  stays as one assembled block, because one place must own it. In the target
  it is built from each system's exported handlers rather than hand-listed in
  `overlays.js`.
- **The arrival.** Opening the app lands on one calm surface: where you are,
  what grew, at most three things today, and *the rest when you want it*. It is
  owned by **Today**, drawn in **World**, and fed by queries from Growth,
  Learning and Community. It replaces five overlapping panels and adds nothing.

---

## 6 · The services

| Service | Today's code | Notes |
|---|---|---|
| **storage** | `data/store.js` (`Store`, `persist` via `entities.js`), `electron/db.cjs` (named queries), `data/book-storage.js` | the only code that touches localStorage, the database and the disk |
| **search** | `data/lookup.js` (the one term extractor), `data/retrieval.js` (BM25, `paginate`), `searchNotes` | *"one road to knowledge"*; never a second extractor |
| **AI** | `ai/provider.js` (`detectAI`, `chatOptsFor`, labelling), `data/charter.js`, `data/roles.js`, `pathwayBlock()` in `ui/residents.js` | grounding is assembled from what systems hand it, capped and with the remainder named. Moving `pathwayBlock` out of `ui/` is a ROADMAP step |
| **voice** | `tts.js`, `tts-kokoro.js`, `electron/kokoro*.cjs` | one speaking rate per character |
| **files** | `epub.js`, `image-shrink.js`, bundles, course files (`data/course-format.js`) | import and export formats |
| **sync** | *none* | named so tomorrow has a seam (§7); nothing is built |

---

## 7 · Tomorrow: remote, and how it must attach

"Tomorrow" (identity, a shared Commons, more than one machine) attaches at
**one seam, the sync service**, under four rules:

1. **Remote is a sync target, never a requirement.** The shareable build with
   nothing installed stays a complete Pavilion (a release gate already).
2. **Sync is a press.** Nothing leaves or arrives by itself. A packet is handed
   over; a server only makes the hand-off shorter.
3. **The same SQL on every home.** Postgres locally (PGlite or Docker) and
   Postgres remotely, one schema from `tools/`. No second dialect.
4. **Identity is the honestly hard piece** and is named, not pretended away.
   Until it exists, a packet's author is the name the giver typed, and the
   packet says so.

---

## 8 · Where the code is today (measured 2026-12-19)

| | lines | |
|---|---|---|
| all JS in `src/game/` | ~37,600 | |
| `ui/overlays.js` | **14,691** | 722 functions, 56 imports. Target ≤ 2,500, then only the assembly |
| `ui/course-board.js` | 1,910 | extracted (Learning) |
| `ui/residents.js` | 1,354 | extracted (Residents) |
| `ui/learning-desk.js`, `ui/lesson-tree.js`, `ui/study-table.js` | ~3,100 | extracted (Learning, Library) |
| `data/*.js` | 43 files | pure rules, unit-tested, no UI imports. **The healthiest part of the code** |
| `test/smoke.mjs` | 9,811 | one file. Split per system in ROADMAP |
| live suites | 66 | puppeteer and Electron |

**The gap, in one line:** the bottom layer (pure rules) and the top layer
(places, the extracted panels) are in good shape. The middle layer, systems
that *own* their data, does not exist yet. Everything writes the one `data`
object from everywhere.

### The target folder layout

```
src/game/
  main.js  scenes.js  render.js  palette.js        ← experience shell (stays)
  systems/
    owners.js                                      ← the field → system table
    today/      index.js  rules/  ui/
    library/    index.js  rules/  ui/
    records/    index.js  rules/  ui/
    learning/   index.js  rules/  ui/
    growth/     index.js  rules/  ui/
    residents/  index.js  rules/  ui/
    research/   index.js  rules/  ui/
    community/  index.js  rules/  ui/
    world/      index.js  rules/
  services/     storage/  search/  ai/  voice/  files/
  ui/dom.js  ui/overlays.js                        ← shrinks to the assembly
```

**Front doors come first; files move later.** A system starts as
`systems/<name>/index.js` re-exporting from where the code already is. Writes
are routed through it and guarded, and only then do files physically move, one
per commit. Moving files first would break ~30 `npm test` guards that read
files by name, for no gain. (The Course Board cut taught this: a guard should
hold *"the Board still does this"*, never *"this file contains this"*.)

---

## 9 · Decisions

**Decided by the steward, 2026-12-19:**

1. **The system list:** the nine systems above, as drawn. *"they should be."*
2. **Direct calls between systems, no event bus.** *"direct call is better for
   debugging."*
3. **The room merges:** every merge in §3, yes. Research is kept in the Inner
   court; the Residents' Board, the Notice Board and the Counter go off the menu
   "for now". Bound by the two distinctions quoted in §3.
4. **The day stays in the save for now**, as DATA-ARCHITECTURE §6 recommends.
   Revisit per system once slices are real.

**Still open:**

5. **What "tomorrow" means first:** accounts and an online Commons, phones,
   or other people hosting Pavilions. That decides how much shape the sync
   seam needs before anything is built on it.
