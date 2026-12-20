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

### Splitting files is not building systems

> *"Simply moving 400 lines from overlays.js into ui/computer.js makes the
> original file smaller. But it doesn't necessarily make the application more
> maintainable. The new file might still reach into the global save, change
> data owned by other features, and depend on dozens of unrelated functions."*
> (the steward, 2026-12-19)

So the older [OVERLAYS-SPLIT-PLAN](plans/OVERLAYS-SPLIT-PLAN.md) is **adapted to
this roadmap, not followed on its own.** A panel leaves `overlays.js` only as
part of its system's extraction (Phase C below), and it leaves asking its
system to write, not writing the save itself.

### The steward's five rules for not breaking the Pavilion

1. **Keep existing behaviour first.** Move code verbatim wherever possible.
   Never redesign an interface, change a save format and reorganise logic in
   the same move.
2. **Keep the old entry points working.** `main.js` keeps opening rooms through
   the existing routing until the system's own interface is ready.
3. **Never move everything in one commit.** One extraction per commit. If a test
   fails, stop and fix that extraction before continuing.
4. **Test actual visitor behaviour.** `npm test` is necessary, not sufficient.
   Open the real Pavilion: the affected room, its buttons, save behaviour,
   navigation, console errors.
5. **Keep a working branch.** Every completed step is independently reversible.
   Never experiment on the only working version.

### The three phases of the structural work

- **Phase A · safety before moving panels** = step 1. Make the tangle
  *visible and unable to grow* before trying to remove it.
- **Phase B · the front doors** = step 1½. Nine `systems/<name>/index.js` files
  that at first only re-export existing functions. The point is to establish
  where future calls must go.
- **Phase C · one system at a time** = steps 3 and 5 to 10. Each follows the
  same eight-part checklist:
  1. identify its functions and dependencies, from the code (never from a
     guess), and list every capability its rooms have today;
  2. create its command and query interface (`commands.js`, `queries.js`);
  3. route its writes through that interface, so its ratchet numbers reach 0;
  4. move its panels into `systems/<name>/ui/`, verbatim;
  5. wire it through one `initX(deps)` call;
  6. reconnect its window handlers through the existing export block;
  7. run `npm test`, the live suites, and look at it in the real Pavilion;
  8. commit the completed extraction, then the next one.

  The exact module names come from the code, not from this document. For
  example, Records might become `index.js`, `commands.js`, `queries.js` and
  `ui/notes.js`, `ui/records-room.js`, `ui/archive.js`.

  **How this empties `overlays.js`** — the map by system, the new guards (a
  door ratchet, a size ratchet, a 1,400-line ceiling) and the order — is
  [plans/OVERLAYS-INTO-THE-MONOLITH.md](plans/OVERLAYS-INTO-THE-MONOLITH.md)
  (2026-12-20). Its one rule: **a panel leaves only after its system owns its
  writes.**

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

### Step 1 · Owners and the guards that hold them (Phase A) ✅ *done 2026-12-19*
- [x] [`src/game/systems/owners.js`](src/game/systems/owners.js): the nine
  systems, all **49 save fields** with one owner each, the **5 `settings`
  keys** with theirs, which files belong to which system today, and the
  migration zone the storage service may write from.
- [x] [`test/architecture.mjs`](test/architecture.mjs), run by `npm test`:
  - **A** every save field has exactly one owner, and every owner names a real
    field (derived from `freshData()`, both directions)
  - **B** every `data.settings` key has an owner (both directions)
  - **C** every `data.<field>` the code mentions is a real field
  - **D THE WRITE RATCHET**: writes from outside each field's owner are
    counted against [`test/architecture-baseline.json`](test/architecture-baseline.json)
    and may only fall. `node test/architecture.mjs --lower` locks in a fall;
    no flag can write a rise. **Measured: 151** (records 39 · research 27 ·
    today 23 · residents 21 · library 21 · world 6 · learning 5 · community 4
    · storage 4 · growth 1). The "about 163" estimated earlier used a looser
    count; 151 is the guard's own number.
  - **E** `data/` imports only from `data/`; `owners.js` imports nothing
- [x] **Broken on purpose:** [`test/sabotage/architecture.mjs`](test/sabotage/architecture.mjs),
  14 planted violations each caught for the right reason, plus 2 legal changes
  that must stay green (a write inside a comment; an owner writing its own
  field). 16 of 16.
- [x] `data.hits` was a local variable shadowing the save; renamed to `found`.
  `data.profile` is listed in `NOT_YET_IN_SAVE`: it may be read, never written,
  until signing in exists.
- [x] No visible change: `npm run build:beta`, then `preflight` and `every-room`
  are green against the real build.

**The ratchet's known blind spot, stated so the number is not mistaken for the
whole truth:** it counts *direct* writes. A write through an alias
(`const st = data.taskStats; st.done++`) or through a call result is invisible.
Phase C closes that, because once a system owns its slice behind a front door,
nothing outside it holds the object at all.

### The order changed, 2026-12-19: real use sooner, no structure skipped

The steward wants to **live in the Pavilion daily** and let that use steer the
work (*"a positive loop"*), with a companion useful *"even with a terrible local
model"*. Sebastian's first five commands are deterministic and need no model at
all, so they can come early, **as long as they go through system commands**.
So the order of Phase 1 and step 4 is now:

1. ~~Step 1~~ ✅ → **1½** front doors → **3a** just the Today and Records
   commands Sebastian needs (`addReminder`, `addTask`, `addNote`, `plan()`),
   each returning its own undo → **4** Sebastian slice 1 → **the positive
   loop** (friction capture, a personal build lived in for a week) → **2**
   migrations → **3b** the rest of Today, its panels and the ☀ Today merge →
   step 5 onward, unchanged.

Nothing in the structural steps is dropped; Sebastian simply becomes the first
customer of the commands earlier, which is what step 4 always said he was.

### Step 1½ · The nine front doors (Phase B) ✅ *done 2026-12-19*
- [x] `src/game/systems/<name>/index.js` for all nine. Each **re-exports** the
  pure `data/` modules of its own system and derives `OWNS` / `OWNS_SETTINGS`
  from `owners.js`. Research's door is empty on purpose (every research write
  is still in `overlays.js`; step 8 fills it). `data/starter-courses.js` stays
  out of Learning's door: it uses Vite's `import.meta.glob`.
- [x] A file inside `systems/<name>/` belongs to that system **by its path**
  (derived in `test/architecture.mjs`, never listed).
- [x] **Check F**: every system has a door; a door re-exports only its own
  system's files; it loads in plain node (no DOM, no `ui/`); and **no name is
  lost**, since `export *` silently drops a name two modules both export.
- [x] Broken on purpose: 6 new sabotage cases, 22 of 22 behave.
- [ ] **Deferred to Phase C, stated:** the second ratchet (imports that bypass
  a door). Nothing imports through the doors yet, so today it would only count
  every existing import; it starts meaning something when the first system
  moves its callers onto its door (step 3a).
- No code moved and nothing visible changed: the app does not import the doors
  yet, so the shipped bundle is byte-for-byte the same code.

### Step 3a · Today and Records: the first commands ✅ *done 2026-12-19*
- [x] `systems/today/commands.js`: `addEvent`, `addReminder`, `addTask` (a
  to-do spark on a day's planner), `ensureDay`, `batch`, the `plan()` query
  (capped, remainder named) and `revert`. `systems/records/commands.js`:
  `addNote` (with its author, via `byLine`), `newNoteId`, `revert`.
- [x] **Every write returns its own undo**; `revert` removes exactly that
  entry, and if it was changed by hand since, it changes nothing and returns
  both versions (a conflict). `test/systems/commands.mjs`, run by `npm test`,
  27 checks on a fake store; `test/sabotage/commands.mjs`, 6 of 6.
- [x] **Four old doors now write through them, behaviour unchanged:** the
  calendar form, Your Notes, the Writing Desk's new note, and Sebastian's
  "📋 Send this plan to today". Ratchet **151 → 145** (calendar 4→1, notes
  11→9, planner 7→6). Proven in the real build by `test/live/today-commands.mjs`.
- [x] **What the live suite caught that the fake store could not:** the
  commands were first wired with `data` itself, but `overlays.js` runs that
  line while `entities.js` is still loading (they import each other), so in the
  bundle `data` was undefined and the calendar's Add button threw. They take
  getters now (`getData`, `defaultBlocks`).
- ⚠ **Known wart, kept on purpose (keep behaviour):** in "Send this plan to
  today", a preamble line like "Here is a plan for today:" also becomes a
  to-do. It was true before; fix it in the bar slice with its own test.

### Step 2 · The storage service and real migrations ✅ *(2026-12-20)*
- ✅ `saveVersion` is the migration key. The lazy lines (50 of them, not 30)
  are **migration 2**, moved verbatim into
  `src/game/services/storage/migrations.js`, the storage service's first file,
  owned by its path. **The version is read from the save as loaded**, never
  from the merged object: `Object.assign(freshData(), loaded)` would hand a
  save too old to carry a number the fresh one, and it would skip the
  migration written for it. The Kokoro lines stayed in the load, because they
  must run on every boot, not once.
- ✅ `test/systems/migrations.mjs` (in `npm test`, 147 checks) runs **the real
  load lines** of entities.js against five saves: a new visitor, July
  (beta.1), August, **the steward's own save as its field list** (read from a
  copy of the app's Local Storage, keys and types only), and beta.8. All
  reach version 2 in `freshData()`'s declared shape, lose nothing, and a
  second start changes nothing. Nine breakages in
  `test/sabotage/migrations.mjs`, each failing for the right reason.
- ✅ `test/live/preflight.mjs`: the July save comes back stamped and shaped in
  the built app. Broken on purpose: a build without the `migrate()` call fails it.
- ⏸ **Not done, on purpose:** `freshData()` assembled from each system's
  `fresh()` slice (a reshuffle with nothing to gain until a system's panels
  move; the suite measures against the declaration however it is assembled);
  deleting `inventory` (`carryMigrate()` needs the catalogue and runs after the
  title screen, so it is not a pure numbered migration: DATA-ARCHITECTURE §5).

**Done when:** an August save, a September save and an empty save all load to
the same shape, proven live. **Done:** pure suite on five shapes, and live in
preflight.

### Step 3 · The first system end to end: TODAY, and the arrival (objective 1)
- `systems/today/index.js`: commands and queries for planner, calendar,
  dailyTasks, taskStats, paths and ideas. The write ratchet reaches **0** for
  those six fields.
- Move their panels out of `overlays.js` into `systems/today/ui/`: the
  calendar, The Day, Still Open, Upcoming, Stand-up, Paths, Idea capture. Today's
  Tasks moves from `ui/daily-tasks.js`.
- **Merge** The Day, Still Open, Upcoming and the Stand-up into one ☀ Today
  (agreed). This is the arrival surface: capped, passive, the rest named.
  **First the extraction, verbatim, in its own commits; then the merge** (rule
  1 above: never move and redesign at once).
- The Today guards move from `smoke.mjs` into `test/systems/today.test.mjs`,
  the pattern for splitting the 9,811-line smoke file.

**Done when:** opening the app lands on one calm surface (screenshot it),
`overlays.js` is about 1,500 lines lighter, and the live suites for the day are
green.

---

## Phase 2 · The four objectives, each built on its system

### Step 4 · Sebastian at a word *(objective 3; approved — the Eightfold Path as a spirit he keeps, not a rule)*
The command bar as **Today's first customer**: every action it takes is a Today
or Records command, so standing permissions and Undo sit at one choke point.
Reminders that fire while a panel is open. Slice 1 is the five commands, the
ledger with real undo, and narrow permissions; desktop notifications are slice 2.
→ [plans/SEBASTIAN-AT-A-WORD.md](plans/SEBASTIAN-AT-A-WORD.md)

**Slice 1 ✅ built 2026-12-19, with no model in the save:**
- [x] `data/intents.js` (pure): `parseIntent` → readings for open / today /
  note / todo / remind / ask, plus `fix:` friction notes; `parseWhen`;
  `parseScheduleTime` moved here (one definition); `GRANTABLE` and
  `cleanPermissions` (publish, delete, move and "all" cannot be stored).
  `test/systems/intents.mjs`: 35 real phrasings, 160 checks, in `npm test`.
- [x] `ui/butler-bar.js`: ` or 🎩 opens it over any panel without touching
  `state.ui`; live preview; ambiguous phrases offer every reading; a card
  before any write unless that ONE kind is permitted; "Done" only after the
  command succeeded.
- [x] **The ledger** (`data.butlerLog`, owned by Residents, capped at 200):
  each entry keeps your words and the command's `revert`; Undo is its own
  entry; a hand edit since shows both versions ([Keep it] / [Remove it
  anyway] via `revert(r, {force})`).
- [x] **Permissions** (`settings.sebPermissions`): one kind each, all off,
  "Ask me first" revokes.
- [x] `sweepReminders()` runs before the panel check in `main.js`, so a
  reminder reaches you while a panel is open.
- [x] `test/live/butler-bar.mjs`: 40 checks, no AI connection, green three
  runs in a row. Broken on purpose: a bar that writes without the card fails
  it ("Enter shows a card" / "the card has written nothing").
- [x] The bare-identifier guard in `smoke.mjs` learned `import * as X`.
- Deferred to slice 2: desktop notifications, `find`, voice, redo of an undo,
  and the plan-preamble wart from step 3a.

**Slice 2 ✅ built 2026-12-19/20: Sebastian and the calendar** (the steward:
*"managing a schedule … staying on topic … something I need to immediately
fix"*). Still no model.
- [x] Intents: `event` (block / schedule / book, with ranges like "2-4pm",
  "11-1pm", "9 to 11" and lengths like "for an hour"), `reschedule` (move to a
  time or day, or "back 30 minutes"), `now`, `free`. An undated phrase lands
  on the day the calendar is showing. 53 phrasings, 235 checks.
- [x] Today commands: `moveEvent` (keeps the length; undo restores the entry
  exactly), and read-only `now()`, `freeSlots()`, `upcomingEvents()`.
  Matching a typed name is ONE function, `matchEvents` in `data/intents.js`.
- [x] **The now strip** under the HUD: what you're on, until when, what's
  next. Passive: no popup, no chime, absent when nothing timed is left.
- [x] The day view: ▶ now, the free stretches, **🎩 Tell Sebastian**.
- [x] Permissions gain `event` and `reschedule`, one kind each.
- [x] The step-3a wart is fixed: a preamble or a bold heading in Sebastian's
  plan is no longer a to-do.
- [x] `test/live/sebastian-calendar.mjs` (24 checks, the page clock pinned so
  it means the same at any hour). Broken on purpose: a bar that forgets which
  day the calendar shows fails it three ways.
- [x] **Desktop notifications ✅ 2026-12-20 (handoff slice C1):** the bells you
  set reach you as Windows notifications with the Pavilion minimized. The
  main process keeps the time (`electron/watch.cjs`; the game loop stops when
  the window is minimized), the renderer hands it only your bells
  (`data/watch.js`, `ui/watch.js`). Off by default, *Quiet for today*, one
  decider (the in-app sweep never rings a bell the clock will). **"He asks; he
  doesn't watch"** is now in DESIGN-PRINCIPLES objective 1. Tests:
  `test/systems/watch.mjs` (27), `test/live/sebastian-watch.mjs`, and
  `test/live/watch.cjs`, which **proves a reminder reaches you minimized**.
- [x] **🎯 Check-ins ✅ 2026-12-20 (handoff slice C2a):** *keep me on it* on
  any block with an end. Sebastian asks at the start, halfway (≥45 min) and the
  end, only the latest point due, and only within the hour. Every answer is a
  press (*On it · Still on it · Back to it · Change the plan · Quiet for today*,
  then *Kept it · Partly · Not today*), kept on the entry by
  `Today.recordCheckIn` with an exact Undo. The end answer is `kept`, a fact
  for the schedule mirror (B3), never a grade. A 🎯 block's start check-in
  supersedes its bell. The desktop clock carries check-ins as notifications
  and **holds them while the machine is idle ≥5 min** (one number,
  `powerMonitor.getSystemIdleTime()`; never what you were doing). Tests:
  `test/systems/watch.mjs` (52), `commands.mjs` (73),
  `test/sabotage/watch.mjs` (11 breakages), `sebastian-watch.mjs` §8–13, and
  the morning walk answers one by mouse.
- [x] **📍 Where, and drift ✅ 2026-12-20 (handoff slice C2b):** a 🎯 block
  names a room (guessed from the title by EXACT words, labelled a guess,
  changed in one choice, or *Anywhere*). Ten minutes with another room's panel
  open puts *you are away from …* and **Back to it** in the now strip. No
  popup, no chime, not saved; his calendar, his bar, dialogs and the title
  screen count as neither here nor away. Which panel a place opens is now
  `ov` in `data/places.js`, measured in the built app and held both ways
  (`npm test` that it exists; `every-room.mjs` that the door opens it). "…
  and keep me on it", "keep me on writing" and "stop checking in" are said in
  the bar; marking an existing block is never grantable. Tests:
  `intents.mjs` (256), `commands.mjs` (83), `watch.mjs` (107),
  `test/sabotage/watch.mjs` (19 breakages), `sebastian-watch.mjs` §14.
- Next for the schedule: R (cut 0.1.0-beta.8.1 for the steward), C3 (tray),
  C4 (hotkey), then `.ics` export to the phone's calendar.

**The morning walk ✅ 2026-12-20** — `test/live/dogfood-walk.mjs` goes by
MOUSE, the way a person does, and photographs each step. Its first run found
five places a person gets lost, all fixed the same day: 📅 Calendar and 🎩
Sebastian are in the menu's *Your day*; Esc closes the bar wherever the focus
went (it opened the menu *under* it); a time with no verb ("call mum at 4pm
for an hour") offers an entry, a reminder, or asking; the calendar opens on
today; the empty bar shows clickable examples. Broken on purpose: no 🎩 →
fails at step 1.

## Stage 1 — make your personal Pavilion dependable *(2026-12-21)*

The steward, after taking advice on what the project is for:

> *"stop treating the Sand Pavilion primarily as a game you're developing and
> start treating it as a product you're preparing to release."*

Stage 1 is the steward's own Pavilion, dependable enough to live in. In their
order, each its own branch (today's record: `archive/dev-log-2026-12-21.txt`):

1. **Read the newest `feedback/` file.** *None exported yet, 2026-12-21.*
2. ✅ **The schedule mirror and "how's my week?"** in Sebastian (B3). *Built
   2026-12-21: `data/schedule-mirror.js` (Growth, pure, 56 checks), the room's
   This week, and the `week` intent answered in the bar with no model.*
3. ✅ **The next honest step → Today's Tasks** (B4). *Built 2026-12-21:
   📋 Take it into today on the record's next step, down the Course Board's own
   `courseToTasks` road.*
4. ✅ **The badge popup, and Sebastian's judgemental-sounding line.** *Built
   2026-12-21: the toast bottom-left, 2.6 s, held while you type; the calendar
   line is `mirrorLine()`, a plain fact, with **Answer it** when it asks.*
5. ✅ **The Today extraction, under the ownership rule** (P1, the calendar).
   *Done 2026-12-21: `Today.removeEvent` / `Today.setRemind` first, then the
   panel moved verbatim to `systems/today/ui/calendar.js`; ratchet 144.*
6. ✅ **A fresh beta installer** (0.1.0-beta.8.1), used as the daily environment.
   *Cut 2026-12-21 at `0674ed8`, 118 MB, SHA-256 `5405239A…3574`; both
   artifact suites SHIPPABLE; not tagged, not published.*

**Then, still Stage 1: the six dependability bugs two scouts found** by mouse
and in the code, 2026-12-21 ([plans/STREAMLINE-FINDINGS-2026-12-21.md](plans/STREAMLINE-FINDINGS-2026-12-21.md)):
a book reopens at page 1; Today calls a half-read book unopened; "add a note"
becomes a to-do; a hand-added book is filed under Theravada; "overdue" in
Upcoming; with no model, an unknown phrase opens a chat that fails.

**Stage 2, recorded so it is not lost and not built yet:** the missions and
badges standard ([plans/MISSIONS-AND-BADGES-STANDARD.md](plans/MISSIONS-AND-BADGES-STANDARD.md)),
the code-health backlog (plans/OVERLAYS-TOMORROW-2026-12-21.md §4), the
deterministic mover, the tray, the hotkey, the Atlas.

## Tomorrow (2026-12-21), in order — each its own branch

> **Superseded the same evening by the approved, more detailed
> [plans/HANDOFF-2026-12-21.md](plans/HANDOFF-2026-12-21.md)** — same spine
> (feedback → migrations → the track record), with Sebastian's clock and
> notifications moved up (a minimized window delivers no reminder today), the
> check-ins, the Atlas and the agent pilots added. The list below is kept as
> the record of the first ordering.

**Re-ordered 2026-12-20, evening, at the steward's word:** *"what we really need
for the Sand Pavilion right now is a credibility system … for me personally"*.
The track record (step 4½ below) goes ahead of the overlays work. Migrations
stay ahead of it, because the track record reads the save and the save now
holds real days.

1. **Read `feedback/` first.** Real friction from living in beta.8 outranks
   everything below.
2. **Step 2 — real migrations.** Urgent now rather than tidy: from today the
   steward's save holds real days, and it must survive every later step.
3. **Step 4½, slices S2a + S2b — Your track record.** The pure derivation
   (`data/track-record.js`, Growth, tested against real book fixtures, every
   anti-corner-cutting rule broken on purpose), then the room in *Your day*.
4. **The walk's leftovers:** the "New badge" toast covers the top of a panel
   for its few seconds; Sebastian's calendar line ("4 things on the books…
   something may have to give") is a judgement — fold it into the schedule
   mirror's plain-observation style (S2c) rather than fix it twice.
5. **Then (the day after, unless time):** step 3's first slice — `paths` and
   `ideas` commands, the calendar moved verbatim into `systems/today/ui/` —
   and desktop notifications.

### Step 4½ · Your track record — credibility that starts at home *(objectives 2, 3, 4; added 2026-12-20)*
> *"a credibility system not only for other users but also a system for me
> personally … not cutting corners but gaining knowledge slowly and steadily …
> this will only be truly successful when it happens with everybody."*

A **mirror, not a judge**: what your own work says — made, read *and
understood*, finished *with evidence*, corrected — and the next honest step per
subject (the course level to write next, the books to read next), plus a
**schedule mirror** (kept vs planned, fed the mission, plain observations with
their reasons). **Derived, never stored; no score; every line clickable;
works with no model.** It is CREDIT-AND-COMMONS S2, expanded and moved first,
because the record a person trusts about themselves is the one worth sharing
later (S3).
→ [plans/CREDIT-AND-COMMONS-FRAMEWORK.md](plans/CREDIT-AND-COMMONS-FRAMEWORK.md), Part 2½
- [x] S2a `data/track-record.js` (pure, Growth's door), in `npm test` — ✅ 2026-12-20:
  `trackRecord()` + `courseEvidence()`; 100 checks in `test/systems/track-record.mjs`,
  15 breakages in `test/sabotage/track-record.mjs`. **And it fixed a shipped lie on
  the way:** the Board's checklist ticked *"Write notes as you read"* on a note the
  MODEL wrote. One evidence gatherer now (`data/module-evidence.js`, Learning) for
  the Board, the desk and the record; it counts only your notes and names the
  model's.
- [x] S2b *📜 Your track record* in *Your day* — ✅ 2026-12-20:
  `systems/growth/ui/track-record.js`, the first room born inside a system. Your
  direction (one sentence, kept on a press), the walk's next thing (never a
  count), then per subject. `test/live/track-record.mjs` by mouse; the morning
  walk finds it in *Your day*. Looking at the walk's picture caught a friction
  note listed as something you *made*; `isFriction()` keeps it out now.
- [ ] S2c the schedule mirror, and *"how's my week"* in Sebastian's bar
- [ ] S2d the next honest step → Today's Tasks, with a press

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
- The click-badges and the streak stay (decided 2026-12-19); they move with
  Growth unchanged.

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
| `ui/overlays.js` | 14,751 lines (2026-12-20) | shrinks as each system leaves (steps 3, 5–8, 10) — [OVERLAYS-INTO-THE-MONOLITH](plans/OVERLAYS-INTO-THE-MONOLITH.md) | ≤ 2,500, assembly only; nothing in `ui/` over 1,400 |
| `test/smoke.mjs` | 9,811 lines, one file | each system's guards move to `test/systems/<name>.test.mjs` with it; `npm test` runs them all | smoke holds only cross-system guards |
| `MAINTAINING.md` | 2,816 lines | trim to a handoff of about 400 lines; history moves to `archive/` | a new session can read it in one sitting |
| `plans/` | ~68 open | move parked plans to `plans/parked/` (below) | INDEX lists only live plans |
| releases | personal installer 0.1.0-beta.8 built 2026-12-20, not published; last public 0.1.0-beta.7.2 (2026-08-19) | cut a beta after step 3 and after step 8 (`npm run build:beta` + both artifact suites) | the September work and the new arrival reach testers |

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
