# Bringing `overlays.js` into the modular monolith

*Written 2026-12-20, at the steward's request: "make a plan to tackle the
overlays problem into the Modular monolith model". It binds
[ROADMAP.md](../ROADMAP.md) Phase C to the file it is mostly about.*

**Status: PLANNED — the first slice is tomorrow's work (ROADMAP step 3).**

This **supersedes the "order" table** of
[OVERLAYS-SPLIT-PLAN.md](OVERLAYS-SPLIT-PLAN.md). That plan's *method* —
verbatim moves, `initX(deps)` seams, one region per commit — is kept and
still the method. What changed is *what decides the order and what counts as
done*.

---

## Why a split plan was not enough

> *"Simply moving 400 lines from overlays.js into ui/computer.js makes the
> original file smaller. But it doesn't necessarily make the application more
> maintainable. The new file might still reach into the global save, change
> data owned by other features, and depend on dozens of unrelated functions."*
> (the steward, 2026-12-19)

The old plan split by **room**. Five regions left that way, and they prove
the steward's point: `ui/course-board.js` is now **1,910 lines** (over the
1,400 ceiling the old plan set) and still writes `data.dailyTasks` — a field
Today owns — directly. Smaller files, same tangle.

So the rule here is:

> **A panel leaves `overlays.js` only AFTER its system owns its writes.**
> Commands first, callers routed through them, that system's ratchet at 0 —
> *then* the panels move, verbatim, into `systems/<name>/ui/`.

The order is right because the hard part of the tangle is not the length of
the file. It is **who writes what**. Moving a panel whose writes are already
behind a command is a cut-and-paste; moving one that still writes the save
directly just relocates the tangle.

---

## Where it stands, measured 2026-12-20

| | |
|---|---|
| `ui/overlays.js` | **14,751 lines**, 721 functions, one `Object.assign(window, …)` block at L14596 |
| other `ui/` files | course-board 1,910 · residents 1,354 · learning-desk 1,217 · lesson-tree 1,050 · study-table 846 · daily-tasks 444 · butler-bar · messages · missions · tutorial · tree-* · dom |
| the write ratchet | **145** writes from outside each field's owner (records 37 · research 27 · residents 21 · library 21 · today 19 · world 6 · learning 5 · community 4 · storage 4 · growth 1) |
| systems with commands | **today** (`addEvent`, `addReminder`, `addTask`, `moveEvent`, `batch`, `revert` + queries) and **records** (`addNote`, `revert`) |

### The map by system

Approximate line ranges from the file's own `/* ===` section headers. Each
system's extraction starts by **measuring its exact set from the code**
(checklist part 1) — these ranges are a map for finding things, not a
cutting list.

| system | regions in overlays.js today | ~lines |
|---|---|---|
| **Today** | Calendar (L1217–1620) · Still Open (~3463) · the Writing Desk / planner / sparks (~5840–7100) · Stand-up (~7533) · The Day (~7692) · Upcoming, the Log, Paths (~10250–10440) | ~2,300 |
| **Records** | Records Hall (~1624–2060) · Your Notes (~3700–3900) · Archive / Research Desk (~8353) · Activity Log | ~1,300 |
| **Library** | where books are kept (3030) · shelves, Reader, full text, chapters · the empty-shelf on-ramp (5425) · the Stacks (5674) · demo shelf (7110) · search the whole book (8878) · drop a file (11553) · bundles (11725) · copyright, Steward's Index, Your Library, bulk triage (12900–14590) | ~6,000 |
| **Research** | the Science Hall (8557) · dissecting a book (8783) · the Bench (9170) · the Lab (9283) | ~1,200 |
| **Growth** | the Eightfold reflection ladder (9759) · badges | ~500 |
| **Community** | the Café / Commons Table (10438) · the Inheritance Hall (10832) · Request Board, Grant Desk | ~1,200 |
| **Residents** | the chat stack and dialog (~300–1217) · the neural voice (2062) · Connections, Local AI · standing instructions + prompt inspector (12713) | ~2,000 |
| **the frame — STAYS** | imports · the pause menu · `hideAllOv` / `showOv` · settings · Your Data · save export/import · **the window-export block** · the `initX(deps)` wiring | target ≤ 2,500 |

---

## The method — ROADMAP Phase C's eight parts, applied

For each system, in order, **one commit per part** (the steward's five rules):

1. **Measure.** List its functions and every capability its rooms have today,
   from the code. A capability not on the list is one about to be lost.
2. **Commands and queries** in `systems/<name>/commands.js` (and
   `queries.js` if it grows), store injected by getters (`getData`,
   never `data` — the circular-import lesson of step 3a). Every write returns
   `{ok, id, entry, revert}`.
3. **Route the writes.** Every caller in every file goes through the command.
   That system's ratchet reaches **0**; lock it with
   `node test/architecture.mjs --lower`.
4. **Move the panels, verbatim**, into `systems/<name>/ui/<panel>.js`. Not one
   character rewritten. Outward calls become shims filled by one
   `init<Name>UI(deps)` from `overlays.js`.
5. **Wire** through that one init call. Nothing in `systems/` imports
   `ui/overlays.js` — ever.
6. **Re-list the window handlers** in the export block (it stays in
   overlays.js permanently; `npm test` checks the join both ways).
7. **Look at it**: `npm test`, the live suites for that system, the morning
   walk (`dogfood-walk.mjs`), and screenshots read.
8. **Commit**, then the next part.

**Never in the same commit:** moving code, changing its behaviour, and
changing a save format. A redesign (the ☀ Today merge, the one Records room)
comes *after* its extraction, in its own commits.

### The three shared things

1. **The window-export block** stays in `overlays.js`, permanently. Moved
   panels export their handlers; overlays imports and re-lists them.
2. **`hideAllOv()`** is derived; a moved panel's overlay id is found the same
   way, so nothing to maintain.
3. **Calls between systems go through front doors.** A moved Today panel that
   writes a note calls `Records.addNote` via `systems/records/index.js` —
   never a function in another system's `ui/`, never `overlays.js`.

### New guards — each broken on purpose before it is trusted

| guard | what it holds | lands with |
|---|---|---|
| **the door ratchet** (deferred from step 1½) | imports into `systems/*/ui/` from another system's internals instead of its `index.js` — counted, may only fall | the first panel move |
| **the size ratchet** | `overlays.js` line count may only fall (baseline in `architecture-baseline.json`, `--lower` to lock) | the first panel move |
| **no file over 1,400** in `ui/` or `systems/*/ui/` | as a ratchet too: `course-board.js` (1,910) is grandfathered and must shrink when Learning extracts | step 6 |
| **the Computer-command check** reads all of `ui/` and `systems/*/ui/` | instead of `overlays.js` by name (the known break the old plan named) | when the terminal moves (Records) |

---

## The order — the ROADMAP's, with the reason for each

| # | system | ROADMAP | why here |
|---|---|---|---|
| **1** | **Today** | step 3 | The steward lives in it daily now; Sebastian already writes through its commands; its ratchet is only 19. The calendar region is first, because `sebastian-calendar.mjs`, `today-commands.mjs` and the morning walk already prove it end to end. Then Paths and the Log (`ideas`), Still Open, Stand-up, The Day, the Writing Desk. **Then** the ☀ Today merge. |
| 2 | **Records** | step 5 | The largest ratchet (37) and rule 9 guard B wants one choke point for authorship. Merge Notes, Records Hall and the Archive Desk *after* the move. |
| 3 | **Learning + Growth** | step 6 | `course-board.js` gets its commands and drops under 1,400; the Learning Tree merges into the course tree. |
| 4 | **Library** | step 7 | The biggest (~6,000) and most entangled. Done once the pattern is boring. |
| 5 | **Research** | step 8 | Moves into the Inner court as one Research room. |
| 6 | **Community** | step 9 | With the commons work. |
| 7 | **Residents** | step 10 | `pathwayBlock()` and grounding move to `services/ai/`. Last, because every room calls them. |

**Done when:** `overlays.js` ≤ 2,500 lines and holds only the frame; nothing
in `ui/` or `systems/*/ui/` over 1,400; the write ratchet at **0**.

## The pace — kept from the old plan, because it is the part that worked

> **One region per session that touches `overlays.js` at all, named in
> advance.** Not before a release, not in the middle of a red suite — and not
> deferred to a quiet week that never comes.

Each session's region is named in MAINTAINING.md "What's next". The steward's
daily use comes first: a `feedback/` file with real friction outranks the
next region (CLAUDE.md, orientation 2½).

## The golden master — how a move is proved to be only a move (2026-12-21)

`test/live/panel-snapshots.mjs` opens every panel on one fixed save at one
frozen moment and compares each panel's HTML with `test/snapshots/panels.json`
(78 doors; built by an agent in a worktree, reviewed and merged by the lead).

1. `npm run build:beta`, with `npm run preview` running (:4173).
2. `node test/live/panel-snapshots.mjs`. **After a verbatim move it must say
   "every panel identical".** Any difference stops the move.
3. `--record` only for a change to what a panel shows that was **meant**, in
   its own commit that says so, **before** any move in the same area, so the
   move itself compares clean.
4. Skips are part of the master: a door that starts throwing is a difference.

Proved red on purpose: a changed button label named the panel and the line;
a renamed export block refused to run; a doctored master named both doors.

## Where it stands — update this each session

| date | `overlays.js` | write ratchet | moved / owned that session |
|---|---|---|---|
| 2026-12-19 | 14,715 | 151 → 145 | Today + Records commands; four doors routed |
| 2026-12-20 | 14,751 | 145 | — (the plan; the morning walk) |
| 2026-12-21 | 14,613 | 145 → 144 | **P1, Sebastian's Calendar → `systems/today/ui/calendar.js`** (193 lines, verbatim, by script). Writes first: `Today.removeEvent` (Remove gets an Undo) and `Today.setRemind`. Golden master identical (78 doors). Done by the lead, not an agent: the first move under the ownership rule sets the shape the rest copy. **What the move taught:** the golden master proves the HTML, not the wiring. `overlays.js` still called `renderCalendar()` in two hand-offs; the build and `npm test` passed, four live suites threw. `npm test` now scans `overlays.js` for names that live in another ui module and are not imported, and on its first run it found an older one (`DRAFT_SYS`, left behind by the Learning Tree's move on 2026-08-04). |
