# Roadmap: the agreed order of architectural and product work

*Written 2026-12-19, one of four founding documents, alongside
[DESIGN-PRINCIPLES.md](DESIGN-PRINCIPLES.md) (why),
[ARCHITECTURE.md](ARCHITECTURE.md) (the shape) and
[DATA-ARCHITECTURE.md](DATA-ARCHITECTURE.md) (the information).*

**Status: AGREED 2026-12-19** (*"we will follow your ideas"*). This is the
order. A step may be re-ordered only by changing this file in the same
commit that does it. MAINTAINING.md's "What's next" points here rather than
keeping its own list. [plans/INDEX.md](plans/INDEX.md) remains the status of
every individual plan.

---

## The approach

> *"Streamline what we currently have to fit these four objectives, but also
> change the code base in a way that would be streamlined and easy and fixed to
> support long-term health."* (the steward, 2026-12-19)

1. **No rewrite.** Every step leaves a working, shippable Pavilion with
   `npm test` and the live suites green.
2. **Structure before features, but only just.** Phase 1 builds the
   foundation, and then each product feature is built *on* the new structure as
   its first customer, so the foundation is proven by use rather than admired.
3. **Streamlining is merging and demoting, never deleting.** A room that serves
   none of the four objectives moves to the Inner court.
4. **Ratchets, not big bangs.** A guard records today's number of violations
   and fails if it ever goes *up*. Each step drives its own numbers to zero.
5. **One step per branch, and one pull request on GitHub,** merged only when
   green and looked at (CLAUDE.md rules 2 and 3).

---

## Phase 0 · Agree the foundation ✅ *done 2026-12-19*

- [x] The steward decided every open question:
  - the system list: **the nine, as drawn** (ARCHITECTURE §9)
  - **direct calls, no event bus**, for debugging (ARCHITECTURE §4.5)
  - **every room merge, yes**, with Research kept Inner and the dormant boards
    off the menu "for now". Bound by: *merge the interface, not the
    capabilities* and *demoting is not deleting* (ARCHITECTURE §3)
  - **the badges and the streak stay**, for momentum; the streak may be paused
    if it causes bugs (DESIGN-PRINCIPLES, objective 2)
  - **the day stays in the save** for now (DATA-ARCHITECTURE §6)
  - **[SEBASTIAN-AT-A-WORD](plans/SEBASTIAN-AT-A-WORD.md) approved**, as long as
    it follows the Eightfold Path (its §0 maps each fold to the build)
- [x] Each answer is marked in the document it belongs to.

---

## Phase 1 · The foundation (no visible change to the visitor)

### Step 1 · Owners and the guards that hold them
- `src/game/systems/owners.js`: every save field → its system, exactly as in
  DATA-ARCHITECTURE §2. Plus `settings` keys.
- `npm test` guards, each **broken on purpose** before it is trusted:
  - every field in `freshData()` has exactly one owner, and every owner names
    a real field (derived both ways; rule 4)
  - **the write ratchet:** writes to each field from outside its owner's files
    are counted, the count is stored in the test, and the test fails if any
    count rises. Starting total: about 163
  - **the layer guard:** `data/` never imports `ui/`, `entities.js` or
    `main.js` (true today; it must stay true)
- Resolve `data.profile` and `data.hits` (DATA-ARCHITECTURE §2).

**Done when:** the guards are red on a planted violation and green on the tree,
and the ratchet numbers are printed by `npm test`.

### Step 2 · The storage service and real migrations
- `saveVersion` becomes the migration key; the ~30 lazy lines become
  migration 2, verbatim (DATA-ARCHITECTURE §5).
- `freshData()` is assembled from each system's `fresh()` slice.
- Delete the vestigial `inventory` field after its one migration has run.
- `test/live/preflight.mjs` gains the oldest real save we have.

**Done when:** an August save, a September save and an empty save all load to
the same shape, proven live.

### Step 3 · The first system end to end: TODAY, and the arrival (objective 1)
- `systems/today/index.js`: commands and queries for planner, calendar,
  dailyTasks, taskStats, paths and ideas. The write ratchet reaches **0** for
  those six fields.
- Move their panels out of `overlays.js` into `systems/today/ui/`: the
  calendar, The Day, Still Open, Upcoming, Stand-up, Paths, Idea capture. Today's
  Tasks moves from `ui/daily-tasks.js`.
- **Merge** The Day, Still Open, Upcoming and the Stand-up into one ☀ Today
  (if agreed in Phase 0). This is the arrival surface: capped, passive, the
  rest named.
- The Today guards move from `smoke.mjs` into `test/systems/today.test.mjs`,
  the pattern for splitting the 9,811-line smoke file.

**Done when:** opening the app lands on one calm surface (screenshot it),
`overlays.js` is about 1,500 lines lighter, and the live suites for the day are
green.

---

## Phase 2 · The four objectives, each built on its system

### Step 4 · Sebastian at a word *(objective 3; approved, on the Eightfold condition)*
The command bar as **Today's first customer**: every action it takes is a Today
or Records command, so standing permissions and Undo sit at one choke point.
Reminders that fire while a panel is open; desktop notifications.
→ [plans/SEBASTIAN-AT-A-WORD.md](plans/SEBASTIAN-AT-A-WORD.md)

### Step 5 · Records (objectives 2, 3)
- `systems/records/`: notes, noteMeta, noteReach, bookNotes, chatNotes,
  activityLog, carrying. Every room that writes a note calls
  `Records.writeNote(…, author)`. This is the largest single reduction of the
  ratchet, and **rule 9 guard B gets a single choke point.**
- **Merge** Notes, the Records Hall and the Archive Desk into one Records room.

### Step 6 · Learning and Growth: one tree (objective 2)
- `systems/learning/` and `systems/growth/` front doors. The course-board,
  learning-desk, lesson-tree and study-table modules move under Learning.
- **Merge** the Learning Tree into the course tree. The Greenhouse is the one
  place growth is shown, and every leaf links to what made it.
- Apply the steward's decision on click-badges and the streak.

### Step 7 · Library, and the welcome packet (objectives 1, 2)
- `systems/library/`; **merge** Your Shelf, the Index and the Stacks into one
  browser; Requests becomes a tab.
- [THE-WELCOME-PACKET](plans/THE-WELCOME-PACKET.md): a first armful of books
  for finishing the walk (the hook waits in `tutorialStart()`).

### Step 8 · The Inner court door (streamlining)
- THE-THREE-COURTS step 3: the gate (authored a course; reuse
  `requirementMet()`) and one place for demoted rooms to live.
- Move to Inner, one per commit: Research (Science Hall, Lab, Research Desk,
  Grant Desk, as one Research room), the catalogue editor and Steward's Index,
  the Caravan Desk, Missions, giving at the Commons Table, the Docker
  disclosure. Take the dormant boards (Notice, Residents', the Counter) off the
  menu.

**Done when:** the Outer menu has about 12 doors, and a person who has never
seen the Pavilion is watched through their first hour (THE-THREE-COURTS step 5).

### Step 9 · A commons that moves (objective 4)
- `systems/community/`.
- Course packets carry the **whole course**, not titles only
  (RICH-COURSE-IMPORT phase D).
- **Receipts:** a thank-you travels back to the giver; standing is what you
  gave and what it was used for (CREDIT-AND-COMMONS S1). No counts, no ranks.
- **One real hand-off** between two real people, watched.

### Step 10 · Residents and the AI service
- `pathwayBlock()` and the grounding chain move from `ui/residents.js` to
  `services/ai/`. `systems/residents/` owns connections, memory, standing,
  messages and voice.
- `overlays.js` is now the assembly only: the window-export block, `hideAllOv`
  and `initX` wiring. **Target: ≤ 2,500 lines.**

---

## Phase 3 · After the structure holds

In rough order, each needing its own go-ahead:

1. **The sit** (THE-THREE-TIERS): a sitting practice that keeps a record, so
   the Inner gate's wording is true.
2. **The quest surface**: the path to graduation, rendered from what is
   derived.
3. **The website's front door** (THE-PAVILION-ONLINE): once steps 4 to 9 give
   people a reason to join.
4. **Where the day lives** (DATA-ARCHITECTURE §6), decided per system.
5. **The sync seam and identity** (ARCHITECTURE §7), shaped by what "tomorrow"
   turns out to mean.
6. **Voice in** for Sebastian.

---

## The health track, alongside every step

| what | today | the move | done when |
|---|---|---|---|
| `ui/overlays.js` | 14,691 lines | shrinks as each system leaves (steps 3, 5–8, 10) | ≤ 2,500, assembly only |
| `test/smoke.mjs` | 9,811 lines, one file | each system's guards move to `test/systems/<name>.test.mjs` with it; `npm test` runs them all | smoke holds only cross-system guards |
| `MAINTAINING.md` | 2,816 lines | trim to a handoff of about 400 lines; history moves to `archive/` | a new session can read it in one sitting |
| `plans/` | ~68 open | move parked plans to `plans/parked/` (below) | INDEX lists only live plans |
| releases | last installer 0.1.0-beta.7.2 (2026-08-19) | cut a beta after step 3 and after step 8 (`npm run build:beta` + both artifact suites) | the September work and the new arrival reach testers |

### Parked (good ideas that need people in the Pavilion first)
OPEN-COMMONS, AGENT-EMBODIMENT, LIVING-VILLAGE, CAPTURE-PATHWAYS, PHONE-APPS,
CHARACTER-CUSTOMIZATION, READING-ROOM, CYBERSECURITY. Parked plans are kept
whole and can be un-parked by moving the file back.

---

## Definition of done for every step

1. `npm test` green, with any new guard proven by breaking it on purpose.
2. The live suites that touch the step are green, plus a screenshot looked at.
3. The ratchet numbers went down, never up.
4. The four documents still describe the code: change them in the same commit.
5. MAINTAINING.md "What's next", the day's `archive/dev-log-*.txt`, and
   MANUAL.md / PROTOCOLS.md if a visitor sees the change.
6. A branch and a pull request on GitHub, merged when green.
