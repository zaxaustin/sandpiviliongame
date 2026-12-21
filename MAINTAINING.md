# Maintaining the Sand Pavilion — the administrator's reference

**This is the technical current-state doc.** `README.md` is now written for
someone who just downloaded the app and wants to use it; everything a
maintainer needs — architecture, invariants, gotchas, backend, release, and
what's actually next — lives here.

*A standing note to whoever picks this up next, human or a fresh Claude, since
context windows don't carry over. Read `CLAUDE.md` first (the standing
decisions), then this.*

---

## Get oriented, in order

1. **`CLAUDE.md`** — the standing decisions, stated so they don't get
   re-derived. Start there.
2. **This file** — what's built, how it fits together, what not to break.
3. **The latest `archive/dev-log-*.txt`** — the narrative of how it got here,
   session by session. Skim the last one or two.
4. **`plans/*.md`** — every open plan (`plans/done/` for closed ones).
   `plans/BETA-TESTING-FEEDBACK.md` is real issues found by real use.
5. **`MANUAL.md`** — the visitor's handbook: every room and desk, written for
   a non-technical user. Moves with any feature that changes what a user sees.
6. **`LEARNING-PATH.md`** — the self-paced curriculum built around this
   project; answer "why does this work" questions at the stage the user has
   actually reached.

---

## What's built (current state)

**Twelve scenes**, in **two Grounds** since 2026-08-10 — `npm test` prints the
count, so this number is derived rather than remembered:

| **The Pavilion** — study alone | **The Works** — make, meet, give, rest |
|---|---|
| `overworld` (the road) · `keep` (Eightfold Path + the Monk) · `library` + `libraryfloor2` + `librarybasement` (genuinely secret) · `study` | `works` (the road) · `workshop` + `workshopfloor2` + `workshopfloor3` · `cafe` · `grove` (the Inheritance Hall, the Alexandria Stone, the pond) |

**Seven role keys, six people.** `ROLES` in `data/roles.js` has seven entries —
`quill · monk · sebastian · steward · investigator · tutor · computer` — and the
Steward and the Investigator are **the same resident in two rooms**, under two
different charters (see the charter invariant below). Both numbers matter: seven
is what a guard counts, six is who a visitor meets.

One shared chat stack (`CHAT_AGENTS`, in **`ui/residents.js`** since 2026-08-04)
with live streaming, per-resident memory, read-aloud, and a pocket-phone
minimise. Every one of the seven reaches the Library, the backpack and your
notes by the **same** `pathwayBlock()`; the only difference is a one-line `lens`
in `roles.js`.

**The day spine.** Writing Desk, Sebastian's calendar + scheduler, opt-in
reminder pings, the due badge, Still Open, task migration across days, The Log,
and **Paths** (ideas you pick up and walk — deliberately no due dates).

**The Writing Desk is the editor pane** (2026-08-03, `plans/done/WRITING-DESK-PLAN.md`
steps 1–4). Four things sit on one surface: **the pocketed book** you walked
over with (`state.pocketSlug` + `data.readingPos` → `deskBook()`; the old
`state.readerPocket` was retired 2026-08-07 and the page it held is now saved),
notes on it written through the
Reader's own `writeBookNote()`; **a resident picker** derived from `roles.js`
(`deskResidents()`) where each keeps a separate thread in `state.plannerChat.byAgent`
and answers through the same `CHAT_AGENTS[key].systemPrompt()` as in their own
room, plus `deskFraming()`/`deskStateBlock()`; **your older notes**, recent and
resurfaced via the shared `forgottenNotes()` in `data/the-day.js`; and
**`deskDraftLesson()`**, which drafts into a note and stops — the model drafts,
the person promotes. `test/live/writing-desk.mjs` counts the picker against
`ROLE_KEYS` in both directions and asserts nothing reaches the tree unpressed.

**Learning.** The Learning Tree (a real prerequisite curriculum, progress in
`data.curriculum`), the Academy Tutor (teach / quiz / review / plan a lesson),
`lessons/` as the content home, and the Course Board.

**The Science & Research Hall.** Investigations requiring evidence *and* a
falsifier, self-experiments (n-of-1), and keepable, re-readable paper analyses.

**The Library.** Two floors, ten shelves plus **Your Library** — the personal
half, with **your own named shelves** (`data.myShelves`), bulk filing, search,
and an optional local-AI shelf suggester. Two taxonomies kept deliberately
apart: `TRADITIONS` is the *commons'* lineage ordering and stays fixed; a
visitor's own shelves are theirs and unbounded. `openShelf(name)` resolves all
three cases (Your Shelf → everything personal; a custom name → personal only;
a tradition → certified + personal side by side).

Also: the serif Reader with read-aloud, the Index and the Stacks, bulk import,
drag-and-drop `.txt`/`.epub` intake, and the eight Caravan connectors in
`tools/caravan/`. **`SEED_LIBRARY` is `[]` — nothing ships on the shelf**, and
that is permanent (2026-08-10; the 27 former texts are in
`archive/seed-texts-2026-08-10/`, re-download list in `docs/BOOKS-TO-SOURCE.md`).
**This section said "27 texts in the shipped seed" until 2026-08-10 while the
Library section 250 lines below correctly said the shelf was empty** — the file
contradicted itself, which is why `npm test` now derives the number instead.
The dev machine's own setup is **415 catalogued**.

**Standing instructions + the prompt inspector.** `data.standing[agentKey]` is
appended to a resident's system prompt by `withStanding()` — the single funnel
every send path calls, so no route can silently skip it. `recordSent()` captures
the exact message array at each call site; the inspector renders that array, not
a reconstruction. Kept in memory only (a window on the last call, not a record).

**User-authored lessons.** `data.myLessons` merges with the built-in
`CURRICULUM` through `allNodes()`; `curriculumNode()` and every prereq/progress
path read from both. A user lesson is an ordinary node with `mine:true`.

**Library administration.** The **Steward's Index** (Caravan Desk) edits any
catalogue card in-game. Certified entries live in `seed.js`, which a
browser can't rewrite, so edits are an **override layer** (`data.catalogEdits`)
applied in `store.js`'s `mergedDocs()` — the one choke point every read passes
through. Exportable, and reversible per card. The **copyright check**
(`data/copyright.js`) triages whether a text may be shared: deterministic rules
decide, the local model only extracts evidence, uncertain always defaults to
personal. Both are covered by `npm test`.

**Sharing — two kinds, both file-based, neither needing a server:**
- **The Commons Table** (Café) — *packets*: papers, lesson plans, courses
  published for anyone to use.
- **The Inheritance Hall** — *bequests*: books, notes and courses left as gifts
  in a sand court, optionally buried behind a real requirement.

**The yours/shared/commons distinction** — one vocabulary in
`data/visibility.js`, badges on every content surface, and `DATA_MAP` rendered
in Your Data. **`npm test` fails if a save store has no `DATA_MAP` entry.**

---

## Invariants — the structure to keep, not silently change

- **The Temple (Eightfold Path) and the Library stay, always, in every tier.**
- **Three residents, three roles:** Quill teaches, the Monk guides, Sebastian
  works with you. **The Monk is no longer given a bigger model** (retired
  2026-08-07 — see `CLAUDE.md`).
- **THE MONK MAY BE CLOUD, and that is a decision** (2026-08-10): *"the monk can
  be cloud if there computer cant run local ai alot of people have laptops just
  let the user know."* This bullet used to claim he was local-only "enforced by
  the transport layer's cloud guard" — there was no such guard, and the property
  had been silently lost on 2026-08-07 with his model tier. Rather than restore
  it, the steward dropped it: **a laptop that cannot run a local model must not
  mean no Mountain Monk.** Every resident uses the one detected connection.
- **SO LABELLING IS THE INVARIANT NOW, and it must be where the person is.**
  `isLocalConn()` in `ai/provider.js` is the single definition, `detectAI()`
  stamps `AI.local`, and the **chat header** says 🏠/☁ with what it means. The
  Connections panel badged this all along and the room where people actually
  speak did not — an honest choice the visitor cannot see is not an honest
  choice. **Never let a surface that sends words to a model omit this.**
- **A resident may name a book from the catalogue and may never claim to have
  read one it is not carrying.** The lookup returns shelf metadata — title,
  author, shelf — and not one word of any book's text. `carriedBlock()` is the
  only path by which a text reaches a prompt, and it sends a card, not the book.
- **Three charters, don't cross them:** `CHARTER` (in-world residents,
  devotional), `WORK_CHARTER` (work tools — neutral, serves any goal),
  `BUTLER_CHARTER` (Sebastian). Never skew a secular goal toward the dharma.
- **No background polling.** Every AI call is triggered by a real user action,
  never a timer. Load-bearing.
- **Nothing moves by itself.** No sync, no upload. Work becomes shared only
  because a person deliberately wrote a file and handed it over.
- **Local-first.** No paid cloud API required. Cloud AI is an eyes-open opt-in,
  always labelled ☁.
- **Effectiveness before features or personalities.** A resident that answers
  reliably beats a richer one that hangs.
- **The sleeper car.** Low-res on purpose, so the machine's resources go to
  AI / Library / work rather than the renderer. This is the tie-breaker on
  "looks more impressive" vs "does more, uses less."
- **Build it ourselves before a third party.** The long path is the shortest.
- **Provenance at the door.** Every *shared* text carries license + source.
  Your own shelf needs neither — a personal copy is your business.
  "Restricted"/"dangerous" content is always 100% atmosphere, never real harm.

---

## Code map

```
data/seed.js → data/store.js → scenes.js → entities.js → ui/overlays.js → render.js → main.js
(content)      (persistence)   (world)     (state+logic)  (DOM panels)     (canvas)    (loop+input)
```

- **`main.js`** — the rAF loop, input, audio, and `onAction()`'s dispatch.
- **`scenes.js`** — pure data: tile grids plus npcs/signs/warps/stations. A new
  room is a `build*()` function plus registration in `scenes`. **TWO GROUNDS
  since 2026-08-10:** `overworld` (the Keep, the Library, the Study) and
  `works` (the Workshop, the Café, the Inheritance Hall, the pond), joined by
  a road east/west. Every building carries its own `door` column — that used
  to be three absolute tile numbers hard-coded in `render.js` by building
  *type*, which would have painted the Café's door onto blank wall the day it
  moved. `npm test` now flood-fills every scene from its spawn and fails if
  any warp, station, sign or resident stands where nobody can walk.
- **`data/places.js`** — **every room, and the one keystroke to it.** The pause
  menu's second page, **🚪 All rooms** (`openAllRooms()` → `renderAllRooms()` →
  `placesSections()`, 2026-12-21), is derived from here, never hand-listed. Before it
  existed the menu reached ~25 panels and named **no rooms at all**: eleven
  exported openers were in it nowhere, and `openArchive` was on no window at
  all, so nothing in the whole application could click the Archive Desk open.
  `npm test` crosses it against `scenes.js` in **both** directions.
- **`entities.js`** — the one mutable `state` and the one saved `data` object,
  `freshData()` + every migration, world lookups (`tileAt`, `blocked`,
  `plantingAt`, `canPlantAt`), fishing, NPC wander.
- **`ui/overlays.js`** — **the big one: 14,945 lines** (14,715 on 2026-12-20; 14,555 before
  2026-12-19, when the first commands, the bar's wiring and the friction export
  added their imports and handlers; ROADMAP step 3b is where it shrinks), down from 15,872 when
  the Course Board came out on 2026-09-04 (~2,000 lines carrying HTML). Every
  panel not yet extracted, the chat stack, and the window-export block, which it
  owns permanently. **It opens with a map of itself**, anchored to searchable
  text rather than line numbers and checked by `npm test`. Read that first.
  *(This entry said "~10k lines" until 2026-08-10, and the file's own header
  said "~10,000 lines, and that is fine" — both understated it by ~3,000. It
  then said 15,834 until 2026-09-04. See `plans/OVERLAYS-SPLIT-PLAN.md`.)*
- **Already out of it:** `ui/missions.js` (the Mission Board and its workspace,
  born outside from the first line), `ui/course-board.js` (1,876 — the whole Board: the
  tree tabs and what hangs on them, the list, receive, the drafting prompts,
  the starter shelf, the module room and every verb), `ui/course-tree.js`
  (244 — **draws** the course tree and nothing else: no `data`, no `state`,
  rendered in `npm test` with no DOM; its shape is `data/course-tree.js`),
  `ui/tree-canvas.js` (**paints** the living tree under it in pixels, from
  `palette.js` and `data/growth.js`; reads no `data` or `state` itself), `ui/residents.js` (1,238 — `CHAT_AGENTS`, every
  `systemPrompt()`, and `pathwayBlock()` with the whole grounding chain), `ui/learning-desk.js` (1,217), `ui/lesson-tree.js` (1,063), `ui/study-table.js` (747),
  `ui/daily-tasks.js` (334 — **born outside**, the shape to copy), `ui/dom.js`
  (27 — `esc`/`jsq`).
  **⚠ The Course Board cut is the one to copy from now on**, because it is the
  first that moved a room with guards already pointing at it: ~30 checks in
  `npm test` read `overlays.js` *by name* and went red on a move that changed no
  behaviour at all. They now read `COURSE_UI_SRC` — both files — because the
  property each one holds is *"the Board still does this"*, never *"this file
  contains this"*. A guard that tracks a filename is a guard that punishes
  tidying.
- **`render.js`** — owns the canvas; reads state, never mutates it.
- **`data/`** — `seed.js` (**now `[]`**, the shape and `TRADITIONS`/`CATEGORIES`
  remain), `store.js` (persistence + library adapter; `mergedDocs()` is the one
  gate every catalogue read passes through), `charter.js`, `visibility.js`
  (yours/shared/commons + `DATA_MAP`), and the pure-logic modules, each covered
  by `npm test` precisely because they hold rules that erode quietly:
  - `the-day.js` — what is waiting for you, and the four rules that keep it
    from becoming a nag
  - `shelf-rules.js` — file the obvious books with no model at all
  - `machine-advice.js` — can this computer run a model, and the honest "no"
  - `draft-parse.js` — what a small model actually returns, not what it was
    asked for
  - `copyright.js` — rules decide, the AI only gathers evidence
  - `commons-packets.js` — starter shared work (**3 packets, real**)
  - `bequests.js` — the Inheritance Hall gate-gift *shape*. **`GATE_BEQUESTS`
    is `[]` since 2026-08-10** — the shipped gifts were a seed pathway and went
    with the seed. The module stays: it is what your own bequests are built
    from, and deleting a working shape because its list is empty is how a
    feature quietly disappears.
  - ⚠ **`supabase.js`, `auth.js`, `exchange.js` and `agentNotes.js` DO NOT
    EXIST.** This line described them as "the optional, dormant server layer,
    kept as history" — all four were deleted with Supabase on 2026-08-02 and
    the map went on listing them until 2026-09-04. Nothing imports them and
    nothing ever will; the entry is kept only so the next person who greps for
    them learns they are gone rather than that they are missing. **There is no
    server layer in this repository, dormant or otherwise.**

  **The five that were missing from this map entirely** until 2026-08-10, all
  load-bearing and all added since the map was last written:
  - **`data/places.js`** — see above; the room table the pause menu is derived
    from, and now also the seam the `overlays.js` split follows
  - **`data/lookup.js`** — **one road to knowledge.** `groundingPlan()`,
    `lookupTerms()`, `privacyLeaks()`, `reachGap()`, and the `REACH` table
    saying what may be searched versus what must be carried. Books are looked
    up; notes are not searched unasked. **Every term extractor in the
    application comes from here** — the shelf lookup, the notes search and the
    passage retrieval all share `lookupTerms()`, and the third one did not until
    2026-08-10, which is how a question about Hildegard retrieved two pages of
    Thoreau
  - **`data/retrieval.js`** — BM25 over one book's own pages, `paginate()` (the
    single definition of a page, so retrieval saying "p.47" and the reader
    showing p.47 cannot drift), the multi-slot `pagesOf()` cache, and
    `RESIDENT_PASSAGE_CAP` — the number standing between "the relevant
    fragment" and pasting the corpus
  - **`data/note-reach.js`** — the three states on a note: 🔒 sealed · 🔎
    askable · 🏛 published. **A different axis from `visibility.js`** — that one
    answers *can this leave the machine*, this one answers *may a local model
    here see it*. `npm test` asserts the two vocabularies never collide
  - **`data/carrying.js`** — the backpack: one `KINDS` table, a cap of 20 in
    hand, a "pick up later" shelf outside both the cap and the grounding, and
    `fitToBudget()` bounding grounding in **tokens** rather than items
  - **`data/book-storage.js`** — where a book's text actually lives, read from
    the book's own pointer and never from what is running: 🐳 Docker · 💾 this
    machine · 📄 in the save · 📝 summary only, plus the local shelf limit —
    500 by default and **set by the visitor** (`data.settings.localBookCap`)
  - **`data/daily-tasks.js`** + **`ui/daily-tasks.js`** — Today's Tasks, and the
    first room built entirely outside the monolith
- **`electron/`** — `main.cjs` (Ollama proxy, save dialog, MinIO write/delete
  via `mc` in a throwaway container), `preload.cjs` (the `desktopBridge`).
- **`tools/caravan/`** — the eight source connectors and the draft/promote/
  push-fulltext pipeline.

---

## Mechanical gotchas that will bite you

- **Every `onclick="fn()"` must be in the `Object.assign(window, {…})` block at
  the bottom of `ui/overlays.js`**, or it silently does nothing. **`npm test`
  now enforces this** — it cross-checks every inline `on*=` handler against the
  export block. It found two live no-ops the day it was written (`openShelf`,
  and the Learning Tree's own "Back to the Course Board"). A silent no-op button
  is worse than a crash: nobody reports it.
- **`node --check` cannot catch a nested backtick inside a template literal.**
  Writing `` `.json` `` inside a template string parses as a *tagged template* —
  legal syntax, runtime crash ("(…).json is not a function"). Found 2026-07-27.
  Use `<b>.json</b>` or `&#96;`.
- **A partial `window.desktopBridge` breaks startup.** The app assumes a
  complete bridge if one exists. Only relevant when stubbing it in a test —
  install the stub *after* load.
- **Supabase rows replace the seed, they don't merge.** Seed edits won't show
  if Supabase is configured.
- **Movement needs *held* keys, not `.press()`** if you ever automate a browser.
- **Save migrations are per-field and lazy.** Every new store needs a
  `if(!data.x) data.x=…` line *and* a `DATA_MAP` entry (the test enforces the
  second, not the first).
- **Git Bash mangles `docker run -v` paths.** Prefix with
  `MSYS2_ARG_CONV_EXCL="*"`.

---

## Testing

- **`npm test`** — `test/smoke.mjs`: scene/warp/station/building sanity, no
  overlapping interactables, seed-library shape, and the `DATA_MAP` coverage
  guard. No browser needed. **Since 2026-08-10 it also walks the world:** a
  flood fill from each scene's spawn proves every warp, station, sign and
  resident stands somewhere reachable; the scene graph must be connected in
  **both** directions (a one-way road is a trap); no warp may land you on
  another warp; and every room must have a keystroke door (`data/places.js`,
  crossed against `scenes.js` both ways).
- **`test/live/every-room.mjs`** — presses every room in the pause menu (through
  its 🚪 All rooms button, since 2026-12-21) and checks a real panel came up. `test/live/two-grounds.mjs` — **walks** between
  the two Grounds and back. Movement here is **held keys, not `.press()`**, and
  a long walk is a timing measurement rather than a test: seed `data.pos` near
  what you actually want to prove.
- **`node --check <file>`** after editing any module.
- **Seeing it for real.** The live harness (puppeteer-core + system Chrome +
  `vite preview`) drives the actual game and screenshots any panel — set up in
  the scratchpad, not the repo, to keep dependencies clean. Seed a save via
  `localStorage` before load (seed *once*, or a reload wipes what the test
  wrote), click `#startBtn`, then call any `window.*` handler. `data`/`state`
  are **not** globals — only handlers are. This is how the Inheritance Hall and
  the Commons Table were verified (49 live checks across four suites).

---

## The five run modes

```
npm install
npm run dev              # 1 · browser, live reload (needs OLLAMA_ORIGINS for AI)
npm run build && preview # 2 · static build; deployed at sandpiviliongame.vercel.app
npm run electron:dev     # 3 · desktop window over the dev server (no CORS setup)
npm run electron:build   # 4 · installer carrying YOUR .env.local (personal setup)
npm run electron:build:beta   # 5 · the shareable installer, built local-only
```

Mode 5 builds with `.env.beta` (committed, deliberately empty), which Vite's
mode priority guarantees overrides `.env.local` — no Supabase key, URL, or MinIO
endpoint can reach the shipped installer. Verified by grep on every build.
Installers land in `release/`. Unsigned on purpose; Windows shows an "unknown
publisher" warning on first run.

**Caution on this machine:** the beta installer and your Mode-4 install are the
same app to Windows. To try the beta without replacing your own, run
`release/win-unpacked/Sand Pavilion.exe` directly.

---

## The backend — now, next, later

**THE CATALOGUE IN POSTGRES IS A MANUAL SNAPSHOT, and it goes stale.**
`tools/load-library.mjs` walks MinIO and writes rows; **nothing re-runs it**,
and it only ever sees MinIO. `shelveAsPersonal()` has THREE storage paths —
MinIO, a desktop app-data file, and inline in the save — so a book can be on
the shelf and in none of the database's 294 rows. *The Long Discourses of the
Buddha* was exactly that on 2026-08-03. **Never quote a database count as if
it were the library.**

**Now (and for the whole beta): there is no backend.** A Pavilion is a folder
and a save. Three storage tiers, each degrading honestly:

| What | Where | If it's missing |
|---|---|---|
| The save (days, notes, courses, progress) | `localStorage` key `sandPavilionSave.v2` | — always present |
| Personal book **text** | local **MinIO** (Docker, `sand-pavilion-library` bucket, 100 GB reserve) | an app-data file via the desktop bridge, then inline |
| The catalog | bundled `seed.js` | — optionally mirrored from Supabase, currently dormant |

**A book added by hand — any source, or none — already lands in MinIO** through
`shelveAsPersonal()`. The source field is free text and the license is optional
*for your own shelf*; both matter only when something is shared.

**The distinction that keeps this honest: your MinIO is *yours*, not a
commons.** It's storage on one machine. Nothing connects two people's
containers, and a tester with no Docker simply gets files instead. What is
actually shared today is a **file a person carried** (a packet or a bequest).

**Next:** move the catalog off Supabase entirely — a local `catalog.json`, then
a local Postgres in the same compose as MinIO. `store.js` already has the
adapter seam; this is a data export plus one source. See
`plans/SELF-HOSTED-STACK-PLAN.md`.

**Later, and only when there is genuinely a second person to serve:** a small
VPS running *the same* Postgres + MinIO stack — renting a box, not joining a
platform. That is the only version where other people's books land in one
shared library, and it is the only step that costs money. Auth is the one
honestly hard piece; it is named rather than pretended away.

**Do not build a feature that requires Supabase**, or any third party, unless
we genuinely cannot run it ourselves — and say so plainly when that's the case.

---

## What's next

> ## ▶ START HERE: [`plans/HANDOFF-2026-12-21.md`](plans/HANDOFF-2026-12-21.md)
>
> The approved, self-contained plan for the next sessions (2026-12-20,
> evening): migrations → Sebastian's clock and Windows notifications →
> **Your track record** → check-ins and drift (the steward's JARVIS ask: *"interrupt
> me … help me get back on track"*) → beta.8.1 → tray and hotkey (both opt-in)
> → the schedule mirror → **the Atlas** (free tools and knowledge, "where to
> look") → agents on overlays.js, one at a time, behind a panel-snapshot golden
> master. The steward's decisions are recorded in it as binding; do not re-ask.
> Tick its slices in ROADMAP as they land.
>
> **✅ Slice A, real migrations, landed 2026-12-20** (ROADMAP step 2):
> `src/game/services/storage/migrations.js`, the version read from the save as
> loaded, `test/systems/migrations.mjs` in `npm test` (five saves including the
> steward's own field list), nine breakages in `test/sabotage/migrations.mjs`.
>
> **✅ Slice C1, Sebastian keeps the time, landed 2026-12-20.** A bell you set
> reaches you as a Windows notification **with the Pavilion minimized**
> (`test/live/watch.cjs` proves it against the build). Opt-in in *What
> Sebastian has done* → *How he reaches you*; *Quiet for today*; "He asks; he
> doesn't watch" is in DESIGN-PRINCIPLES objective 1. The main process keeps
> time in `electron/watch.cjs`; `data/watch.js` (Today) decides what;
> `ui/watch.js` (Residents) hands it over, and holds the sweep and the ping
> card, moved out of overlays.js.
>
> **✅ Slice B1, Your track record's derivation, landed 2026-12-20**
> (ROADMAP step 4½, S2a). `trackRecord(data, {books, user})` in
> `data/track-record.js` (Growth): per subject, made · understood · read ·
> finished by evidence · the next honest level · what to read; plus the Bench's
> corrections, the model's work (shown as the model's), and `unknown` — what it
> cannot see, in sentences. No score, no rate, every line a door, never stored.
> **It found and fixed a shipped lie:** the Board's checklist ticked *"Write
> notes as you read"* on a note the model wrote; `data/module-evidence.js`
> (Learning) is now the one gatherer, counting only yours.
>
> **✅ Slice B2, the room, landed 2026-12-20.** *📜 Your track record* in the
> menu's *Your day*: your direction (one sentence, kept on a press), the walk's
> next thing (never a count), then per subject, the Bench's corrections, the
> model's work and what the record cannot see, and every line a door.
> `src/game/systems/growth/ui/track-record.js` is **the first file under
> `systems/<name>/ui/`**; the inline-handler guard now scans there too.
> **✅ Slice C2a, 🎯 check-ins, landed 2026-12-20.** *Keep me on it* on any
> block with an end (the day view's button, or the 🎯 box on the add form).
> Sebastian asks at the start, halfway (≥45 min) and the end, only the latest
> point due. The answers are presses kept on the entry (`watch`, `rung`,
> `checkins`, `kept`; DATA-ARCHITECTURE) with an exact Undo, and the end's is a
> fact for B3's mirror. The clock holds a check-in while the machine is idle.
> The decider is `checkInDue()` in `data/watch.js`, shared by the sweep and the
> clock. ⚠ **Order matters in `watchAnswer`:** mark the point asked *before*
> recording the answer, or every Undo after a not-yet-asked point reads as
> "changed since" (caught by reading, held by `sebastian-watch.mjs` §11, and
> broken on purpose).
> **✅ Slice C2b, where and drift, landed 2026-12-20.** A 🎯 block names a
> room (`e.where`; else guessed from its title by exact words in
> `data/watch.js` `WHERE_WORDS`). The now strip says *you are away from …* with
> Back to it after ten minutes with another room's panel open. The away clock
> lives in memory in `ui/watch.js` (`driftNow`) and is never saved. ⚠ **Which
> panel a place opens is `ov` in `data/places.js`, measured in the built app**:
> a source scrape got three wrong (`foldOv`, `intakeOv`, and the Greenhouse
> sharing `courseOv`). Add a place → add its `ov`; `every-room.mjs` fails
> otherwise. ⚠ **The drift strip rises above the panels (z 13)**, because drift
> only shows while another panel is open; at z 5 its button was under the
> backdrop and clipped by the ellipsis (found in the picture). "Keep me on it"
> is said in the bar; `watch`/`unwatch` are never grantable.
> **STAGE 1, 2026-12-21: make your personal Pavilion dependable** (ROADMAP,
> top; the steward: *"stop treating the Sand Pavilion primarily as a game
> you're developing and start treating it as a product you're preparing to
> release"*). Done: the golden master merged (`2549a0e`); **the schedule
> mirror** (`data/schedule-mirror.js`, *This week* in the track record, and
> "how's my week" in Sebastian's bar with no model); **the next honest step
> into Today's Tasks** (📋 on the record, through `courseToTasks`); **the
> badge popup and the calendar's line** (bottom-left, held while you type;
> `mirrorLine()`, facts only); **P1, the calendar**, its writes made Today
> commands (Remove has an Undo) and then moved verbatim to
> `systems/today/ui/calendar.js` (golden master identical; ratchet 144). The
> move's second half found a four-month-old silent bug: the Study Table's AI
> draft never reached the model (`DRAFT_SYS`); fixed, and `npm test` now
> guards both halves of every move. **0.1.0-beta.8.1 is cut** (`release/`,
> unpublished): the steward's daily build. Next, still Stage 1: the six
> dependability bugs in `plans/STREAMLINE-FINDINGS-2026-12-21.md` are **all
> fixed** (S1 a book opens where you left it; S2 Today offers a half-read book
> to continue; S3 "add a note" is a note; S4 hand-added books land Unfiled
> with 📖 Open it now; S5 "past its date", never "overdue"; S6 with no model
> the bar says so instead of opening a failing chat). Then, the same day:
> **✎ Edit on the calendar** (`Today.editEvent`, with an Undo; ＋ Add beside
> the day's name); **the menu turns a page** (58 buttons → 30; the 29 rooms
> on 🚪 All rooms, `placesSections()` unchanged; one name per panel, and
> `npm test` now derives that rule instead of the `STATED_TWICE` list); **☀
> Today's calendar rows** say when and open their day; **the walk brings you
> back** after ✕ on a room it opened; the favicon no longer 404s. Next, from
> STREAMLINE-FINDINGS: **seven places to put a thought** (merge the two
> bullet journals; the bar as the one capture point: ROADMAP steps 3/5), the
> 📜 icon used three ways, the menu's first page still running past 860 px,
> then the overlays extraction under the ownership rule. And whatever
> `feedback/` brings.
>
> **📚 THE LIBRARY, FOR A NEWCOMER (2026-12-21).** The steward: *"get ready to
> set up a system for the library for me and other people … not good for new
> users … copy those existing systems."* The research and the order of work
> are [`plans/THE-LIBRARY-STANDARD.md`](plans/THE-LIBRARY-STANDARD.md) (OPDS,
> Library of Congress classes, Open Library's three shelves and lists,
> Calibre's saved views). **L1 is built:** step one of the walk says where a
> free book is; 📥 Bring a book in leads with real links and a 📁 button; one
> book landing offers 📖 Open it now; 🎒 in the full text; the way back to the
> walk survives; "By", not "Source". **L2 is built:** 📚 To read · 📖 Reading
> · ✅ Read, derived from what you did (`data/reading-shelves.js`; ✅ is the
> one stored press, written through `systems/library/commands.js`, undoable,
> and `data.read` now has **zero** writes from outside the Library; ratchet
> 143). **L5 is built:** Your Shelf's case in the room draws one spine per
> book you brought in (it was painted with three for everyone), ✅ shows on the
> spine, and three growth badges are said once each
> (`data/library-growth.js`). The steward named the principle the same day,
> now in DESIGN-PRINCIPLES objective 2: **life is the progression, one brick
> at a time**, and the case is a TARDIS (one tile outside, every book inside).
> **L6a is built (2026-12-21):** the steward answered B and C — *"shared shelf
> can be anything as long as it's declared ahead of time … if it is copyright
> safe then it should be more publicly available"*. 🤝 Share on a shelf you
> named makes one file: 🌍 free texts travel, 🤝 in-copyright/unknown ones only
> after the sharer's declaration (which the receiver reads first, and which a
> re-share asks for again), 📋 the rest as titles (`data/shelf-share.js`).
> **Next:** L6b, the pull between Pavilions (the pool, 🌍 by default) and the
> fourth growth badge; L3 (B read as yes); L4 waits on decision A. ⚠ A lawyer
> reads the three-way table before any PUBLIC pool or website.
>
> **🐝 THE SWARM, 2026-12-20 (evening).** Five agents: an overlays census, a
> code-health audit, two web researchers, and the golden-master builder.
> Their findings and tomorrow's order are in
> [`plans/OVERLAYS-TOMORROW-2026-12-21.md`](plans/OVERLAYS-TOMORROW-2026-12-21.md).
> Fixed the same evening: **an unreadable save was silently overwritten by an
> empty one** (`65b7500`, `test/live/save-safety.mjs`), and smoke's
> ReferenceError guard now follows panels into `systems/*/ui/` (`6a1151b`).
>
> **Tomorrow, first:** that plan's S0 (merge the golden master, build
> `tools/move-region.mjs`, re-anchor `test/sabotage/architecture.mjs`), then
> pilot P1 (the calendar) by one reviewed agent. **Then R**, cut
> 0.1.0-beta.8.1 so the steward lives with C1+C2, then C3
> (tray) and C4 (hotkey).
>
> ## 🧭 THE ORDER OF WORK NOW LIVES IN [`ROADMAP.md`](ROADMAP.md) — 2026-12-19
>
> After a pause (last code 2026-09-30), the steward asked for the codebase to be
> built "like senior engineers" as a **modular monolith**, guided by four
> founding documents written from the code as measured:
> [`DESIGN-PRINCIPLES.md`](DESIGN-PRINCIPLES.md) ·
> [`ARCHITECTURE.md`](ARCHITECTURE.md) ·
> [`DATA-ARCHITECTURE.md`](DATA-ARCHITECTURE.md) · [`ROADMAP.md`](ROADMAP.md).
> **The steward AGREED all four the same day** (ROADMAP Phase 0). **Built and
> merged the same day:** step 1 (`systems/owners.js` + `test/architecture.mjs`,
> a write ratchet that may only fall), step 1½ (the nine front doors,
> `systems/<name>/index.js`) and step 3a (the first Today and Records
> commands, each write returning its own undo; four old doors now write
> through them; ratchet **151 → 145**). **Next: step 4, Sebastian slice 1**
> (the bar, five commands, the ledger with real undo, narrow permissions) **— BUILT the same night; press ` in the app**,
> then the positive loop (friction capture and export are BUILT, and slice 2, Sebastian and the calendar, is BUILT: the now strip, block/move/free by typing; the personal
> installer 0.1.0-beta.8 is BUILT and verified in release/, not published) — a personal build lived in for a
> week). The order changed on purpose; ROADMAP says why.
>
> **2026-12-20 — a pause, checked.** Every live suite green (21 browser + 4
> Electron; Docker skipped loudly, container down). A new **morning walk**,
> `test/live/dogfood-walk.mjs`, goes by mouse and photographs each step; it
> found five places a person would get lost and they are fixed (the calendar
> was only under The Workshop; Esc after a mouse press opened the menu UNDER
> the bar; "call mum at 4pm" needed a model; the calendar opened on a month;
> the bar taught nothing about the calendar). **The overlays plan is written:**
> [`plans/OVERLAYS-INTO-THE-MONOLITH.md`](plans/OVERLAYS-INTO-THE-MONOLITH.md)
> — a panel leaves only after its system owns its writes.
>
> **TOMORROW, in order** (ROADMAP "Tomorrow", re-ordered the same evening):
> ① read `feedback/` first ② **step 2, real migrations** — the steward's save
> now holds real days ③ **step 4½, YOUR TRACK RECORD** (S2a the pure
> derivation, S2b the room) — the steward: *"what we really need right now is
> a credibility system … for me personally"*; designed in
> [`plans/CREDIT-AND-COMMONS-FRAMEWORK.md`](plans/CREDIT-AND-COMMONS-FRAMEWORK.md)
> Part 2½: a mirror, not a judge; derived, never stored; no score ④ the walk's
> leftovers ⑤ then step 3's first slice (Today out of overlays) and desktop
> notifications. Day account in
> [`archive/dev-log-2026-12-19.txt`](archive/dev-log-2026-12-19.txt). The
> entries below are history, kept until this file is trimmed (ROADMAP health
> track).

> ## 🚪 THE COURSE BOARD IS A ROOM NOW, AND THE DAY IS FINDABLE — 2026-09-04
>
> Full account in [`archive/dev-log-2026-09-04.txt`](archive/dev-log-2026-09-04.txt).
> Three commits, on `course-board-and-the-day`: the tiers, the extraction, the
> room, the day. `npm test` green; **twelve live suites green.**
>
> **★ THE THREE TIERS ARE SETTLED IN WRITING** —
> [`plans/THE-THREE-TIERS.md`](plans/THE-THREE-TIERS.md), and a standing
> decision in `CLAUDE.md`. A **daily task** is one day. A **quest** is the path
> to graduation and **is not a third store** — it is `stageState()` + your own
> courses + `courseStanding().missing` + `readyChecks()`, rendered. A
> **mission** is after graduation, and **the gate is on the CLAIM**: reading one
> is open to everyone on day one, carrying a package is not. That is
> `tutorial.js` rule 3 word for word, not a new kind of lock.
>
> ⚠ **The steward restated what F-rank actually is**, and it is far larger than
> `INDEPENDENT-COURSE-GRADUATION.md` says — first jhāna, then a course you made
> *or one you walked with your own notes added*, then ramp courses that do not
> exist. Verbatim in §4 of the tiers doc. **The Mission Board will stand in the
> Keep**, beside the Eightfold Path.
>
> ⚠⚠ **AND THERE IS NO MEDITATION PRACTICE IN THIS PAVILION — THERE IS A
> POSTURE.** `toggleMeditate()` cycles the avatar through sitting/lying/standing
> and records nothing, times nothing, writes nothing to `data.temple`. The
> Keep's seventh fold and the Science Hall both say "the daily sit (M)". There
> is no daily sit. A first-jhāna gate has nothing underneath it at all.
>
> **`ui/course-board.js` — the fifth cut, 1,420 lines, and it changed nothing.**
> Proven by the three course suites passing **unedited**. ⚠ ~30 guards read
> `overlays.js` *by name* and went red on a move that altered no behaviour;
> they read `COURSE_UI_SRC` now, because a guard that tracks a filename
> punishes tidying. The scanner also had two dead spots, exposed the moment it
> saw 1,420 lines it had never scanned (it skips `overlays.js` by design).
>
> **A module reads as a room.** `**Body:**` was not in `PART_LABELS` while both
> real courses used it 8 and 5 times. `moduleParts()` still peeks, and now also
> returns `intro` + `order` (the author's order, never ours). The room paints
> those and **never the raw body as well** — `npm test` reconstructs the real
> Junior EE file. Plus a path rail (nothing locked), `→ Next room` (ticks
> nothing), an **artifact slot** (`data.courseArtifacts`, ticks nothing — the
> badge guard caught the first version making its own description false), and
> **Sebastian, who now knows which module you are on**.
>
> **The day.** Today's Tasks was filed under *"What you are carrying"* — the
> backpack section — and the two surfaces called Today never named each other.
> `firstWeekOffer()` is pure, fills the **form** and never the save, leaves the
> third slot blank for the person's own thing, and **stops forever** after the
> first task. The form finally asks the 🎓/🌿 tag it has claimed to ask for
> since August.
>
> ## 🗺 MISSIONS ARE BUILT — 2026-09-04, the same day
>
> `data/missions.js` (pure: the F→S ladder, four seeds, `missionGate()`),
> `ui/missions.js` (board + workspace), and **a station in the Keep at (2,8)**,
> between Right Livelihood and Right Speech. The Keep's first station ever, so
> `SCENE_ORDER` gained `keep` and `SCENE_WITHOUT_PLACES` lost its excuse.
>
> **Reading is never gated.** The whole ladder, every plan and every Missing
> node render on a save that has graduated nothing. What waits is *carrying a
> package*, and the refusal is a sentence that also says what is **not** locked.
>
> **★ `MISSIONS_NOT_BUILT` was a promise and it was kept.** It said *"if
> Missions are ever built they will read this"*, `npm test` pinned it, and it is
> now `WHAT_GRADUATING_MEANS` — with the guard changed sides: it fails if the
> text claims they are unbuilt, if it stops naming what opened, or if it implies
> reading was ever the prize.
>
> **Your half never touches the seed.** `data.missions[id]` holds exactly
> `missing` / `notebook` / `took`, merged on read — the `catalogEdits` pattern,
> because copying shipped records into the save is how every personal book
> ended up in the catalogue twice.
>
> Twelve sabotage cases on the data layer, four on the tutorial constant, and
> `test/live/missions.mjs` (8 sections) drives it on an **ungraduated** save
> first. **Fourteen live suites green.**
>
> ## 🧭 AND THE PATH BETWEEN THEM — the same day
>
> *"I want a higher mission and a way to get there."* The way there already
> existed and was wearing the wrong name: **the five stages of the walk end at
> exactly the flag `missionGate()` reads.** They are the road to F rank, and the
> two surfaces described one journey while pointing at each other nowhere.
>
> **`nextStep()` is an accessor, not a third progress system.** It walks
> `stageState()` — already derived, already stored nowhere — and returns the
> first unfinished beat. `pathStep()` in `ui/tutorial.js` is the one place the
> store shape is assembled, because two builders would drift and the two
> surfaces would then disagree on screen about which stage you are on.
>
> - **The F mission shows where you actually stand** and names the next concrete
>   thing, with a door to the walk. ⚠ **Never a count** — a tally toward being
>   allowed to do something is a score of a person, guarded.
> - **The walk says where it goes**, which it could not before, and undersells
>   it on purpose: you can read every mission today; only carrying waits.
> - **Sebastian carries one line about it**, and is told not to raise it unasked.
>
> ## ☸ THE FIFTH FOLD, AND THE WORKFLOW MADE VISIBLE — 2026-09-05
>
> Full account in [`archive/dev-log-2026-09-05.txt`](archive/dev-log-2026-09-05.txt).
>
> **★ The Eightfold Path is all three tiers at once**, and it is the only thing
> here that is — *"good in the beginning, good in the middle and good in the
> end."* Recorded in `THE-THREE-TIERS.md` as the stated exception, and **the
> Path turns out to be where this codebase's own refusals came from**: it
> corrects *without self-hate*, which is the same instinct already in
> `the-day.js`, `daily-tasks.js` and the fold ladder. The map for all eight fold
> courses is [`plans/THE-EIGHTFOLD-COURSE-LADDER.md`](plans/THE-EIGHTFOLD-COURSE-LADDER.md)
> — five writable now, three that say plainly the author has not got there.
>
> **The eight folds had been walk-only since July.** Real panels, a real store,
> reachable only by standing in front of a stone — the Lab's scar, in the
> temple. `openFold(id)` derives its sign from `scenes.keep.signs`, the pause
> menu opens the path at fold 1, and a rail reaches the rest. ⚠ **That rail
> shows no state at all**: marking folds done would make the Path an eight-item
> checklist, which is what the ladder under it refuses in its own words.
>
> **`courses/right-livelihood.course.md`** — five modules, offered as a starter
> and never installed, whose baseline says the author has **not mastered** the
> fold. The F mission's *"Your livelihood, as it actually is today"* Missing node
> now carries a **door** to that ladder and reports whether anything is written
> there — never a count, never a tick.
>
> **★ `PROTOCOL_STEPS` had one caller, and it was the prompt.** The model was
> told the seven authoring steps and the person never was. The same constant now
> renders for a human with the tool and door for each step, and **four of seven
> marked "yours"**. The exemplars lead the Receive panel instead of sitting under
> the paste box.
>
> **Two content bugs found by the new guards and by looking:** `**Reading
> (optional):**` in a shipped course was claimed by no part and **221 characters
> were invisible on screen** — `moduleParts()` now captures any label it does not
> know; and `mdLite` did bold but not italics, so cited titles kept their
> asterisks in two places at once.
>
> ### Still open, in order
> 1. **The steward walks it.** Still the next thing.
> 1a. **The sit** — the practice under folds 7 and 8, and the thing that makes
>    them writable. `toggleMeditate()` still only changes a posture.
> 1b. **Folds 1–4**, from the map, when there is something honest to say.
> 1b. **Put a build in front of the four people.** Nothing in `release/` is
>    publishable. Until somebody who is not the steward opens it, every claim
>    about "useful" is a guess.
> 1c. **★ ONE REAL PACKET HAND-OFF.** Packets and bequests are built and tested
>    and **no packet has ever gone from one person to another** — 3 seeded, 0
>    bequests, zero real exchanges. The whole collaboration story is verified
>    against itself. One file carried to one friend and walked back will teach
>    more than `COMMONS-BACKEND-PLAN.md` will, and costs nothing.
> 1d. **65 open plans against 20 done, 18 untouched since July.** "What's next"
>    is genuinely hard to see from inside them — which is why this session
>    needed a handoff document to re-derive state the repo already had. A sweep
>    into `done/` or a superseded marker would make the real backlog visible.
> 2. **The ramp**, which is the real next stage in his own words: **a daily sit
>    that records something** — `toggleMeditate()` still only changes posture —
>    and the courses that do not exist yet (conduct, how to meditate, how to
>    interact in society, one base skill). The F mission carries that gap as a
>    stated Missing node, but *a Missing node is a note about work, not the
>    work*.
> 3. **A quest surface**, derived from `stageState()` + your own courses, now
>    that missions exist to be the far end of it.
> 4. **`MANUAL.md` describes missions now** and still says nothing about
>    quests — the handbook does not document rooms that are not built.

> ## 🌳 THE COURSE BOARD OPENS ON A TREE — 2026-09-26
>
> Full account in [`archive/dev-log-2026-09-26.txt`](archive/dev-log-2026-09-26.txt).
> Local commits on `main`, **unpushed** (GitHub 2FA). `npm test` green;
> `course-tree`, `course-room`, `module-checklist`, `teacher`, `preflight`
> live suites green.
>
> *"Courses should be like a tree... a trunk where there's fundamental courses
> that everybody needs, and then branches that specialize."* And, mid-build:
> *"a personal tree and a communal tree... people work together to develop the
> communal tree and work independently to develop their own."*
>
> **`data/course-tree.js` — the shape, and the one file meant for the
> steward's hand.** A trunk of three (*Start here · Learning to learn ·
> Standing on your own*), six fields that fork, *Your own* for anything
> unplaced. **It exists before the courses do**: a bare branch is a bud.
> A course names its place with one frontmatter line, **`branch:`**, carried
> through parse → the Board → Markdown → a packet. An unknown id is kept, and
> hangs on *Your own*. **Nothing is locked** — three states, pinned by name.
>
> **`ui/course-tree.js` — one skeleton, two trees.** 🌳 *Your tree* (only what
> you walked; everything else faint) · 🌍 *The commons* (every course that has
> reached you, buds on the rest) · ☰ *The list* (the old Board, unchanged). A
> fresh save opens on the commons. The eight folds are the roots, derived from
> the Keep, with no state. The 2026-08-14 track map is **retired**: it rendered
> only with 2+ courses pinned, so the person a tree is for never saw it.
>
> **★ Two blind looks.** Before: *"On a fresh board I would not know where to
> start."* After, unprompted: *"Roots... Trunk, which 'everybody needs'...
> Three views of it."* What the second could not read was fixed on the tree.
>
> **The menu shows each learning room once** (🌳 Board, 🛠 Learning Tree,
> 🚶 the walk, 🧭 Paths), guarded. ⚠ The guard found **Your Notes, Steward
> Review and The Lab listed twice** too — held in `STATED_TWICE` for the
> steward to decide. *(Settled 2026-12-21: the rooms moved to their own page,
> and `STATED_TWICE` became a derived rule — a door on both menu pages must
> carry the same name on both.)*
>
> ### Found and NOT fixed — each its own job
> - **A published course packet carries only titles** (`publishFrom('course')`):
>   no module bodies, no intention, no standard. A full course handed on
>   arrives as a checklist. `branch` travels now; the rest does not. Zero
>   packets have ever moved, which is why it has never bitten.
> - **`receive-course.mjs` fails six checks — on this work AND on `0e1681d`
>   before it**, built and run to be sure. Not the tree's.
> - **The Primer and the Threshold import wrong** as written (19 modules;
>   `recommendedDuration` and `category: Threshold` dropped). Originals kept
>   in `plans/`.
>
> ### Next, in order
> 1. **The steward walks the tree and edits `data/course-tree.js`.** A first
>    shape, not a settled one.
> 2. **One tree, not a tree and a room.** The Learning Tree's Coding /
>    Electronics / Security onto their branches — the second blind look found
>    a Coding bud on one screen and Coding 101 on the next.
> 3. **The coursework**: the Primer and the Threshold in the format, on
>    *Standing on your own*; `branch:` in the drafting prompt.
> 4. **The Day and Sebastian**, as asked on the 26th: a picked-up course is the
>    quest, the idle offer is the Primer, a capped day block.
> 5. A packet that carries the course; receive-course's six; the stated three.

> ## 🌱 A LIVING TREE — YOUR GROWTH, PAINTED — 2026-09-26 → 09-29
>
> Full account in [`archive/dev-log-2026-09-29.txt`](archive/dev-log-2026-09-29.txt).
> Local commits on `main`, **unpushed**. `npm test` green; `living-tree`,
> `course-tree` and eight more live suites green.
>
> *"I still don't see any real visuals of an actual tree... My real problem is
> being able to retain people... a good momentum... being able to accumulate
> knowledge."* Two surveys agreed on why: **nothing showed growth as growth**,
> and nothing greeted a person coming back.
>
> - **[`plans/INDEX.md`](plans/INDEX.md)** — every open plan, one line each.
>   The answer to "where do we stand with the plans", in the repo.
> - **`data/growth.js`** — what grew and when, derived on every call from
>   `gatherRecords()` + your notes + your courses. **A note a model drafted
>   grows nothing.** Undated is skipped. Nothing is subtracted for time away.
> - **`ui/tree-canvas.js`** — a real pixel-art tree under the course tree's
>   buttons, painted from **`palette.js`** (moved out of `render.js`, so the
>   tree and the Grounds are the same greens). Limbs thick where you grew and
>   bare twigs where not, leaves, blossom, fruit, gold, seasons — **the leaves
>   never fall** — and **no number anywhere on it**. Press a leaf to open it.
> - **The Greenhouse opens** — it is your tree, and its sapling in the world
>   leafs out as you grow.
> - **A quiet return:** 🌱 on the HUD when something grew this week; ☀ Today
>   says *"Welcome back"* after three days away and never how long; the HUD's
>   "‼ overdue" is "past its date".
>
> **★ The third blind look:** *"growth is obvious at a glance"*, *"reads as a
> picture, not a score"*, *"quietly rewarding"*. What it could not read was
> fixed on the tree.
>
> ### Next, in order
> 1. **The steward looks at his own tree** on his own save.
> 2. **A commons that moves** — a course packet that carries the course, a
>    thank-you receipt the giver sees, and **one real hand-off**. The gold on
>    the tree has almost nothing to be yet.
> 3. **The self-sufficiency path** — the Primer and the Threshold on the trunk;
>    The Day and Sebastian's day block.
> 4. The welcome packet and a visible quest path.
> 5. Still open: the Learning Tree onto the course tree; ☀ Today's
>    "written 32 days ago"; receive-course.mjs's six; the stated menu three.

> ## ✅ 0.1.0-beta.7.1 IS CUT AND VERIFIED — 2026-08-19
>
> ```
> installer   116.5 MB  (same as beta.7 — the onnxruntime pruning held)
> sha-256     8150529360AE3BB5EE25D53441F2F6858C6D64248238B0FA697B4AFD322603C8
> npm test · packaged-boot · packaged-exe · verify:release   ALL GREEN
> ```
>
> The `.exe` names itself `0.1.0-beta.7.1`, reaches its database, and
> transformers.js + kokoro-js resolve inside the asar. **Windows only** — the
> Mac was not built (the available Air is too old to run Ollama, which makes a
> Pavilion with no residents). `package.json` already configures a dmg for
> arm64+x64 and `after-pack.cjs` already has the macOS path, so nothing blocks
> it but a machine.
>
> ⚠ **`ELECTRON_RUN_AS_NODE` is set to `'1'` in this shell.** Every artifact
> command needs `env -u ELECTRON_RUN_AS_NODE`; with it set the `.exe` runs as
> node and exits 9, which is indistinguishable from a crash on boot.
>
> Full account in [`archive/dev-log-2026-08-19.txt`](archive/dev-log-2026-08-19.txt).

**Where things stand, end of 2026-08-18 — the slice that made 7.1.**
Full account in [`archive/dev-log-2026-08-18.txt`](archive/dev-log-2026-08-18.txt).

> ## 🚪 beta 7.1 — THE FIRST PRESS, AND THE ILLUSTRATED BOOK
>
> A friction pass before showing the Pavilion to people who are not the
> steward. Three of the five reported problems were different from how they
> were described; one did not exist.
>
> **★ THE ONE BUTTON ADDRESSED TO A FIRST-TIME VISITOR WAS INVISIBLE.**
> `#title` is `z-index:10`, `.overlay` is `z-index:9`, and `#connOv` carried a
> hand-written `z-index:11` exception that `#welcomeOv` and `#tutorialOv` never
> got. So **"🧭 New here? Start here" opened the welcome panel behind the title
> screen** — handler bound, export present, `.open` applied, `state.ui` set,
> nothing visible. **Every static guard passed**, and neither tutorial suite
> presses a real door: both call `window.tutorialStart()` / `openTutorial()`
> directly. The tutorial was never hidden; its door was painted over.
>
> **The new guard found a second one on its first run** — the Connections
> panel's "← Back to menu" opened `#menuOv` behind the title screen too.
> Raising it would have been the *wrong* fix: the pause menu is mostly PLACES
> buttons that each open another overlay at 9, i.e. a menu of dead buttons.
> `renderConnections()` branches on `atTitleScreen()` (now in `ui/dom.js`, and
> it replaced the same inline check repeated **five times** in `main.js`).
>
> **DONE — the arrows, and the player who walked off alone.** Two unrelated
> bugs sharing one symptom, and **carrying a book is not involved at all**
> (`state.pocketSlug` is referenced nowhere in `main.js` or `entities.js`).
> `main.js` `preventDefault`ed every arrow unconditionally, so with a book open
> up/down neither moved you, nor turned a page, nor **scrolled** — while
> PageUp/PageDown, never in that list, kept working, which is what made it read
> as "the up/down keys are broken". Separately there was **no `blur` handler
> anywhere in `src/`** and nothing ever cleared the held-key set, so losing
> focus mid-walk latched a direction forever. Left/right turn pages now — ⚠ and
> the shelf's keydown handler they reuse **had no typing guard and did not need
> one** until the reader, which has a note box, joined it.
>
> **★ DONE — AN ILLUSTRATED BOOK KEEPS ITS PICTURES.** EPUB was never broken;
> `epub.js` is a complete hand-rolled ZIP+OPF reader. `chapterText()` walked
> *past* `<img>` — in neither `SKIP_TAGS` nor `BLOCK_TAGS`, so it descended in,
> found no text children, and contributed nothing. Measured on the acceptance
> case (`Drawing for Beginners`, already on the steward's Practice shelf):
> **7.8 MB, 113 illustrations, 99.4% of the file is pictures, 71 KB of text
> kept** — and that text is mostly *captions for pictures that are not there*
> (*"You can see that in the last step the shading is…"*). **The book still read
> as complete**, which is what made it the bad kind of silence.
>
> - **The walker stays pure.** `chapterText()` reports images and leaves an
>   inline marker; `epubToText()`, which holds the zip, resolves them to bytes.
>   `readEntry()` split into a bytes half and a decode half — the old one always
>   ended in a UTF-8 decode, right for XHTML and fatal to a JPEG.
> - **⚠ A PAGE IS STILL A STRING.** `paginate()` is the single definition of a
>   page and BM25, `speakPage()`, note anchoring and `study-table.js` all read
>   pages as text. A figure travels as `⟦fig:7⟧` and exactly one function —
>   `paintFullTextPage()` — turns markers into `<img>` at the last moment.
> - **The numbers are measured, not chosen** (`image-shrink.js` records all
>   five): **480px webp lands all 113 in 1.12 MB**, a 7.6x reduction. Canvas,
>   because `sharp` is a six-line stub in the packaged build.
> - **★ The sidecar needed no bridge change.** `safeLibraryName()` is
>   `/^[a-z0-9][a-z0-9._-]{0,120}\.txt$/i`, so `<slug>.images.txt` passes as-is
>   — JSON in a .txt, on the already-tested write path, keeping ~1.5 MB of
>   base64 out of the save. A browser keeps them inline under the same budget.
>
> **Two suites found bugs in fixes that had just been written**, which is the
> only reason to trust either: `first-press.mjs` reported left/right turning
> pages during typing (the *test* was wrong — `querySelector` with a comma list
> returns document order, so it grabbed a hidden `#chatNotesArea` and focus
> never landed), and the shelve guard was **born dead** because
> **`fnBody()` returns the PARAMETER LIST for a function with a destructured
> parameter** — `shelveAsPersonal({title, …})`. Swept every `fnBody()` call site
> against every destructuring declaration: **no other guard is affected.**
>
> **DONE — the first minute, with an empty shelf.** `SEED_LIBRARY` is `[]`, so
> "the shelves are empty" is not an edge case, it is **every install's first
> morning** — and three surfaces were still written for the Pavilion as it stood
> *until 2026-08-10*, when a seed shelf still shipped. `emptyShelfText()`'s
> no-bridge branch was **developer copy
> on a surface strangers stand in front of** (*"run `npm run electron:dev`"*, at
> the bookcase, in the build deployed to the web). `emptyLibraryOnRamp()`, whose
> own header says it exists so *"the three panels cannot drift apart"*, **had one
> caller** — the Stacks rendered a heading and a blank space. And **Quill gave a
> tour of a library that wasn't there** (*"Six shelves down here, three rows
> deep…"*) — in his **non-AI fallback lines**, so it was exactly what a visitor
> with no model configured heard. All derived from the catalogue, never stored.
> The Library's signs keep their own voice and gain the honest half as a second
> page. `test/live/empty-library.mjs` checks **both directions** — bare *and*
> stocked — because a one-way version passes with the scripted lines deleted.
>
> **DONE — a resident can name the shelf without Postgres.** `shelfLookup()`
> returned `null` in a browser, so `reachGap()` never reached
> `SHELVED_NOT_CARRIED`. `shelfScanFallback()` is a title/author/shelf match over
> `allDocs()` — no stemming, no ranking, the honest ceiling of a tab. ⚠ It reads
> the **same fields** the database path renders and not one word of any book, so
> the never-claim-to-have-read-it invariant holds; a guard breaks if it ever
> touches `summary`/`fullText`.
>
> **★ DONE — the book that was in the catalogue twice.** Found in real use:
> the Index listed two books **twice each** and said 431 personal, while the
> sorter said 367. `mergedDocs()` was `libraryDocs.concat(personalDocs())` with
> **no slug dedupe anywhere in the read path** — and `hydrateFromDb()` pushes
> your own books *up* into Postgres (it must; `notes.slug` is a foreign key into
> `books`) and pulls them back *down* on the next boot. **Every personal book
> that survived one restart was in the catalogue twice.** The same bug is
> anticipated twenty lines below for the *seed* and filtered by slug — one case
> was covered and the other was not, and since `SEED_LIBRARY` is `[]` the
> covered one now does nothing while the uncovered one is every book.
>
> **And removal had to reach three places, not one.** `removePersonalBook()`
> cleared the save and the text file; there was **no `deleteCard` write in
> `db.cjs` at all**, so a removed book's row survived and hydration brought it
> back as a ghost — in the Index, absent from the sorter, unremovable from
> inside the game. It now deletes the row (⚠ safe *and* correct because
> `chapters`/`book_health` are `ON DELETE CASCADE` while `notes.slug` is
> `ON DELETE SET NULL`, so **your notes survive**, which is what the confirm
> dialog always promised) and calls the new `Store.forgetDoc()` to drop it from
> the boot-hydrated `libraryDocs`, without which it stayed on screen until a
> restart. `mergeSaveOverRow()` is now the one definition of "the save wins",
> shared by both paths — and it carries `personal`/`added`, which hydration had
> been dropping.
>
> `test/live/catalogue-duplicates.cjs` **boots three times on one userData**,
> because a single boot cannot see this. **Proven by reverting the fix**, not by
> reading it: `Drawing×2, Lost World×2`. ⚠ Its first version was **vacuous** —
> a card's title is `📖 <title> <badges>`, so an exact-match regex found nothing
> and "the removed book is gone" was true before anything was removed.
>
> ### 🔐 THE DEPENDENCY SURFACE, MEASURED — and the decision to keep it
>
> Raised 2026-08-19: *"i see too many node modules that should be hand written
> code its a securiy vunerablity."* Measured rather than argued.
>
> **286 packages are installed; THREE ship.** `files` in `package.json` decides
> what enters the installer — `electron`, `electron-builder`, `vite` and
> `puppeteer-core` are devDependencies and never do. **The web build ships none
> of them**: the Vercel deployment is the vite bundle and nothing else, so it
> has zero npm runtime surface.
>
> **Every runtime advisory traces to one dependency — the voice:**
> ```
> kokoro-js                     HIGH      ← the optional neural voice
>  └─ @huggingface/transformers HIGH
>      ├─ sharp                 HIGH      ← libvips CVEs; ALREADY STUBBED OUT ✓
>      └─ onnxruntime-node
>          └─ tar               MODERATE  ← ships, via asarUnpack
> ```
> Without it the runtime tree is `@electric-sql/pglite` (0 transitive) and `pg`
> (1 transitive). Two packages.
>
> **KEPT, DELIBERATELY, 2026-08-19:** *"We can't cut such an essential part of
> what makes the Sand Pavilion usable."* And the reasoning is sound rather than
> sentimental — rule 9 says the Pavilion is slow only where **the slowness is
> someone**, a character's speaking rate. A flat SAPI voice undercuts exactly
> that. Read-aloud would survive a cut (`tts.js` is the Web Speech API and works
> standalone; Kokoro is the neural layer on top) — but the *quality* that makes
> pacing read as a person would not.
>
> ⚠ **What this costs, stated so it is a decision and not an oversight:** four
> advisories, a native ML runtime in the installer, ~25 MB. And the honest half
> of the original worry, which is NOT about what ships — **a compromised dev
> dependency can poison the installer at build time.** 286 packages is 286
> chances during `electron:build:beta`. That is a supply-chain risk, it is real,
> and nothing here removes it.
>
> **Not a reason to revisit casually. Reasons to revisit:** the neural voice
> turns out not to be worth it once somebody actually listens to it (nobody has
> — see below), or a CVE lands that reaches the renderer rather than a build
> step, or `onnxruntime` is needed for nothing else and a smaller TTS exists.
>
> ### Still open
> 0. **NOBODY HAS EVER LISTENED TO THE NEURAL VOICE.** It is built, measured and
>    unevaluated; no dev log records anyone hearing it. It is now a *kept*
>    dependency carrying four advisories, which makes judging it overdue rather
>    than optional. `test/live/kokoro-voice.cjs` stands it up.
> 1. **`buildDraftingPrompt()`/`buildExtendPrompt()` say nothing about free or
>    public-domain sources**, and their shelf block is conditional on
>    `have.length` — so on an empty shelf *all* reading guidance vanishes.
>    `buildReadingPrompt()` already does this right and is guarded.
> 2. **The 🎒 offer's BEHAVIOUR is unproven** — the shape is guarded and broken
>    on purpose, but showing it needs a chat, which needs a model. The
>    fake-Ollama rig in `speaking-pace.mjs` is the pattern. Named rather than
>    quietly counted as covered.
> 3. **A per-book adaptive image edge.** 480px is right for figure-sized art and
>    marginal for full-page scans (the second drawing book is 2912×4368); 600px
>    would blow its budget. Spend the budget across however many figures a book
>    actually has.
> 4. **DEFERRED, on purpose: the Reader does not feel like a book** — no page
>    turn, no book outline. In `plans/VISUAL-POLISH-PLAN.md`, with the note that
>    a page can now hold images, which makes both halves easier to justify.
> 5. **The Library's shelf tiles are drawn full of book spines while the shelf is
>    empty.** Decorative art, not data. Recorded, not fixed.

**Where things stood, end of 2026-08-15 — the slice before.**
Full account in [`archive/dev-log-2026-08-15.txt`](archive/dev-log-2026-08-15.txt).

> ## 📱 THE PHONE — residents who notice (2026-08-16, NOT in beta.7)
>
> The steward wanted resident notes to arrive *"like a text in the phone from
> these people"*. **That phone already existed** — `#chatPhone`, the card you tap
> to return to a pocketed conversation, with its gold dot and pulse. It gained a
> second duty rather than a sibling, and the live conversation always wins it.
>
> `plans/LIVING-VILLAGE-PLAN.md` **stays**: it describes residents that walk and
> act, blocked on an embodiment proof that has never shipped. This is the thin
> path to the same feeling and needs none of it.
>
> - **DONE — five triggers, all authored, none needing a model.** `course-pinned`
>   and `shelf-gap` (Sebastian, Quill) · `long-sitting` and `practice-quiet` (the
>   Monk) · `task-quiet` (Sebastian). `data/messages.js` is pure — a guard fails
>   on any `import` in it, because the laptop case is the whole reason it is cheap.
> - **DONE — sparse enforced in code, not hoped.** One message per (trigger, ref)
>   ever, and **one unread per resident**. ⚠ The dedupe guard was initially
>   MASKED by the one-per-resident rule — deleting the dedupe left it green,
>   because the weaker rule caught the same case. It tests on a READ message now.
> - **DONE — the Monk's licence, with the line drawn.** `SHAME_WORDS` makes
>   *"compassionate interruption, not sabotage"* checkable. ⚠ He has three
>   authored variants picked by a hash, so the guard samples TEN seeds — the
>   first version sampled one and stayed green when a variant it never saw was
>   turned into an insult.
> - **DONE — the daily-task tag.** 🎓 learning / 🌿 personal, derived from the
>   source where it can be. ⚠ It does NOT make anything recur — `retakeDailyTask`
>   already existed and *"tomorrow starts empty, on purpose"* survives untouched.
>   The steward's own framing, and it is why no `dailyGoal` store was built.
>
> **★ ONE DOOR ONTO THE COURSE BOARD.** `data.courses.unshift()` lived in FOUR
> places, and the notices were wired into `createCourse()` only — so a course
> RECEIVED as Markdown produced silence and the live suite reported the whole
> feature missing. `addCourse()` is the one door now, guarded.
>
> **Two things LOOKING found that no test had:** reading the thread left the gold
> dot lit (nothing repainted the card), and the reply button said *"↩ Talk to
> SEBASTIAN · Butler"* — `ROLES.chat.name` is a two-part banner, not a name you
> put in a sentence. `CHAT_AGENTS.label` is the prose one.
>
> **8 sabotage cases, all caught — after FOUR of twelve were born dead** in the
> first run, every one of them a guard weaker than its own message.

> ## 🎙 THE NEURAL VOICE — built 2026-08-16, NOT YET RELEASED
>
> Kokoro, on the CPU, in the main process. `VOICE-PLAN.md` (2026-07-27) called
> this "the upgrade for someone willing to spend 330 MB" and said *not before
> the beta*. beta.7 is cut, so here it is — and at **88 MB**, because the
> quantised model turned out to be the honest choice.
>
> ⚠ **`release/` NO LONGER HOLDS THE PUBLISHED beta.7.** It holds a dev build
> with the voice in it, so `verify:release` is RED and **that is correct** — the
> hashes in the docs describe the tagged artifact, and this is not it. Do not
> "fix" it by re-hashing the docs; the next thing to publish is beta.8, built
> from a decision to ship this. Until then nothing in `release/` is publishable.
>
> **WHERE IT RUNS, AND WHY THAT WAS NOT A PREFERENCE.** The renderer is
> `sandbox:true` over `file://`, where Chromium refuses to fetch file:// URLs —
> so neither the ONNX runtime nor an 88 MB model can be loaded there without a
> custom protocol handler. `db.cjs` settled this shape already: heavy local
> compute in main, the renderer asks over IPC. Same seam, no new pattern.
>
> **THE WASM BACKEND WAS TESTED FIRST AND DOES NOT EXIST HERE.** Recorded so
> nobody spends the afternoon again: `device:'wasm'` returns *"Should be one of:
> dml, cpu"* — transformers.js registers only native providers under Node — and
> deleting `onnxruntime-node` is a hard `ERR_MODULE_NOT_FOUND`, not a fallback.
> Reaching WASM would mean convincing transformers.js it is a browser, which
> also flips kokoro-js's voice loader from `readFile` to `fetch`+`caches`,
> neither of which exists in main. **And `dml` is BROKEN on this model** —
> `ConvTranspose` fails on the DirectML EP — so CPU is not a default, it is the
> only one that works, and DirectML's 17.7 MB DLL is excluded for that reason.
>
> **+15 MB IN THE INSTALLER (101 → 116), not the +61 first estimated.** Three
> prunes, each verified by breaking it and re-synthesising: five non-Windows
> platforms (−174 MB), DirectML (−17.7 MB, broken anyway), and **`sharp`
> replaced by a six-line stub** (−20 MB of image codecs a TTS model never
> calls). ⚠ The stub is load-bearing: transformers.js requires sharp **at import
> time**, so removing it outright kills the voice — and only in the packaged
> build, which is the worst place to find out. `build/sharp-stub` is mapped over
> it in `files`, and `npm test` fails if either half goes missing.
>
> **MEASURED, on this machine:** warm load 0.6 s · **first audio 2.5 s** · RTF
> 0.56–0.80x · after the first sentence it runs **6.4 s ahead of the listener**
> and widens · 88.1 MB on disk · **zero network calls**, proven by replacing
> `fetch` with a throw rather than by asserting it.
>
> **THE INTERFACE DID NOT CHANGE.** All fifteen exports of `tts.js` keep their
> signatures; `overlays.js` has ~60 call sites and none of them knows there is a
> choice. ⚠ The hard part was never audio — `speak()` returns a boolean
> *synchronously* and `isSpeaking()` is polled to draw button labels, so
> `play.on` is set **before any await** or every read-aloud button in the
> Pavilion would sit unchanged for 2.5 s after being pressed.
>
> ⚠ **`stream()` HANGS IF THE SPLITTER IS NOT CLOSED.** Handed a plain string it
> emitted three of four sentences and stopped forever on an unsettled await.
> `TextSplitterStream` + `.close()` always, guarded, and the live suite uses a
> four-sentence text with a timeout so the hang can only ever be red.
>
> **Four voices ship (2 MB): af_heart · af_bella · am_michael · bf_emma.**
> Named once in `electron/kokoro-voices.cjs`; `npm test` derives the
> package.json glob check from it, because a list in a build config that must
> match a list in code is rule 4's exact shape.
>
> **18 sabotage cases, all caught against a green baseline** — after THREE were
> born dead in the first run: two were satisfied by a **commented-out** line,
> and one matched `window.desktopBridge` in a *different function* in the same
> file. Both are named failure shapes in this file already. `noComments()` and
> `fnBody()` are hoisted to module scope in `smoke.mjs` now, so the next guard
> gets the tools rather than repeating the mistake.
>
> **Still to do before it could ship:** nobody has listened to it yet — RTF and
> peak amplitude say it is audio, not that it is *good*, and taste is the right
> instrument for that (rule 2). The download has only been done on a fast
> connection. And it is untested on any machine but this one.

> ## 🚢 0.1.0-beta.7 IS CUT, AND IT IS THE ONE TO HAND TO PEOPLE
>
> *"I think we're ready to redo the beta build for number 7. This is definitely
> the part where I wanna have my friends try to test things out as well, see if
> they can build a course."*
>
> `verify:release` is **GREEN** — installer, hash and docs all agree, for the
> first time since beta.6 was tagged. Both artifact suites pass against the
> real binary, which names itself `0.1.0-beta.7`. Every live suite green.
>
> - **DONE — what gets you to the next module.** His one complaint about an
>   otherwise finished desk: *"there's no clear direction — next to it there
>   should be a checklist on how to get to the next module."* A short list under
>   each open module, on the Board and at the desk, from **one** derivation
>   (`moduleChecklist()`, pure) through **one** renderer (`checklistHTML()`).
>
>   **NOTHING IS STORED, and that is the design rather than a shortcut.** The
>   obvious build is a list of checkboxes; it was rejected because a stored tick
>   beside a fact already in the save is two answers to one question (rule 4),
>   because a second list to maintain is the guilt inventory `the-day.js`
>   already refused, and mostly because **a box you tick yourself measures
>   nothing.** Rows fill from the read mark, the page reached, notes written on
>   that book, attempts kept, and distinct dates. Then `✓ Mark this module done`
>   means something when you press it.
>
>   **And what cannot be counted is said so, never faked.** Theory, artifact and
>   the gate come back `counted:false` with no tick at all, under *"and these
>   are yours to say — nobody can check them for you."* They are excluded from
>   the "N of M", because a score you cannot finish is a stick.
>
> - **DONE — a course finally touches the day.** Gap 2 in this file since the
>   desk was built, and his own question: *"I don't know really how to do daily
>   missions and tasks like this that are integrated part of the course."*
>   `📋 Take this into today` converts what is LEFT of a module into today's
>   tasks — a conversion, not a system: `taskFromChecklist()` is pure, `canTake()`
>   still owns the one-a-day rule, and its refusal is a sentence. It carries only
>   the countable rows; *"tick when you can rebuild the theory"* would turn an
>   honest question into a box to clear.
>
> - **DONE — somewhere to send a bug.** *"Maybe they can email us or complain in
>   the GitHub discussion."* `✍ Tell them what happened` has asked four good
>   questions since beta.1 and then left the person holding a note with nowhere
>   to put it. It now names the discussions page and an email, both outside the
>   app. **Still zero network** — `preflight.mjs` re-verified.
>
> **★ TWO THINGS WERE PROVEN AGAINST A REAL MODEL FOR THE FIRST TIME**
> (`ornith:latest`, 9B, on this machine), which was open item 5:
>
> - **Full course generation still works, and works well.** The drafting prompt
>   returned 6 modules in **202s**, `parseCourse` clean, **all seven labels on
>   every module**, and all six reading a book off the real shelf. It even hit
>   his karma-and-a-book-report example unprompted.
> - **Marking works.** Three attempts of very different quality against one bar
>   → NOT YET · MEETS · NOT YET, each quoting the person's own phrase, each
>   naming exactly one piece of extra work. No score, no empty praise. ~40–55s.
>
> **AND THE REAL MODEL FOUND A BUG NO TEST HAD.** Every module it wrote said
> `**Repeat:** Seven times.` — and `repeatSpec()` read **no number**, because it
> parsed digits and the word "once" and nothing else. The count was on the page
> and the tally said there was none. Word-numbers to twelve now parse, **anchored
> at the start** so "do this one every morning" is still not a target of one.
>
> **`**Primary resources:**` is read too.** The real EE course was written before
> `**Reading:**` existed and says that instead, so on his own course the checklist
> had one row. It is a LEAD LINE rather than a row — LOOKING is what settled
> that: as a row it landed in the unverifiable group at the BOTTOM, so a module
> whose first instruction is *go read this* showed it underneath the homework.
>
> **A GUARD WAS BROKEN BY A COMMENT, which is the mirror of the usual fault.**
> Guard B skipped lines starting `//` or `*` and nothing else, so a continuation
> line inside a block comment read as code — a doc comment listing
> `data.bookNotes[slug]` was reported as an undeclared reader and **blamed on the
> function above it.** Block comments are now blanked to spaces (never deleted,
> so line numbers and the blame stay true). Three guards here have been satisfied
> by a comment; this is the first broken by one.
>
> **19 sabotage cases, all caught against a green baseline** — and four of the
> first run's misses were worth more than the catches: two were vacuous guards
> (one loop ran over an empty list, one fixture produced no row at all), and two
> were my own sabotage cases being wrong. A live suite of its own,
> `test/live/module-checklist.mjs`, holds what a person actually sees.

> ## 🧠 THE DESK, THE SECOND PASS — the same evening, from real use
>
> He opened the Learning Desk, said he was impressed, and then found three
> things by USING it that no test had. All three are shipped.
>
> - **DONE — the book page at the desk is the page in the Library.** *"the way
>   the book is set up right now is not as good as it is in actual library we
>   should just use that same format."* Measured: the Reader gave a page 15.5px
>   of serif on parchment with notes beside it; the desk gave the SAME BOOK
>   12.5px of mono on dark, in a 260px box, **truncated at 2,400 characters**.
>   Five tokens now carry the ink, size, lead and paper and both rooms read
>   them. It turns pages instead of truncating, and the page follows you: a
>   note keeps the page you were actually on (it used to file every note on the
>   unit's first page), and so does a kept reply, and so does "Read it here".
>
> - **DONE — the module's contract.** *"this is homework, this is the theory,
>   and this is the level I expect you to be at at the end of this part. Small
>   attainable goals digested one by one."* Three new peeked labels —
>   `**Theory:**`, `**By the end:**`, `**Repeat:**` — each closing a required
>   piece of the standard that `course-format.js` said had **nowhere to live in
>   a course record yet**. Additive; every existing course renders unchanged.
>
> - **DONE — "do it once, and keep going for 20 days."** `repeatSpec()` reads
>   the author's own count and the desk tallies **distinct dates**, never
>   presses. Not a streak: no consecutive requirement, nothing to break, no
>   flame. When the author names no number it says so rather than inventing
>   one, and `repeatSpec('once a day for 20 days')` returning **1** was a real
>   bug caught before it shipped — it would have told you that you were
>   finished on the first morning.
>
> - **DONE — handing homework in to be marked**, and the reason it is allowed
>   now is worth keeping. This was OFFERED AND REJECTED that same morning: the
>   verdict would have been the model's own idea of good work, a grader with
>   its own taste, and he chose the honor system instead. **`**By the end:**`
>   changed the question.** There is now a bar the AUTHOR wrote, so marking is
>   a machine checking one sentence against another rather than forming an
>   opinion of a person — on your own course you are held to your own standard.
>   Three words, never a score. It must name what is missing and give ONE piece
>   of extra work. **It writes nothing**: guards forbid `persist()`, `.done=`,
>   `awardBadge()` and `.after=` inside `markHomework()`.
>
> **AND THE PROMPT CEILING DID ITS JOB RATHER THAN BEING RAISED AROUND.** The
> first draft of the contract wanted seven more prose lines and fired at 47.
> It was cut instead: the contract went INTO required piece 5, the
> practice-subject note went three lines to two, net two. A ceiling that only
> ever gets raised is a comment.
>
> **`scripts/regen-protocols.mjs`** is new — a drift guard is only kind if one
> command puts the doc right, or the pressure is to loosen the guard.
>
> **Two guards born dead today, both the same shape**, and it is worth naming
> because it is clearly this codebase's most common way to write a useless
> check: a pattern that matches a DIFFERENT USE OF THE SAME NAME elsewhere in
> the file. `syllabusOwned` matched `shelfMatches(` in the next function down;
> `parts.theory ?` matched the marking prompt rather than the render. Both were
> found by breaking them, neither by reading them.

> ## 🧠 THE LEARNING DESK — the practice finally gets done
>
> A module has said `**Practice:**` since the format was written and **nothing
> in the Pavilion read that label.** `course-format.js` said so in its own
> header: *"a field nobody reads is a field that rots."* There is a consumer
> now, and it is a station in the Study beside the Writing Desk, on the
> steward's line: *"for the study table that means study for the writing table
> that means wright."*
>
> - **DONE — `ui/learning-desk.js`, outside the monolith.** The
>   `ui/study-table.js` pattern: deps injected by `initLearningDesk()`, imports
>   nothing backwards, window-export block stays in `overlays.js`.
> - **DONE — THE BLANK PAGE COMES FIRST, and it is a property of the surface.**
>   The three AI beats are **not rendered** until the attempt box has words, and
>   `learnAsk()` refuses an empty attempt **at the door** as well — a button
>   that is not drawn is still callable. AI text is stamped as the model's and
>   is never written into the attempt; `npm test` counts the write sites.
> - **DONE — the honor system, in three words and never a number.** *not yet ·
>   with my notes · on my own*, asked before and again after, optional, nothing
>   tallied. **"not yet" is a door**: the previous module, this module's book,
>   the course's prerequisites. It offers; it moves nothing and un-ticks
>   nothing. Each attempt carries an optional line about where you got stuck,
>   labelled as being for whoever walks this next — **private, and no path to
>   publish it is built.**
> - **DONE — `data.courseWork`**, on the save and not on the course, so an
>   attempt cannot ride inside a published packet. Rows in both `freshData()`
>   and `DATA_MAP`.
> - **DONE — the Study Table moved in** as the desk's second tab. Its 761 lines
>   are untouched; the mount id is injected now instead of hard-coded. Its two
>   live suites followed the room.
> - **DONE — looking back is a FIFTH RECORD KIND, not a new room.**
>   `gatherRecords()` gains `work`, so an attempt shows up in the Records Hall
>   beside the days you finished, and the desk's *your work on this course* view
>   is that same walk filtered by the course id it carries in `ref`.
> - **DONE — the course folder.** `userData/courses/<slug>/` with `README.txt`,
>   `course.md`, `syllabus.md`, `work/` and `handouts/`, plus `courseReveal` so
>   **📂 Open the folder** really opens Explorer. `data/course-folder.js` is
>   pure and **writes no Markdown** — `course.md` is
>   `lessonToMarkdown(lessonFromCourse(...))`, asserted byte-identical to the
>   export button's output and asserted to parse back in.
> - **DONE — five badges**, all fired from a press, none from an autosave.
>   `data/badges.js` already was "things to try without a forced walkthrough",
>   so it grew rather than gaining a second progress system beside it.
> - **DONE — `buildExtendPrompt()` and `PROTOCOLS.md` Protocol 5.** One more
>   module for a course you are already walking, fed the modules that exist,
>   **which of your own books touch the subject**, and **your own stuck lines**.
>   Lands as a draft; nothing is added until you press. Works with no model at
>   all via copy-the-prompt, which is the half that matters on a laptop.
> - **DONE — Pass 0, and it found something better than spacing.** The purpose
>   paragraph was **on screen twice** on every open course — four lines of meta
>   under the title and the identical four lines opening the syllabus box. No
>   amount of reading the code says that; the picture said it instantly.
>   Fourteen controls above the first card on the Board became seven.
>
> **Three bugs that only LOOKING found, and one that only breaking a guard
> found:**
>
> - **`moduleParts()` truncated every multi-line part to its first line.** The
>   `m` flag made `$` mean end-of-LINE. The real Junior EE module asks three
>   things and the screen showed one. Invisible to every test because the guard
>   fed it a tidy one-liner and the syllabus only ever *counted* parts. **Rule
>   1, in a course** — the guard reads `courses/*.course.md` now.
> - **An honesty chip's re-render silently threw away the stuck line.** The
>   attempt still saved, so nothing looked wrong; the sentence written for the
>   next person was simply gone. Same bug the Receive panel had a day earlier.
> - **`mdLite()` alone rendered a three-bullet practice as one running
>   sentence.** `courseProse()` lives in `ui/dom.js` now and both callers share
>   it; a guard fails if either `ui/` file declares its own.
> - **A guard allowed 300 chars between `function syllabusOwned(step){` and
>   `shelfMatches(`** — and the *next function in the file* calls
>   `shelfMatches()` on its second line. Deleting the real call left the suite
>   green against a different function.
>
> **Three guards were reading less than they claimed**, all found by adding to
> what they watch: the window-export scan missed the first name on every
> multi-line entry (`^` with no `m` flag); the badge award scan read a
> hand-kept list of six files out of eight; and `KNOWN_STATION_KINDS` was a
> hand-list whose own comment admitted it "must stay in sync by hand… there is
> no way to check that automatically without parsing the file." All three are
> derived now.
>
> **`test/sabotage/` is new and the README is the point** — every runner in it
> found a dead guard on its first run. Two rules it enforces: verify a green
> baseline before breaking anything, and match either line ending.
>
> ### Still open, in order
>
> 1. **Graduation is DEFERRED, not broken — and that is now a decision.** The
>    steward, 2026-08-16: *"we can hint at it but I don't think we're ready to
>    really have anything where we have enough of a community to let people
>    graduate."* `readyChecks()` still reads `myLessons` and Stage 5 still cannot
>    see a Board course; both are left alone on purpose, because fixing them
>    means building the rank he just said not to build. **What was built instead
>    is the arrival**: a card when every module is done, a message from Sebastian,
>    and the same honest line data/tutorial.js already used — no rank, no door,
>    "that would be a door onto nothing". Revisit only if there are ever enough
>    people for a graduation to mean something.
> 1b. ~~**Graduation is broken for Board courses.**~~ `readyChecks()` reads
>    `myLessons`, so a finished Board course fails all five checks. Recorded
>    2026-08-14, **still true and now the top of the list** — beta.7 hands
>    people a course they can walk all the way to the end of, and the end does
>    not work. This is the next slice.
> 2. ~~**A course does not touch Today or Daily Tasks.**~~ **CLOSED 2026-08-15**
>    by `📋 Take this into today`. **Sebastian is still not in it** — he plans
>    your day and has never heard of a course, which is now the whole of what is
>    left of this row.
> 3. ~~**`verify:release` is RED.**~~ **GREEN 2026-08-15.** `0.1.0-beta.7` is on
>    disk, hash-verified, docs agree, both artifact suites pass against the real
>    binary.
> 4. **64 open plans against 20 done.** A reconciliation pass is overdue, and it
>    is the oldest untouched item here.
> 5. **The hosted-model path has still never been used by anyone who needed
>    it** (`plans/AFTER-THE-BETA.md` §5). `ollama signin` →
>    `ollama pull gpt-oss:20b-cloud` is surfaced in three places and untested by
>    a person on a laptop. ⚠ Note what beta.7 did NOT settle: the local model
>    was proven on **this** machine, an i9 with an A770. Nothing has been
>    measured on a laptop, and a 200-second course draft here could be ten
>    minutes there. **That is the first thing a friend's machine will tell us**,
>    and it is the main reason to want other testers.
> 6. **A thin course gets a thin checklist, and that is honest but plain.** The
>    real EE course was written before `**Theory:**` / `**By the end:**` /
>    `**Repeat:**` existed, so module 1 shows **one** countable row. Nothing is
>    wrong; there is simply less stated. Whether the desk should offer to
>    *extend* an old module with the missing labels — the `learnExtend` path
>    already exists — is a real question and is deliberately not answered yet.

**Where things stand, end of 2026-08-14 — the slice before.**
Full account in [`archive/dev-log-2026-08-14.txt`](archive/dev-log-2026-08-14.txt).

> ## 🎓 THE COURSES — a real one gets in, and a person can make one
>
> **The verdict:** *"the current state of the course logs and the courses that
> we have are not acceptable."* The reason was worse than "thin" — **the two
> courses the steward had actually written could not enter the Pavilion at
> all.** `prerequisites:` is a YAML block list, the frontmatter reader wanted
> `key: value`, and it refused the file. Four days of green round-trip tests,
> every one against Markdown written *inside the test file*. Rule 1 again.
> `courses/` holds the real files now and the suites read those.
>
> - **DONE — a course arrives and is walked.** Block lists, quote stripping,
>   the intro kept **and shown**, and `purpose`/`audience`/`outcome`/
>   `prerequisites`/`category` promoted into real fields. **The Board's step
>   grew a `body`**, additively — which settles step 4 of
>   `COURSE-AUTHORING-AND-IMPORT.md` on the steward's decision: **the Course
>   Board is where courses live and are walked; the Learning Tree becomes the
>   map and points here.** `courseFromLesson`/`lessonFromCourse` are a
>   converter **pair**, not a second emitter.
> - **DONE — the on-ramp**, because Phase A was half a bridge: a grep for
>   `7-step` / `Theoretical Minimum` / `prompt template` across `src/game/`
>   found **nothing**. `data/course-prompt.js` builds a copy-to-clipboard
>   prompt from four **baseline** questions + the 7-step protocol. No key, no
>   connection — text on a clipboard, so it works on a machine that cannot run
>   a model. **The baseline travels IN the course frontmatter**, so a finished
>   course says what its author knew when they started. `PROTOCOLS.md`
>   **Protocol 4** is generated from the same module; a guard fails on drift.
> - **DONE — the lightness pass.** *"Too much is presented as big blocks of
>   text… one clear next action at a time."* The Board opens as **three
>   cards**; the Receive panel shows **one step**; only the module you are on
>   is open (**derived**, never stored); *About this course* folds after the
>   first look; **🔊 read aloud per module with auto-advance** through
>   `tts.js`.
> - **DONE — `data/book-title.js`.** *"they're titled wrong"* — six books whose
>   titles were the **filenames the app itself wrote**. Deterministic, and it
>   only ever **suggests**. **The sweep over all 423 real titles is what earned
>   it: 73 would have changed and two of those were damage.**
> - **⚠ `npm test` now fails on invisible characters in `src/game/`** — a
>   U+00A0 was found inside a regex character class. Same family as the CRLF
>   failure of 2026-08-13.
>
> **⚠ `verify:release` is RED, correctly.** The `.exe` is a day behind source
> and `release/win-unpacked/` is gone, so `packaged-exe.mjs` cannot run until a
> rebuild. Nothing ships before that.
>
> - **DONE — the guided path.** The draft step is three beats: **your idea →
>   what to read → draft the course.** Beat 2 is half deterministic (rule 7):
>   `lookupTerms()` pulls words from the idea and names the books **already on
>   your shelf** that touch it — instant, no model. The rest is a reading
>   prompt told what you own, whose last line asks for **search terms rather
>   than links**, because a hallucinated URL looks exactly like a real one.
> - **DONE — the map.** `ui/tree-graph.js` (extracted unchanged from
>   `lesson-tree.js`, the `ui/dom.js` precedent) now has **two callers**. The
>   Board has List / Map tabs and branches **track → course → module**.
>   ⚠ **Not prerequisites** — both real courses list *prose* prerequisites,
>   which match no course title, so that graph would be a list rotated 90°.
>   Modules draw only for the opened course.
>
> ### ⚠ THE COURSE IS NOW THE RICHEST OBJECT HERE AND THE LEAST CONNECTED
>
> Measured 2026-08-15, after the steward asked *"how does the lesson planning
> integrate with the missions and the daily tasks we have?"* — the honest answer
> is that it does not, and moving courses onto the Board widened the gap rather
> than closing it. Written down because a seam nobody names becomes a seam
> nobody fixes:
>
> | surface | knows about a Board course? |
> |---|---|
> | **Today** (`the-day.js`) | **Only if it has a due date** (`upcomingItems()`). There is no "next module" the way `ctx.study` gives a next *lesson* step. |
> | **Today's Tasks** | **Nothing at all.** `STEP_WHERE.learn` opens the Learning Tree; no step can point at a course module. |
> | **Sebastian** (`butlerDayRead()`) | Only dated courses, inside one "coming up" line. He cannot say which module you are on. |
> | **Graduation** (Tutorial Stage 5) | **BROKEN for the new shape.** `readyChecks()` reads `myLessons`; a *finished* Board course fails all five checks. Verified by calling `canGraduate()` directly. |
> | **"Pick this up"** (`data.study`) | Learning Tree lessons only. |
> | **Missions** | Unbuilt (`MISSIONS_NOT_BUILT`). |
>
> **The fix is one idea, not six:** a course module should be able to become
> today's work. Extend `data.study` to name a course, let a daily-task step
> point at a module, and give `butlerDayRead()` that one line. Graduation then
> reads whichever store the course is in.
>
> **And missions probably should not be built.** A course you walk, a task you
> take, and a graduation you earn already *are* the progression; a rank layer on
> top would be a second progress system that has to agree with the first, which
> is rule 4's exact shape.
>
> **NEXT, in order:**
> 0. **Connect the course** — the table above. This is the foundation the rest
>    stands on, and it is small.
> 1. **"Today's one thing"** on the Today surface — deferred on purpose:
>    `data/the-day.js` has four standing rules about not becoming a nag.
> 2. **The Intention gate, the daily commitment + reset, the blank-page gate.**
>    They now have a real course to attach to. `standard: 'simple'|'high'` is
>    the seam.
> 3. Collections, and the full Tree reframe.
> 4. **A rebuild** — `verify:release` is red and `release/win-unpacked/` is gone.
>
> **But the steward's own test comes first:** draft a fresh course with Grok
> and receive it. The path exists; whether it *feels* like his is measured by
> use, never by a suite.

---

**Where things stood, end of 2026-08-10.**
Full account in [`archive/dev-log-2026-08-10.txt`](archive/dev-log-2026-08-10.txt)
(Parts One–Five are the Library and the two Grounds; Six is the documentation
reconciliation; **Seven to Eleven are the grounding chain**).

> ## ⚠ READ BEFORE SCOPING ANYTHING
>
> **00 · THE PACE WORK HAS STARTED, and the charter is written LAST.** The
> steward named the project's own thesis — *"the pace is too fast… i want it to
> feel like its the users doing it and they have a sence of ownership"* — and an
> audit against it found **eleven contradictions in the code: 5 real, 5
> defensible, 2 arguable.** The plan takes the five, then writes `CLAUDE.md`
> rule 9 from what was actually built. **Writing the charter first would make it
> a wish**, which is the exact failure the grounding chain just spent a week
> undoing.
>
> - **DONE — one speaking rate.** `typewriteChatText()` used
>   `step = floor(text.length/90)`: a per-reply *budget*, so a long reply was
>   revealed faster per word than a short one, and the Monk spoke at two
>   different speeds depending on whether you had pocketed the chat. Three of
>   the eleven were this one bug. `DEFAULT_PACE` (90 cps) in `roles.js`,
>   `paceOf()` resolves for every role, both reveals compute their head from the
>   clock. **The visitor can now HOLD a reply** (⏸, asked for mid-session) —
>   pocketing does not pause it either.
> - **DONE — every note says who wrote it.** `note.by = {who,user,model}` in
>   `data/note-versions.js`, read-time backfill for the 415 books' worth that
>   predate it, and **AI notes stay in grounding, labelled** (the steward
>   overruled filtering them out, and was right). The live bug: `deskDraftLesson()`
>   handed a model its own earlier output under *"THEIR OWN NOTES ON THIS BOOK"*.
>   **Guard B was written first and failed seven ways** on untouched code.
> - **DONE — the outlet.** Publishing asks *why is this worth passing on?* once,
>   optionally, and the reason travels into the file and into the copy whoever
>   takes it makes. An AI-drafted packet says so.
> - **DONE — 1c/1d/1e.** A drop offers rather than turns your page; the boot no
>   longer writes into your activity log; the streak STAYS and
>   `data/daily-tasks.js` now records it as a stated exception.
> - **DONE — rule 9 is written**, and written LAST on purpose. Guards A, B and D
>   in `npm test`, each broken on purpose.
> - **DONE — the app says WHICH AI failure it is.** Found by losing an evening to
>   it: *"no local AI detected"* was the answer to **six** different problems.
>   `AI_TROUBLE` in `ai/provider.js` is the table; `isAvailable()` stamps
>   `p.trouble` on its way out, `detectAI()` collects it, and **two** surfaces
>   render it — the Connections panel and the title line. The nine
>   *"this feature needs an AI"* messages in the rooms answer a different
>   question and are deliberately untouched. `NO_MODELS` names **two** causes
>   because the app genuinely cannot tell them apart (rule 6).
> - **DONE — THE TUTORIAL.** Five stages, `data/tutorial.js` (pure) +
>   `ui/tutorial.js` (its own module, the daily-tasks seam). **Three fields in
>   the save and four presses in the whole thing** — which stage you are on is
>   DERIVED from badges, tasks, lessons and the shelf, never stored, and a guard
>   fails on a fourth field. Stage 1 is the steward's: **bring a book in → leave
>   a note on it → put it in your backpack**, which is what dissolved the
>   empty-shelf hole. Acceptance gate: `test/live/tutorial-stage1.cjs`, 27 checks
>   in Electron on a save that does not exist yet.
>   Two first-arrival bugs went with it: `main.js`'s `&& !data.pos` (anyone who
>   set up Ollama before pressing Enter never saw the welcome panel, ever) and
>   `the-day.js`'s day-one fallback, wrong for the second time since the seed
>   emptied.
> - **DONE — `docs/BETA-READINESS.md`.** Every number measured. Read it before
>   deciding to cut anything; it leads with *"the code is ready, the evidence
>   that a stranger can use it is not."*
> - **DONE — `0.1.0-beta.6` IS CUT (2026-08-13), and cutting it was the
>   correction.** This block used to end *"NEXT IS NOT CODE"* and list a human
>   walking Stage 1 as gate one — with **no artifact for them to walk it in.**
>   The steward's words: *"you haven't finished the build so I can't test
>   anything make sure everything is done before we do that."* A gate that
>   cannot be attempted is a shelf, not a gate. `verify:release` is **green**
>   for the first time since 2026-08-07.
>   - `release/Sand Pavilion Setup 0.1.0-beta.6.exe`, 101 MB, SHA-256
>     `D8C6BF5780F5CD2D5D1E5E41D73502BC4520F525BD1ABD007757AF64E3592325`.
>   - **A new suite, `test/live/packaged-exe.mjs`, drives the REAL `.exe`** out
>     of `win-unpacked` with a throwaway `--user-data-dir`. `packaged-boot.cjs`
>     only ever loaded the repo's `dist/` with the repo's electron — the asar
>     pack, the `files` glob and `asarUnpack` were never exercised by anything.
>     It asserts the app loads out of `app.asar`, opens its database with the
>     schema applied *inside the pack*, and names itself the version in
>     `package.json`. Broken on purpose by bumping the version: it named the
>     stale build in the failure line.
>   - Two suites were red first and **both were stale tests, not app bugs** —
>     `teacher.mjs` (publishing goes through the reason screen now) and
>     `storage-room.mjs` (it demanded copy that was deliberately corrected).
>   - The Connections model guide promised *"8–14B, plus optionally one thinking
>     model"* at 12GB+. The steward's 16GB card — **above** that floor — spills a
>     12B to shared memory and crawls. It now says **9B, one at a time**, and
>     cites the measurement. `checkMyMachine()` was already correct.
>
> - **DONE — the hosted door, for a computer that cannot run a model.** Asked
>   for the same day: *"my friend is not gonna be able to run any models on his
>   computer but I still wanna get him access."* **The engine has honoured this
>   since 2026-08-03 and no surface ever said the word** — "Check this computer"
>   told a 4GB laptop *"skip the AI on this machine"*, which is true about local
>   models and false about the Pavilion. `CLOUD_MODEL` / `cloudPathway()` in
>   `data/machine-advice.js`; `recommendModel()` now returns `cloud:` on **every**
>   tier so no branch can drop it, and only `prominence` changes. Rendered in the
>   machine card, the tiered guide and `AI_TROUBLE.NO_MODELS`.
>   **Five guards, each broken on purpose — and one was born dead**: the caveat
>   check read `/leave/` against a caveat whose *second* half is "…your save never
>   leave", so deleting the whole warning passed. Both halves asserted separately
>   now. The one worth keeping deliberately asks `provider.js`'s own
>   `isCloudModel()` whether the tag the **advice** recommends is one the
>   **picker** treats as hosted — two files, one fact, across the seam.
> - **DONE — the Mac build is a tag away.** `.github/workflows/build-installers.yml`
>   has built `arm64` **and** `x64` `.dmg`s since 2026-07-28 and **nobody had ever
>   pushed a tag to fire it.** No code needed. What it needs is honesty:
>   **nothing on this Windows machine can build or test a `.dmg`**, so the CI log
>   is the only evidence until a Mac opens one — and an `arm64` build will not
>   open on an Intel Mac.
> - **DONE — [`plans/AFTER-THE-BETA.md`](plans/AFTER-THE-BETA.md).** The testing
>   to do now, what is known missing, and the rule this release taught. **Read it
>   instead of improvising the week after a release.**
> - **DONE — [`docs/FRESH-INSTALL.md`](docs/FRESH-INSTALL.md).** Installing from
>   nothing, and §6 is the part that matters: **the data folder is
>   `%APPDATA%\sand-pavilion`** (lowercase, hyphen — `productName` lives in the
>   `build` block, which electron-builder does not copy into the packaged app,
>   so Electron falls back to `name`). **Measured by asking the running `.exe`,
>   not reasoned.** The installed app therefore shares that folder with
>   `electron:dev` — it opens onto the steward's real 59-book library — and
>   uninstalling deliberately leaves it, so **"reinstall and look" is not the
>   clean-install test.** Rename-aside is, and with Docker up the container
>   database is outside that folder, so books hydrate back and the "empty shelf"
>   is not empty.
> - **DONE — CI WAS RED AND CHAT_AGENTS WAS NEVER THE PROBLEM** (2026-08-13,
>   minutes after the tag). Seven residents at once, *"claims a chat door but is
>   not a resident in CHAT_AGENTS"*. **The table was complete.** The guard
>   scrapes source with `/^  ([a-z]+):\{\n    label:/gm`, and a **CRLF** checkout
>   makes that `:{\r\n` — so it found **zero**, and zero found reads as
>   everything missing. Reproduced with `git -c core.autocrlf=true clone`.
>   `.gitattributes` pins checkouts to LF **and** `smoke.mjs` normalises at read
>   (one wrapper, ~70 sites); neither implies the other.
>   ⚠ The blanket rule would have **rewritten two chapter fixtures** that are
>   real books carrying real CRLF — `test/fixtures/** -text`.
>   **The tag was left where it is on purpose:** nothing under `src/`,
>   `electron/`, `index.html` or `package.json` has changed since it, so it still
>   marks the source the `.exe` was built from. Re-run CI from the Actions tab
>   (`workflow_dispatch`), never by moving a published tag.
>
> **⛳ NEXT IS NOT CODE, and now it genuinely cannot be:**
>
> 1. **The taste pass** on the three things no test settles: whether 34 cps
>    *feels* like speech, whether the ⏸ hold sits where a hand reaches, and
>    whether a hand-written and an AI note are tellable apart while actually
>    reading rather than in a screenshot.
> 2. **A person who is not the steward walks Stage 1 cold on a fresh install.**
>    The suites prove the state transitions; they cannot prove it felt like
>    theirs or took ten minutes. Same category as the never-done clean-machine
>    install, and together those two decide whether this is a beta or a demo.
> 3. **The Mac path and the hosted-model path**, both of which exist and
>    **neither of which a person has ever used.** Push the tag, check the run is
>    green, ask which Mac; then `ollama signin` on a laptop that genuinely
>    cannot run local.
> 4. **The welcome packet** — the steward's own, and deliberately *after* the
>    walk rather than before it. Stage 1 beat one is the seam: one function
>    body, and nothing else changes when it lands. Whether it is urgent is
>    decided by watching step 2, not by arguing about it.
>
> **All of it, in order and with what to watch for, is in
> [`plans/AFTER-THE-BETA.md`](plans/AFTER-THE-BETA.md).**
>
> **Publishing is a human action.** The command, the SmartScreen warning to send
> with it, and what to say are all in
> [`plans/SHIPPING-THE-BETA.md`](plans/SHIPPING-THE-BETA.md).
>
> **🎓 AND THE NEXT SESSION IS THE COURSES — it arrives with the steward's own
> plan and documents, so DO NOT DESIGN IT IN ADVANCE.** What exists to build on:
> `data/course-format.js` (`parseCourse` / `emitCourse`, and
> `lessonToMarkdown(node,{frontmatter:true})` is the **one** emitter, round-tripped
> by `test/live/course-format.mjs`); step 1 of
> [`plans/COURSE-AUTHORING-AND-IMPORT.md`](plans/COURSE-AUTHORING-AND-IMPORT.md)
> landed 2026-08-12, so a lesson step already holds a paragraph and survives
> being handed on; **steps 2–4 are written up and deliberately unstarted** — the
> 7-step protocol, the `.course.md` drop path, and merging the Course Board's
> step shape with the Tree's. **Read that plan first and then argue with it**,
> because it was written before the steward's documents existed.
>
> **Do not start a new feature before those.** Everything buildable toward this
> beta is built; adding more only widens the gap between what is tested and
> what is known to work for a person.
> - **(superseded) the tutorial was "decided and costed but not started"**.
> - **The `overlays.js` split is OFF the critical path** for the beta, on
>   Grok's advice — see [`plans/OVERLAYS-SPLIT-PLAN.md`](plans/OVERLAYS-SPLIT-PLAN.md).
>   The tutorial comes first.
>
> **0 · THE GROUNDING CHAIN IS FINISHED, and it is the thing to understand
> before touching a prompt.** Five commits on 2026-08-10, in this order and for
> this reason:
>
> 1. **The Outer court supports itself** — Docker demoted, the shelf limit set
>    by the visitor.
> 2. **`groundingPlan()` gets a caller** — the boundary is performed, not
>    described. One Library lookup a turn (6 → 3 round-trips). `think:true`
>    turned back on behind a switch.
> 3. **A role declares what it is given** — `grounding: [...]` in `roles.js`,
>    with a floor no role may decline. Measured **−484 tokens**.
> 4. **A carried book can be quoted** — real passages, real page numbers,
>    behind a cap that binds at **1,939 of 2,600 characters** worst case.
> 5. **A resident can say what it cannot reach** — and the visitor gets a 🎒
>    button that fixes it.
>
> **The order was not cosmetic.** 3 had to precede 4 because once passages are
> expensive, "everyone gets every block" stops being free. And **every one of
> these was a thing already built and reached by almost nobody** —
> `groundingFor()`, `chatOptsFor()`, `groundingPlan()`, `searchPages()`. That is
> the complete list of that shape found in one week, and **in every case a
> document asserted the feature existed.** Before adding anything to this layer,
> check whether it is already there and merely uncalled.
>
> **The rule that came out of it, and it cost six born-dead guards to learn:**
> when you check that something is wired, **check the statement, not the word** —
> `if(d) d.passages=`, not `/d\.passages/`; and strip a function's own
> definition before asking whether it is called. Every single one of those six
> died the same way: a leftover mention satisfied the pattern.
>
> **1 · Two promises the code stopped keeping on 2026-08-07 — BOTH NOW CLOSED.**
> When the Monk's model tier was retired, `chatOptsFor()` was emptied to
> `return {}` — and **local-only** and **`think:true`** went with it, unnoticed,
> while the docs kept promising both for three days.
>
> - **Local-only: RESOLVED 2026-08-10 — dropped on purpose.** *"the monk can be
>   cloud if there computer cant run local ai."* Every resident uses the one
>   detected connection; 🏠/☁ labelling in the **chat header** carries it now.
> - **`think:true`: RESOLVED 2026-08-10 — turned back on, off by default.** A
>   visitor switch (`data.settings.showThinking`) in the data panel; `chatOptsFor()`
>   returns `{think:true, deep:true}`, which gives the retired `deep` tier a
>   caller again. **The finding was itself half wrong** and the correction is
>   worth carrying: "the 💭 panel can never fill" was inference, not measurement
>   — `deepseek-r1` reasons unasked and had been filling it all along. Measured
>   properly, the switch also turned up a real bug: `think:true` on a model
>   without the capability is **HTTP 400**, so `canThink()` now filters it from
>   what Ollama reports. See [`docs/DOCS-DRIFT.md`](docs/DOCS-DRIFT.md).
>
> **The lesson generalises**, and it is the one to carry into the next audit:
> *"nothing sets this flag"* and *"this feature never happens"* are different
> claims. The first was checkable by grep and true; the second needed a model
> and was false. **Grep proves the absence of a caller, never the absence of a
> behaviour.**
>
> **2 · If the backend feels twisted, read
> [`docs/THE-BACKEND.md`](docs/THE-BACKEND.md) first.** It is the map, measured
> rather than inherited. The one sentence: **Docker buys capacity for the book
> TEXT — not privacy, and not search.** Both containers bind `127.0.0.1` only,
> and PGlite under `userData` is exactly as private, so **making Docker optional
> cost no privacy at all.**
>
> **3 · `npm run dev` shows an empty shelf by construction** — no bridge, a
> per-origin save, and a blank MinIO endpoint. Three reasons, not one. Use
> `npm run electron:dev`.

### The next session, in order

**The grounding chain is mid-build.** Parts 1–3 landed on 2026-08-10 (Docker
demoted, the three courts written down, the grounding path streamlined). 4, 5
and 6 are the rest of the same chain and are meant to go in that order.

1. ~~**Declarative per-role grounding**~~ — ✅ **done 2026-08-10.** `grounding:
   [...]` in `data/roles.js`; `pathwayBlock()` composes only what a role
   declares, and `wants()` fails CLOSED so an undeclared role gets nothing but
   its lens. Guarded both ways, plus a **floor**: `shelves`/`carried`/`notes`
   are the pathway and no role may decline them, which makes the 2-of-7 bug
   unrepeatable. **Measured, and it is not inert** — total across seven
   residents **49,152 → 47,505 chars (~−484 tokens)**, the Monk **−1,029**
   (~10%), on a save with paper books, datasheets and a full backpack.
   `training` landed with it: a resident's own book, declared as data.
   **`passages` is deliberately still absent** — it arrives with retrieval, in
   both the composer and the roles at once, because a kind declared before the
   composer knows it fails the guard and a kind implemented before anyone
   declares it is dead code.
2. ~~**Retrieval reaches the residents**~~ — ✅ **done 2026-08-10.** A carried
   book can now be quoted from, with page numbers the reader agrees with.
   `passagesFor()` in `ui/residents.js`, opt-in by role, **carried books only**.
   Cap went in on the first commit as `RESIDENT_PASSAGE_CAP` (2,600 chars across
   all books, 2 passages a book, 2 books) and **it binds**: worst case measured
   at 3 books carried and 7 very common words → **1,939 of 2,600 used**, third
   book correctly absent. Rise on the Monk: **+2,589 chars (~761 tokens)**,
   whole prompt 12,874 — well inside the 8,192-token floor's headroom.
   Multi-slot page cache in `retrieval.js` (4 books, oldest-used evicted);
   second ask on a warm cache is **~10 ms**.
   **Acceptance passed on a real 300 KB *Walden*:** `ornith:9b` quoted it
   verbatim and cited both pages; `llama3.2:3b` used the text but did **not**
   cite — which is why `passagesReceipt()` states the pages deterministically
   (rule 7), rather than hoping the model does.
3. ~~**The resident reach gap**~~ — ✅ **done 2026-08-10**, and with it the whole
   grounding chain. `reachGap()` is pure in `data/lookup.js`, three states, and
   **the doors are derived from `PLACES`** so renaming a room changes what a
   resident says. A 🎒 button per uncarried hit, capped at 4; **every button is
   a human press** and `npm test` fails if `residents.js` so much as calls
   `toggleInventory`. New Electron suite `test/live/resident-reach.cjs`, 21
   checks, including the round trip: press it → the book is carried → the gap is
   gone → passages arrive.
4. **Backend knot A, then B** — [`plans/THE-BACKEND-UNTANGLE.md`](plans/THE-BACKEND-UNTANGLE.md).
   A (one read path instead of two) makes B (a real `minioRead` on the bridge) a
   one-line change. Stopping after A is a complete session.
5. **`ui/computer.js`** — the first commit of
   [`plans/OVERLAYS-SPLIT-PLAN.md`](plans/OVERLAYS-SPLIT-PLAN.md), whose order is
   now derived from `data/places.js` rather than hand-listed. **One region per
   session that touches `overlays.js` at all** — "between things" never arrived,
   and the file grew 850 lines while that was the rule.

**`plans/AFTER-THE-LIBRARY.md` is four-sixths done** and marked as such. Still
open there: `notesInReach` (half built) and the notice board (not started).

### 📝 The documents were reconciled with the program on 2026-08-10

Twenty-three stale or unbacked claims, each measured against the code rather
than read off a dev log. The pattern worth remembering: **`SEED_LIBRARY` went to
`[]` and four files kept saying 27** — including `README.md`, the front door,
and `CLAUDE.md`, where it was rule 1's own worked example. `MAINTAINING.md` said
both 27 and "empty", 250 lines apart.

So it is **derived** now, not merely fixed. Two guards in `npm test`, each broken
on purpose: no document may claim a shipped book count that disagrees with
`SEED_LIBRARY.length`, and every `> ●`-quoted screen line in `MANUAL.md` must
exist in `src/` — **with comments stripped first**, because with comments
included the second guard passed while the string was gone, which is how three
guards in this project were born dead.

The full register, including what was deliberately left alone, is
[`docs/DOCS-DRIFT.md`](docs/DOCS-DRIFT.md).

### 📚 THE LIBRARY — the seed shelf is gone, and that exposed a real bug

**The seed shelf is EMPTY and that is permanent.** All 27 books deleted at the
steward's instruction; every text preserved in
`archive/seed-texts-2026-08-10/`, re-download list in
[`docs/BOOKS-TO-SOURCE.md`](docs/BOOKS-TO-SOURCE.md). The inlined
`data/library-texts/` (248 KB in every build) and the Inheritance Hall's
shipped bequests went with it — both were seed pathways.

**THE BUG IT WAS HIDING, and it is the important part.** `indexItems()` filters
by `category`, and **only `seed.js` ever set that field**. Books from the
database and from your own imports arrived `category: undefined`, matched no
tab, and the Index rendered **zero cards** while the storage line beneath it
correctly read "326 Docker". A shelf of 27 stubs rendered perfectly and hid the
fact that nothing else could. Fixed at `mergedDocs()` — the category is now
**derived from the shelf**.

That is CLAUDE.md **rule 1** stated as a bug. Every live suite seeded an *empty*
save, so all of them tested the seed and none tested a real library.
**`test/live/_books.mjs` is the fixture now** and nine suites use it.

**Two homes, both visible.** `data/book-storage.js` (pure, tested) decides from
the book's own pointer — never from what is running:

`🐳 Docker` · `💾 this machine` · `📄 in the save` · `📝 summary only`

Per book, plus a shelf line, plus the intake saying where the next book goes
*before* you drop it. Local storage caps at **500 books by default, a number the
visitor sets**, and refuses by naming
Docker as the way through.

**Migration 005 — `books.local_file`.** `text_key` only ever meant "the MinIO
object", so 89 rows looked like books owned on paper while 59 real `.txt` files
sat under userData. Two nullable columns, because a book can be in both homes;
`upsertCard` COALESCEs each independently. Now: **326 docker · 59 this machine ·
30 genuinely summary-only.**

**A browser tab is a SEPARATE Pavilion** and now says so — on the title screen
*and* on an empty shelf, which is where a person actually looks. `npm run dev`
cannot reach Postgres, MinIO or your book files. **Use `npm run electron:dev`.**

**New guards:** no hardcoded book slug anywhere in `ui/` (no book is guaranteed
to exist); every `upsertCard` call site must pass as many parameters as the SQL
declares (a 10-vs-11 mismatch silently killed every write for ten minutes and
`npm test` saw nothing).

### 🗝 TWO GROUNDS — and the keystroke doors that had to come first

*"i dont wana loose features but we can move things like the pond and the
inhertince hall to a second overlays screen. mabie even the workshop and the
cafe as well."*

**Stage 0 first, and the measurement is why.** Before anything moved, the pause
menu reached about twenty-five panels and named **not one room**. Eleven
exported room openers appeared in it nowhere, and a twelfth — `openArchive` —
was on no `window` at all, so *nothing in the entire application* could open the
Archive Desk with a click; only `main.js`'s E key could. Moving rooms further
away while walking was the only way in would have deepened the Lab's bug rather
than leaving it fixed.

So `data/places.js` came first: one table, the menu derived from it, and a guard
that runs **both** directions — a station in the world with no menu entry fails,
and a menu entry naming a station that is not there fails too. (The `mission`
dead drop hid for weeks in exactly the direction that was never checked.)

**Then the world moved, and it cost nothing**, because walking had become
scenery instead of access.

| **The Pavilion** — study alone | **The Works** — make, meet, give, rest |
|---|---|
| the Keep, the Library (+2 floors), the Study | the Workshop (3 floors), the Café, the Inheritance Hall, the pond |

Not gated. One road, signposted at both ends.

**Four real bugs found on the way, none of them by reasoning:**

1. **`openArchive` on no window** — found by building the table.
2. **A dialog opened *behind* the pause menu.** The Hearth, the Counter, the
   Notice Board and the Residents' Board are scripted beats, not panels. Opened
   from the menu, the dialog box came up underneath a full-screen overlay with
   `state.ui` still `'menu'`, so `onAction()` returned early and **E could not
   even advance the thing you could not see**. Four menu buttons that silently
   did nothing. Fixed in `openDialog()` itself — every caller is world-level.
3. **`render.js` placed doorways from three absolute tile columns of the old
   Grounds, keyed off building *type*.** Correct only while nothing ever moved.
   Every building carries its own `door` now.
4. **Walking into the Study dropped you onto the Study's own exit warp**, so one
   sideways step ejected you back outside. Pre-existing, found by the new
   warp-onto-a-warp check, never reported by anyone — the house failure mode.

### ☀ THE LOGS ANSWER — a finished day is a day you worked

*"how are all the logs connected to this?"* Six log-ish surfaces share no
vocabulary; `data/records.js` is the one that converges, because it indexes real
work instead of narrating it. It had excluded days and said why: *"a planner day
exists as soon as it is opened, which is not the same as a day you worked."*

**A finished daily task is exactly that missing thing** — `closed && allDone`,
dated by the day it was *taken*, with the board to point back at. It also
finally earns `recordCounts`.

**A day taken and not finished is still NOT listed**, on purpose. The board
records both halves because a person needs to see both; an index of your own
work that fills with the days you fell short is the guilt inventory
`the-day.js` exists to prevent. Held by a test, on both database homes.

**Still open from the plan:** the framing art (Stage 2 — world stays pixel), the
`overlays.js` split along the new seam (Stage 3), and then **Sebastian**:
drafting the outline, and graduation to the inner Pavilion using the
`requirementMet()` / `requirementText()` shape already in `entities.js`.

---

**The session before it, end of 2026-08-09 (NINTH).**
Full account in [`archive/dev-log-2026-08-09.txt`](archive/dev-log-2026-08-09.txt).

### 📋 TODAY'S TASKS — and the first room built OUTSIDE the monolith

*"we can call it daily tasks instead of missions, you cant do missions unless
you graduate lol."* A mission is something you earn; a task is what you sit down
and do this afternoon. **`mission` stays unclaimed** in `carrying.js` for the
graduated thing.

**`mission` was already there as a DEAD DROP** — `book` and `lesson` both
declared `places:[…'mission']` and no surface existed, since the carry model was
built. `npm test` could not see it: the guard only ran one way (a surface
accepting a kind nothing offers), never the other. Renamed `dailyTask`, and
**the missing half of that guard now exists** in the daily-tasks tests.

- **`data/daily-tasks.js`** — pure: the shape, `isToday()` (computed on read,
  **never a timer**), `closeOut()` (pure and **idempotent**), `STEP_WHERE`,
  `streakAfter()`.
- **`ui/daily-tasks.js`** — the board. `overlays.js` gains only the window
  exports, one `initDailyTasks()` call and a pause-menu line.

**The date is a FRAMING DEVICE, not a stick** — the steward's correction. No
countdown, nothing red, and **a test fails on the words "overdue" or "late"** in
the notice *or* the recorded log line, so a future edit cannot reintroduce the
framing by being reassuring about it. **Both halves are recorded** — what you
did *and* what you did not.

**The AI does no legwork**: *"the tesla chain is for the user to go and do not
the ai."* Every step points at a door that **already existed** — and `world`
(*"go to the town library"*, *"wire the 555 timer"*) has **no door on purpose**;
a test fails if it grows one. The arc the steward named — *get the book → read
it → have the Tutor draft a plan → walk the course* — is four existing doors in
a row and needed **no new code** (`writeLessonOnThisBook` + `draftLessonWithAI`).

**The complexity question, measured** *(figures as of 2026-08-04 — `overlays.js`
has grown since)***:** `overlays.js` 12,317 lines vs
`roles.js` 284 and one `pathwayBlock()` for all seven residents. The agent
pathways are the **simplest** part of the codebase. `overlays.js` is the real
problem, and this feature is the first cut done right.

**What the guards caught, both within the hour:** the new door-guard rejected
`openStudyTable()` (it doesn't exist — the Study Table is a tool inside the
Writing Desk), and the live suite found that a `read` step opened **nothing**
because `needsRef` was declared and honoured by nothing. **Reading the
screenshots** caught three more, two of them quiet lies: work finished *today*
filed under "Before today", and "Nothing set for today yet" shown beside two
finished sittings.

**Verified:** `npm test` · **9 sabotage cases, all caught** · `build:beta` clean
· `test/live/daily-tasks.mjs` 24/24 · full browser sweep (11 suites) · all four
Electron suites, `packaged-boot` SHIPPABLE.

**Next, in order:** ① **Sebastian drafts the outline** — turning *"i wanna read
tesla"* into a three-step chain; he currently directs to the board and reads the
day into his prompt, nothing more. ② Steps that tick themselves. ③ Chains.
④ **No real model has seen `butlerDayRead()` with the task line in it.**

---

**Where things stood, end of 2026-08-08 (EIGHTH session).**
Full account in [`archive/dev-log-2026-08-08.txt`](archive/dev-log-2026-08-08.txt).
The seventh session's record follows below and is still accurate; this is the
frontier.

### THE BACKPACK IS THE CONTEXT WINDOW NOW — and it wasn't anything before

The steward's correction, which turned the session over:

> *"i wanted the back pack to serve the perpouse to make sure the condex of the
> modles dosent get blown out and so the user can fouce there attention on a few
> things and not 100."*

**`groundingFor()` had NO CALLER ANYWHERE.** `carrying.js` said *"what you carry
is what a resident can see"*, `visibility.js` said the backpack *"is the one
store a resident is allowed to read"*, and no resident read it. Every unit test
passed the whole time — **a pure function with no caller is perfectly testable
and completely inert.** That is a new shape of this project's oldest bug, and
`npm test` now asserts a resident actually calls it.

| built | where |
|---|---|
| **Three states on a note** — 🔒 sealed · 🔎 askable · 🏛 published | `data/note-reach.js` (new, pure) |
| **The backpack as bounded grounding** for Quill and the Monk | `carriedBlock()` in `ui/residents.js` |
| **A token budget, not an item count** | `fitToBudget()` in `data/carrying.js` |
| **The meter** — 👁 per item always; the bar behind a setting | `renderInventory()`, `data.settings.showContextMeter` |
| **Ask a resident to search your notes** — a second send button | `sendCurrentChatMessageWithNotes()` |
| **Preview a prompt without sending one** | `previewPrompt()`, in the prompt inspector |

**`SEALED` is the one state an ask cannot cross** — not by searching, not by
carrying it in. **Absent means askable**, which is exactly the rule that already
held, so hundreds of existing notes changed reach by nothing and there is no
migration. A present-but-unrecognised value **fails closed**.

**This is NOT `visibility.js` and must not merge with it.** Two axes:
`visibility.js` answers *can this leave the machine*; `note-reach.js` answers
*may a local model here see it*. A note can be private in every sense and still
be one you are glad to hand your own resident. `npm test` asserts the two
vocabularies never collide.

**The bound is TOKENS.** Twenty is a bound on *attention* and right for a
person; it is not a bound on a context window, where twenty notes is nothing and
twenty books is a catastrophe. Measured with the **same `estimateTokens()` the
request uses** — a meter with its own idea of the answer is the `store.js` scar
in miniature. This is the **fourth** costume of the uncapped-prompt bug.

### RUNNING IT UNDER ELECTRON FOUND THREE REAL BUGS, AND THE FIRST RUN WAS BROKEN

The notes search had only ever run on its *locked* path — a browser has no
database, so it could never reach the code. Extending
`test/live/note-search.cjs` (now **25 checks, green**) found all three in the
first run, and **every one was invisible to `npm test`, `node --check`, the
build and the browser suite**:

1. **A shadowed parameter in the temporal dead zone.** `sendChatMessage(q, opts)`
   — the body already declared `const opts = chatOptsFor(...)` *inside the try
   block*, which shadows the parameter for the whole block. Reading it threw
   `Cannot access 'opts' before initialization` **every time**, so the feature
   did nothing at all and the catch told the visitor *"the local AI didn't
   answer."* Renamed to `sendOpts`.
2. **The question is not the query.** `searchNotes` uses `websearch_to_tsquery`,
   which **ANDs** every word. Measured: `"walking"` → 2 rows, `"what did I write
   about walking?"` → **0 rows**. It would have returned nothing for nearly
   every real question while looking like it worked. Now uses the shared
   `lookupTerms()` joined with OR, exactly as `libraryLookupBlock` always has.
3. **The console capture was dead in THREE suites** — `note-search`, `records`
   and `chapters-panel`. `a[1]` is the console *level* (a **number**), not the
   message, so `typeof m === 'string'` threw every line away and *"no console
   errors"* passed no matter what the page logged. That is how bug 1 stayed
   hidden for three runs.

   **A correction I had to make to myself:** I first wrote that `packaged-boot`
   — the release gate — was dead too. Breaking its capture on purpose *still
   passed*, so I measured the signature instead of believing my theory:
   Electron 43 emits **both** forms at once (`a[0]` event object, `a[1]` level
   as a number, `a[2]` the message). `packaged-boot` reads `a[2]` and **was
   correct all along**. A false claim about the release gate in this file would
   have been worse than the original bug.

   All four now tolerate either shape, and **two prove their own capture** —
   `note-search` asserts it saw the expected `[chat] … turn failed` lines, and
   `packaged-boot` emits a console error of its own and fails unless it catches
   it. Both verified by breaking the reader on purpose.

**And a fourth, in my own new test:** the "the ask does not linger" check
reopened the chat before the second message, which builds a fresh dialog with
`askNotes:false` — so deleting the `finally` still passed. It now stays in one
conversation. Sixth inert guard of the session, third I wrote myself.

**`sendChatMessage`'s catch now logs the real exception.** It wraps the whole
turn, prompt assembly included, so every bug in *our* code has always been
reported to the visitor as the model failing — sending them to check Ollama for
something we did.

**Verified green:** `npm test` · 17 sabotage cases (13 pure + 4 Electron) ·
`build:beta` clean · **all 20 browser live suites** · `records.cjs`,
`chapters-panel.cjs`, `note-search.cjs` (embedded) · `docker-home.cjs` 31/31
(container up). **Nothing is committed**; it is all in the working tree.

### ONE PATHWAY, N BEHAVIOURS — was **2 of 7**, now all seven

*"i wana have the pathways for each agent really be the same and that how they
deal with that knolege be part of there specality."*

`lookup.js` has claimed since 2026-08-07 that every resident reaches the Library
the same way. **Measured, only Quill and the Monk could** — the other five,
including the Tutor and the **Investigator** (*"insists on evidence someone else
could check"*), could not look up a book, see the backpack, or search a note.
Each `systemPrompt()` composed its grounding **by hand**, so a resident had a
pathway only if someone remembered the line. Seven hand-maintained lists, rule
4's exact shape.

**`pathwayBlock()` in `ui/residents.js` now assembles the whole road once,
identically, for everyone.** A role cannot opt in and cannot forget. What a role
declares instead is a **`lens`** in `roles.js` — one line on what it *does* with
what it found, appended *after* the grounding. That is the entire specialty.

**Measured after** (real database, real backpack), because five prompts growing
a pathway is how the uncapped-prompt bug arrived the previous four times:
quill 1527 · **monk 2949** · steward 1331 · investigator 1950 · tutor 1480 ·
computer 1255 · sebastian 1702 tokens. Heaviest is **36% of the 8k floor**, and
every part is bounded by construction — none grows with the Library's size or
with how much the visitor has done.

**One argued exception:** Sebastian's *reading-companion* branch gets no
pathway. It is a **mode**, not a role — it says *"answer grounded strictly in
the text given below"*, and adding a catalogue would contradict its own
instruction. Narrowing IS the lens there.

**The same bug one layer up: three residents had no door.** `talkTo()` is called
*"ONE opener for every chat resident"* and worked for four — the Tutor,
Investigator and Computer had no `chat` entry, so it returned silently and a
colleague's handoff could *name* them without opening them. Fixed. `open` still
points at the **room** (the Academy has the lesson tree) because a handoff
should land where the work is; `chat` is the plain door. Two different things.

**Adding an assistant is now one entry in `roles.js`** — label, duty, sendMe,
where, open, chat, lens. The pathway comes free. Still hand-written: the
identity paragraph in `CHAT_AGENTS` and the icon in `AGENT_AVATAR` — the next
cut, and a small one.

### ⚠ What is still NOT proven

- **A real model HAS now seen it** — `deepseek-r1:8b`, local, `think:true`,
  against the real prompts. It found **three more bugs**, all fixed; see below.
  Still unproven: the *other* residents' prompts (Sebastian's day-read, the
  Steward's pre-notes) have not been read by a model since the pathway landed.
- **The Study Table's chat and the Writing Desk's picker** do not get the
  carried block — they take their own route to a resident.
- **`packaged-boot.cjs` must be re-run** before any cut. It is green and now
  self-tests its error capture.

### A REAL MODEL SAW IT, AND FOUND THREE MORE

The steward's idea, and it was the best debugging move of the session:
*"if you use a thinking modle you can see how the ai handles the info."*

1. **The zero-hit branch suppressed answers the model knew.** *"what's a classic
   fiction book from hg wells?"* — its reasoning said *"not even his most famous
   works like War of the Worlds or The Time Machine would be present"*, **and it
   said none of it**, because the wording read as *"say nothing you cannot find
   on a shelf"*. It also echoed that block's own sentence back verbatim, and
   invented a handoff. *"We don't have it"* and *"I don't know what it is"* are
   different claims and only the first was true. The block now separates them —
   the never-imply-we-hold-it rule is untouched — and is phrased as a situation
   rather than a line of dialogue, because dialogue gets delivered.
2. **Residents invented their colleagues' powers, in 2 runs of 3.** *"the
   Computer, which has access to more extensive research"* (it lists local
   files); *"the Steward, about any texts they carry"* (he carries none). One
   sentence in `rosterBlock()`, which all seven read. The prompt-budget guard
   immediately caught it pushing the Monk 15 tokens over — **2150 → 2175, raised
   deliberately with the measurement written beside it**, rather than trimming
   the Eightfold Path to pay for an unrelated fix.
3. **The answer didn't show its work.** The Tutor's *reasoning* named both
   carried notes precisely; its *answer* named neither, so a visitor could not
   tell it had read anything. Rule 7 answers this, not more prompt: the app
   knows what it put in the prompt, so **the app says it** — *"Answered with
   what you are carrying — The Dhammapada · 1 note of yours · 1 sealed, not
   read."* Deterministic, right every time, zero tokens, and it makes *"what you
   carry is what a resident can see"* a line you can read rather than a promise.

After the fixes, same model and question: the Investigator **quotes the carried
note back**, says what would refute the claim (its lens, working), and hands off
to nobody it cannot vouch for.

**Measured:** 1,034–1,524 tokens in, 14–24 s per reply *including* visible
reasoning. Static worst case is the Monk at ~2,949 of an 8,192 floor (36%).

### The list, in order

1. **Point a real model at it** — see above.
2. **Pull the PASSAGE, not just the title.** `searchPages` + `passagesBlock` in
   `data/retrieval.js` (complete, one caller) over books **in the backpack** —
   the boundary now exists, which is what makes it safe. The steward's case:
   *"talking to the grand master about the 8fold path, he should be able to pull
   that info and my notes with permission."*
3. **Re-run `packaged-boot.cjs`**, then the other Electron suites, before any cut.
4. **A knowledge gap becomes a book request.** `libraryLookupBlock()`'s zero-hit
   branch (`ui/residents.js`) already detects the gap in code and discards it
   into a sentence the model may or may not say. One button, one prefilled
   Request Board entry.
5. Then the original list: **Records Hall search · public commentary · password
   boxes · THE TUTORIAL** (the hard one, and the front door) **· profile + inbox
   · Science Room · the website.**

Small and recorded so it is not re-found: the 🗒️ note glyph renders as **tofu**
in the pixel font — and so does the one in `index.html`'s own Notes header, so
it is a pre-existing font-coverage gap, not something this session added.

### Two process notes that cost real work

- **Never `git checkout <file>` on a file with uncommitted work.** Used twice to
  undo a deliberate sabotage; it took the sabotage *and* the session's real
  edits with it (a `DATA_MAP` entry, then ~200 lines of new tests). The sabotage
  harness already restores in a `finally` — use that.
- **Two of this session's own guards were born dead**, both caught by breaking
  them. One was satisfied by a *comment*; the other's parser choked on a regex
  literal and silently ate 250 lines of the file it was checking. A guard that
  parses must be held to the same standard as the thing it guards.

---

**Where things stood, end of 2026-08-07 (SEVENTH session).**
Full account in [`archive/dev-log-2026-08-07.txt`](archive/dev-log-2026-08-07.txt),
sections 14–22. Everything below the horizontal rule further down is the
*previous* sessions' record: still accurate about the backend, kept because the
scars in it are load-bearing, but it is **history, not the frontier**.

### THE FOUNDATION PASS IS DONE. The carry model is the spine.

Two days went on one question — *"are there any other things that we fix on one
end and is still broken on the other?"* — and it had six answers. All six are
closed:

| was | now |
|---|---|
| **two carry systems** (`data.inventory`, `state.readerPocket`) | one: `data.carrying`, `{kind, ref}`, references never copies |
| `state` declared 10, assigned 55 | a guard; `UNDECLARED_STATE` is a written debt that **may only shrink** (46) |
| `chatOptsFor` private, unreachable from `lesson-tree.js` | in `ai/provider.js`, exported, guarded |
| `chapters` + `chapter_scans` **written by nothing** | `syncChapters()` keeps what the reader finds; migration 004 |
| Your Data said *where*, never *when* | three cards, and the claims are held against the code |
| a list of unwired queries reading as debt | written down: four should **stay** unwired (rule 7) |

**`data/carrying.js` is the spine now.** One table (`KINDS`) says what can be
carried and where each kind goes down; `PLACES` is derived from it. The cap is
20 and counts only what is **in hand** — a *"pick up later"* shelf sits outside
both the cap and the grounding, because *"what you carry is what a resident can
see"* has to stay literally true. Adding a kind there makes it work at every
surface that already accepts it, with nothing else edited.

**`data/lookup.js` is the one road to knowledge.** Every resident reaches the
Library the same way; the role decides only what it *does* with the result.
Books and published things may be searched; notes only when **you ask** —
`asked` is a deliberate press and is never inferred from wording.

### Built on it so far

- **The Study Table's tray** — works from the backpack, two books at once, one
  press to swap, carried notes beside the part they belong to.
- **The Computer**: `notes`, `notes <word>`, `carry <n>`, `carry`. Typing is
  now the fastest way to fill the backpack, and the loop closes — a note found
  in the terminal is on the table in the other room.
- **Books not divided yet** — the first panel on the chapter tables. Six at a
  time, longest first, **no bulk-scan button**: *"one step at a time is fine
  lets a user feel like he is contributing."*

### The list, in order

1. A resident's **knowledge gap becomes a book request**. The branch exists at
   `ui/residents.js:107` and fires only for a *title* search.
2. **Ask a resident to search your notes.** `groundingPlan(q, carrying,
   {searchMyNotes:true})` exists and **has no caller** — no UI yet.
3. **Records Hall search** (`recordCounts` would earn its place here).
4. **Public commentary** — publish a note against a book.
5. **Password boxes** in the Inheritance Hall — the *real* lock,
   `crypto.subtle`, PBKDF2 + AES-GCM, no dependency.
6. **The tutorial**, five stages. A design problem more than a coding one.
7. **Profile + the steward's inbox** (dev mode is an inbox, not a permission
   level).
8. **The Science Room.** The website **last**.

Small things worth closing on the way: `book_health` is a table nothing writes
(so `v_unshelved`'s health filter is inert); `tags` is a column and a GIN index
receiving `null`; note-versions in the database would be migration **005**.

### The working format, which earned itself

Pure module first (`npm test` holds it in a second) → **a derived guard, broken
on purpose** → a live suite that presses the real buttons → **read the .png** →
follow the loop to the other room → name things so they cannot be read wrong.

Two days produced **seven** cases where the check was the broken thing and
**four** real bugs found in a screenshot after the assertions passed. One test
block ran *after* the suite printed its verdict and reported "all clean" twice
while testing nothing. A guard nobody has broken is a comment.

### No beta cut

beta.5 is **built, verified and unpublished** at the steward's word. The honest
moment for beta.6 is after the tutorial — the first release where a stranger
could find their way around. beta.4's `.exe` is still in `release/` and is
**stale**.

---

*Below is the record from sessions five and six. The backend detail is still
correct; treat the "next" framing in it as superseded by the list above.*

**Where things stood, end of 2026-08-04 (FIFTH session).**
Full account in [`archive/dev-log-2026-08-04.txt`](archive/dev-log-2026-08-04.txt).

### THE PAVILION HAS A BACKEND ON EVERY MACHINE, not just this one

`electron/db.cjs` picks **Docker Postgres when the container answers and its
own embedded PGlite otherwise** — the choice sits *below* the named-query seam,
so both run the same SQL against the same schema from the same files in
`tools/`. The renderer cannot tell which, and must not try; only `dbStatus()`
names it, so a person can be told.

**`applySchema()` applies `schema.sql` + every migration to both homes on every
open** (2026-08-04, later the same day). Until then only the embedded one got
them: the container was seeded once by the `docker-entrypoint-initdb.d` mount in
`docker-compose.yml`, which fires only on an empty volume and lists `schema.sql`
alone. 002 and 003 reached this machine's container by hand; **004 would not
have reached it at all**, and the symptom would have been a named query failing
against a table that exists in one home and not the other, with every status
line green. Verified against the real container: a new migration created its
table there, invalid SQL surfaced as `status().schemaError` while queries kept
answering, and re-applying the real schema was a no-op (14 tables and views
before and after, `notes_fts` intact) — idempotency measured against real
Postgres, not just PGlite.

**Adding a migration is adding a file to `tools/migrations/`, and nothing
else.** The compose mount deliberately stays `schema.sql`-only: the entrypoint
does not recurse into a directory, so listing migrations there would be a
hand-maintained list that has to match one — rule 4's exact shape, and every
such list in this project has drifted.

**"Needs Docker" is retired as a reason to lock a feature.** Docker now buys
capacity for the book *text* (MinIO) and sharing one database between machines.
**Search comes with the app.** That is the reverse of what `CLAUDE.md` said that
morning, and the honest version.

**Search every note you have ever written now works** — the thing localStorage
cannot do, and the reason there is a database at all. The index *widens* the
existing substring filter rather than replacing it (one filter, two inputs, so
they can never disagree) and says so when it adds something.

> **Before the next cut, know this.** The **empty** database is now the common
> case, and two bugs hid there for as long as the only database was the
> steward's 294-book one: `hydrateFromDb()` returned early on zero rows so
> nothing was ever written *up*, and `notes.slug` is a foreign key into `books`
> inside a single transaction — one note on a seed book would have made *every*
> note unsearchable. Test against a **fresh** database, not this one.

**Measured**: 25 MB in the installer, 40 MB for an empty cluster, **1.5 s cold
open that happens behind the title screen** (painted in ~150 ms), 90 ms warm,
`searchNotes` in 1–3 ms at 5,000 notes.

### THE NAMED QUERIES WITH NO CONSUMER, AND WHICH ARE DELIBERATE

A list of unwired queries reads as debt. Most of it is not, and the ones that
are have a reason. Settled 2026-08-07 — **check this before "fixing" any of
them**, because wiring the wrong ones puts a second path over data the save
already owns, which is the `store.js` scar.

| query | verdict |
|---|---|
| `catalogue`, `searchBooks`, `searchNotes`, `records`, `upsertCard`, `upsertNote`, `upsertRecord`, `pruneNotes`, `ping` | **wired, and right** |
| `notesForBook`, `notesByPlace`, `noteCounts` | **LEAVE UNWIRED.** `gatherNotes()` already unions all six note sources exactly, instantly, and on the web build too. Rule 7: counting and grouping are what code does exactly |
| `unshelved`, `unshelvedCount`, `shelfCounts` | **LEAVE UNWIRED.** `books` mirrors `personalLibrary`, which is already in the save |
| `recordCounts` | **leave unwired unless the Records Hall grows a summary.** It answers a question nothing asks yet |
| `chaptersFor`, `needsChapters`, `chapterCoverage` | **BUILDABLE NOW, and worth it.** They were blocked until 2026-08-07 because nothing wrote `chapters` or `chapter_scans`; `syncChapters()` fixed that. These answer the one question JS genuinely cannot: *which of my books have no divisions* — **without opening all of them** |

**The test for "should this be wired":** can plain JS over the save answer it
exactly and instantly? If yes, leave it — a query is then a second path, not a
feature. If no — stemming, or knowing something about a book you have not
opened — it earns its place.

### `book_health` IS STILL A TABLE NOTHING WRITES

`v_unshelved` joins it (`COALESCE(h.status,'ok') <> 'dead'`), so that filter is
inert: the status is always absent, so the clause is always true. Not harmful
today, and honest to say rather than leave looking load-bearing.

It becomes real when something can mark a book dead — the obvious writer is the
reader failing to load a book's text, which is a real event with no record. Not
built. **Do not build a panel on `v_unshelved`'s health filter believing it
filters anything.**

Then `tools/migrations/004-note-versions.sql`, still unwritten.

> **A JS ARRAY IS NOT A VALID PARAMETER — normalizeParams() handles it now.**
> `[]`, `['a']` and `['a','b']` all FAILED on PGlite; `null`, `'{}'` and
> `'{a,b}'` all wrote. `tags` is the only array column the app writes and
> `syncNotes` passes null for it, so the Records Hall's was the first real
> array parameter in this project's history — and it silently wrote nothing.
> Fixed below the seam so both homes get a Postgres array literal.
>
> **Both halves measured now (2026-08-07, container up).** Every one of those
> six forms WROTE on the Docker home. So the two homes genuinely disagreed
> about the same named write — which is the one thing this design exists to
> prevent, and the reason the normalising has to live below the seam rather
> than at either adapter.
>
> It took a hand-written probe because `writeMany` returns `null` for both
> "failed" and "no bridge", and `status()` pings before reporting, so the
> successful ping wiped the evidence. `status().writeError` now SURVIVES a
> later good read, and `data/backend-trouble.js` owns the wording (DOM-free,
> unit-tested, write outranks schema). **A failed read is self-reporting; a
> failed write is not.**

`test/live/note-search.cjs` is new and **must be run under Electron** —
`env -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/live/note-search.cjs`.
The browser suites cannot reach a database and can only stub one.

**The two homes have two suites, and neither can stand in for the other.**
`records.cjs` and `note-search.cjs` redirect `userData` to a temp directory and
point `POSTGRES_PORT` at nothing, so they are always the **fresh embedded**
case. `test/live/docker-home.cjs` is always the **container** case — plain
`node test/live/docker-home.cjs`, no Electron, because `db.cjs` only requires
`electron` on the embedded path. It **skips loudly and exits 0** when the
container is not answering, and proves it does: run it with
`POSTGRES_PORT=5999` and it says so rather than quietly testing the other home.
A suite that goes green because the thing it tests is switched off is the house
failure mode wearing a tick.

**Built and green today:** the **Study Table** — a toggle on the Writing Desk
where you work a book one story at a time, naming the units yourself
(`data/marks.js`, hand marks outrank detection; 18 of 39 books find no chapters
at all, so it falls back to page-sized units and opens for every book).
Notes keep their history (`data/note-versions.js` — restore **appends**, never
truncates). A resident sits with you who has read the story actually in front
of you. A lesson drafts out of the work you did.

**`CLAUDE.md` was streamlined at the steward's request**; the long version with
the reasoning is at `archive/CLAUDE-full-2026-08-04.md`. The storage ceiling in
it is **measured, not guessed** — web ~9 books (re-measured 2026-08-19), desktop hundreds, and
**Docker buys capacity for the book TEXT, not search** (search ships with the
app). This paragraph said the reverse until 2026-08-04 and contradicted the
table three sections above it; if you find a third phrasing anywhere, the
measured table in `CLAUDE.md` is the one to trust.

**`overlays.js` is coming apart: 12,726 → 11,138.** Two cuts done
(`ui/residents.js`, `ui/lesson-tree.js`), **seven to go** — the order and the
method are in [`plans/OVERLAYS-SPLIT-PLAN.md`](plans/OVERLAYS-SPLIT-PLAN.md).
Move the block verbatim, satisfy its outward calls with `initX()` shims, and
leave the window-export block in `overlays.js`, which owns it.

> **Before the next cut, know this.** The same bug crashed the Learning Tree
> cut twice — `stopSpeaking`, then `NOTE_SELECT_STYLE` — and **neither
> `node --check`, `npm test` nor `npm run build:beta` said a word about
> either.** A free identifier is legal JavaScript until the line runs. Both
> took driving real Chrome at the app to find. `npm test` now checks that
> every `ui/` module resolves every name it *executes*; **five versions of
> that check were wrong first**, each found by breaking it on purpose. Do not
> trust a green suite on a fresh cut until you have opened the app.

> **0.1.0-beta.5 IS BUILT AND VERIFIED, NOT PUBLISHED** (2026-08-04).
> `release/Sand Pavilion Setup 0.1.0-beta.5.exe`, 101 MB, hash
> `E955FBE6A75B1219F83ED45287375C91E7602EF575D27BD71138E86D0AA72A28`.
> beta.4 was built earlier the same day and **never published or tagged**; its
> `.exe` is still in `release/` and is now STALE — do not publish that one.
> `packaged-boot` says SHIPPABLE and `verify:release` says the docs match the
> artifact. **Publishing is a human action** — the command is in
> `plans/SHIPPING-THE-BETA.md`, and beta.3 is still the published release.
>
> The build number is now **derived** from `package.json` by `vite.config.js`
> (`__APP_VERSION__`); it had already drifted a version behind as a literal.
> `verify:release` checks the derived form and was broken on purpose.

**The immediate next three, in the steward's stated order:**

1. **The Learning Tree as a real visual tree** — his words, *"like a visual
   tree or like a game tallent menu."* `plans/LIVING-TREE-AND-DISCUSSION-PLAN.md`
   §2: the prerequisites exist in the data and are invisible in the drawing.
   Step one is an SVG edge layer behind the existing cards.
2. **The Course Board as a traditional website** — headed sections, a real
   index, less game-panel chrome.
3. **The Monk's role** — *"help people find there intention with the 8fold
   path… to be able to teach is a supreme gift where a pratitior learns the
   most."*

Also open, and named so it is not lost: `tools/migrations/004-note-versions.sql`
(planned in stage 1c, never written), stage 1d's lecture script / slides /
personal book of notes, and the beta build — `verify:release` is **correctly**
failing on an `.exe` older than the source.

**Two Caravan scripts are dead and now say so out loud** (2026-08-04).
`tools/caravan/promote-draft.py` and `push-fulltext.py` both wrote to the
Supabase project deleted 2026-08-02, and both still *asked for a
`SUPABASE_SERVICE_ROLE_KEY`* — sending anyone who ran them off to hunt for a
credential that cannot exist. They now stop first, with the real reason and the
path that works. Two details worth keeping:

- **`promote-draft.py` kept its useful half.** It still parses a draft, still
  refuses one saying `TODO` — the provenance-first rule made executable, and
  the thing `PROTOCOLS.md` Pathway B step 4 tells you to run — then prints
  every field and stops without writing or moving anything. Killing the
  validator along with the dead push would have removed the only automated
  check on the rule this project cares most about. (I did exactly that first,
  then put it back.)
- **`push-fulltext.py` stops before the MinIO upload**, so it cannot leave an
  orphaned object in the bucket with no catalogue row pointing at it. Its guard
  originally sat *after* a MinIO credential check, which meant a missing
  password answered first and blamed the wrong thing.

Rewriting both against local Postgres + MinIO is real, well-scoped work: the
writes they need already exist as named queries in `electron/db.cjs`. Until
then the in-game path (drag a `.txt`/`.epub` onto the window, or the Caravan
Desk) is the only one, and per the steward it is the one that matters:
*"the books i downloaded will be the main pathway people use."*

---

**Read `plans/SHIPPING-THE-BETA.md` first** — one file, how to hand it over,
and "the first ten minutes" (the path the beta is actually built around and
held to). `plans/done/BETA-PREFLIGHT.md` is the older checklist; its three headline
risks were closed on 2026-07-28 and it says so at the bottom.

**Where things stand, end of 2026-07-28:** beta.2 is cut, verified, **installed
and used** — the last genuinely unverified thing is closed. Everything is pushed;
the repo is **still private by choice**. The next action is making it public and
cutting the Release.

**Where things stand, end of 2026-08-03 (FOURTH session) — read this one.**

**THE PAVILION HAS A BACKEND.** Local Postgres in Docker beside MinIO, and
the split that governs everything from here:

```
MinIO      the book TEXT        296 texts, 168 MB
Postgres   the KNOWLEDGE        294 books, 6,361 chapters, notes, records
localStorage  YOUR day          days, notes, courses, progress
```

The reason, in the steward's words, and it is sharper than "local-first":
**Supabase did not allow AI integration on the backend.** A resident should
ASK a question of the library, not be handed a pasted list and left to guess.

**What went in**
- `docker-compose.yml` + `tools/schema.sql` (books, chapters, health, scans)
  and **numbered migrations** — 002 notes (with full-text search), 003 the
  Records Hall index and `hidden`. Every migration is re-runnable and was
  applied **twice** to prove it.
- `electron/db.cjs` — **named queries only** (the renderer asks for
  `'unshelved'`, never SQL) and **fails soft in 27ms** with the container
  stopped.
- `store.js hydrateFromDb()` — pulled ONCE at boot because every
  `allDocs()` downstream is synchronous and mid-render. **It MERGES UPWARD:**
  a shelf the visitor assigned always beats a NULL, and the save's real cards
  are written back up. Guarded by `test/live/backend.mjs` (12 checks),
  sabotage-verified.
- `pg` is the project's **first runtime dependency**. `dependencies` was
  empty; that was a deliberate break, not a shrug.
- **The chapter finder, rebuilt** against the steward's real 296 books rather
  than the six in the seed. Across all of them: **0-chapter books 135 → 88,
  working books 106 → 160**, and Epictetus' *Discourses* — the reported
  "still the first four chapters" — went **4 → 89**, verified in the app.
- **Quill looks things up** instead of reciting a catalogue. An empty search
  is now real information, so "not on these shelves" is a fact he may state.

**Three of this session's own guards were born broken and were caught only by
deliberately breaking the thing** (rule 2, earning its keep for the fifth and
sixth time this week). The worst: the prompt-budget guard parsed apostrophes
in COMMENTS as string quotes, so every token figure it ever printed was wrong
in both directions. Fixed; the numbers in it now mean what they say.

**THE RULE THAT DID NOT CHANGE, and is tested:** the app runs with every
container stopped. Seed + localStorage is a complete Pavilion. `CLAUDE.md`
now states how that coexists with a real database — *a feature that needs it
is ABSENT without it, never DEGRADED*, because two code paths means the one
you test is not the one that runs.

**The Writing Desk was rebuilt on 2026-08-03 (fifth session)** — all four
steps of `plans/done/WRITING-DESK-PLAN.md`. It was a day planner with one AI panel
hardcoded to the Steward while your notes, your book and a drafting lesson
lived in three other rooms. It now carries the pocketed book (write a note on
it without leaving), a resident picker derived from `roles.js` with one thread
each, your older notes including the resurfacing rule, and a lesson drafted
into a note that reaches the tree only when you press. See the section above
for the code map.

**The Learning Tree serves a teacher now** (2026-08-03,
`plans/THE-TEACHERS-TREE-PLAN.md` gaps 1–3). A lesson can name a **set text**
(`node.book`), and any step that mentions a chapter or page becomes a door —
**detected** from natural wording in `data/lesson-doc.js`, never a syntax, and
absent rather than guessed. `openLessonReading()` resolves a chapter through
the same marks the reader and notes use: **"chapter N" is the Nth mark**, an
index and not a stored field, which is the bug that made every door land on
page 1. A lesson leaves as Markdown or one self-contained HTML page
(`exportLesson()`), and a published lesson finally lands in a colleague's
**tree** rather than as prose in their notes (`takePacket()`'s `lesson`
branch). `test/live/teacher.mjs` drives all of it with **no AI connected**.

**A HOSTED MODEL IS NOT A LOCAL ONE, and `isCloudModel()` in
`ai/provider.js` is the only place that decides.** Ollama lists its hosted
models in `/api/tags` beside the real ones; on 2026-08-03 `bestLocalModel()`
returned `gpt-oss:20b-cloud`, meaning the Monk's standing "largest local
model" rule would have routed his conversations to a server while the title
screen said *running on this device alone*. Two signals — the name (`:cloud`
or `-cloud`) and the size (a hosted entry is a ~300-byte manifest) — because
the previous name-only rule went stale. Never add a second copy of that test.

**But hosted models are OFFERED, never taken** — the correction to that same
fix, which had left a laptop with no local model unable to use the Pavilion at
all. They appear in the connection's model picker in their own ☁ group, are
never auto-picked and never reach the Monk, and a deliberate choice is honoured
and labelled. `p.usingCloud` drops "(local)" from the connection name, because
the status line read *"Connected to Ollama (local) · gpt-oss:20b-cloud"* — the
exact claim the guard exists to prevent, on the title screen.

**And a laptop is the normal case for the beta's testers.** Ollama's hosted
models reach the app through the same local endpoint with **no API key**:
`ollama signin`, then `ollama pull gpt-oss:20b-cloud`. Measured at 0.64s where
a local 9B takes many seconds.

**What's next, in order:** hand-marked chapters for the 88 books that still
find none (`source='hand'` and `confirmed` already exist in the schema and
nothing writes them); the real-library sweep promoted to `tools/chapter-sweep.mjs`
so "how does this do on the actual library" is one command; then the launch
mechanics — `npm run verify:release` currently FAILS correctly (the installer
is older than the source), so: `build:beta`, `electron:build:beta`,
packaged-boot, and `plans/BETA-RELEASE-NOTES.md` updated. After that: the
sorter on `v_unshelved` (twenty at a time, resumable, allowed to say UNSURE —
mostly deletion now); the notes and records tables actually filled; the rest
of the residents given lookups the way Quill has one.

**And still, unchanged and still the most important line here:**
`0.1.0-beta.3` has **zero downloads**. All of the above makes the steward's
own Pavilion better, which is a real goal he named. It does not put it in
front of a second person, and nothing in this repo can.

**Where things stood, end of 2026-08-03 (THIRD session).**

Round 5's list, taken in order, and the day's lesson is in #45 below: **the
first time a real model was pointed at one of the prompts that had only ever
run on its no-AI path, it was confidently making things up.**

- **Chapters (#41) — fixed, and the diagnosis was too generous.** The old
  scan read the first three lines of a 1,400-character page. It did not find
  "the first four chapters"; it found **zero** of the Dhammapada's 26 and
  **zero** of the Gita's 18, both of which ship in the welcome packet. Now
  26 and 18. The written cure (parse the Contents, find each name's second
  occurrence) had to be **inverted after measuring it**: chapter titles are
  ordinary words, so name-matching lands on page 1. The **body** is the
  authority on pages, the **Contents** on names. `data/chapters.js`, pure
  logic, tested against the real books. Books with no chapters now *say so*.
- **A note knows its chapter.** `ch. 5 · page 8`, and `ch. 5 of 26` in the
  reader as you move.
- **Per-book notes (#42) — built.** From the reader or the Books filter;
  grouped under real chapter headings, in the book's order.
- **Prompt weight (#43) — trimmed, and the real weight was elsewhere.** The
  Investigator's prose came down 1,409 → 1,187 tokens with no rule dropped.
  But two blocks in the same prompt pasted *everything* every message: every
  seeded investigation with its full grounding note (~430 tokens before you
  do anything), and every Science/Hindu book with its full summary, growing
  without limit. **That is the Quill catalogue bug, still live in the Hall.**
  Both bounded now — ~533 tokens saved per message, growth gone.
- **#45 — the pre-notes were lying.** Asked for pre-notes on the Dhammapada,
  `ornith:9b` wrote *"grouped into five thematic chapters"*. It has 26. On a
  431-character Tao Te Ching blurb it invented an author, a technical term,
  and **a quotation** — with "never invent a quotation" in the prompt it had
  just been given. **A rule the model must notice it is breaking is weaker
  than a fact it is simply given**, so it is handed the real structure
  (`bookStructureBlock()`, built on the chapter work above) and told the
  thinness in numbers. Re-probed: *"51 pages across 26 chapters"*, and *"the
  text itself is not here."*

Four guards added, each verified by deliberate sabotage — and **one was born
broken**: the prompt budget called `briefTokens()` (which takes text) with a
character count, measured the length of the number, and reported 2 tokens for
every resident. It passed against a prompt padded with 2,000 characters. Rule
2 caught it. That is the third inert guard this repo has found this week.

**The next real information is still one other person's first ten minutes.**
Nothing above changes that. The town square is the likeliest thing to produce
one, and it needs the identity keypair first.

**Where things stood, end of 2026-08-03 (second session).**

A long day, and the shape of it is worth keeping: **the steward found every
bug by using the thing, and several had passed every automated check.** Two of
those were invisible-by-construction and are the ones to remember:

1. **Ollama runs every model at `num_ctx` 4096 unless told otherwise.** We sent
   `num_predict` and never `num_ctx`, so a 7,279-token request was evaluated at
   2,050 and the model answered "I am Llama, by Meta AI" — having been told, in
   the first line it never saw, that it was the Investigator. **The resident's
   identity was being deleted before the model saw it.** Sized per request now.
2. **A patch script aborted before writing, so an import never landed while the
   code calling it did.** `node --check` passed, the build passed, `npm test`
   passed, and the reader's full text was dead. `npm test` now walks every
   `data/*.js` export and fails if `overlays.js` calls it without importing it.

Built today: the study chain (note → lesson → a path you walk → Today; book →
dissection → investigation), the roles cleaned up from one table with a
directory for the visitor, the Steward recast as the workhorse with real
pre-notes, the Reference Desk (`ref`), retrieval (BM25 over a book's own
pages), and the catalogue brief that stops the librarian getting worse as the
Library grows.

**Tomorrow's list lives in `plans/BETA-TESTING-FEEDBACK.md` Round 5** — chapters
via the table of contents (#41) is the one to take first, and the diagnosis is
already written. **What to poke at is in the same place**, and the honest
headline there is that the dissection lenses, the pre-notes and every reworked
prompt have only ever been run on their no-AI paths.

**And still: beta.3 has zero downloads.** Everything above is more good work
that no second human has seen. `MAKING-AND-THE-OPEN-HARDWARE-COMMONS.md` now
opens with the reason a **town square** — a free page for anyone with something
to show — is the likeliest thing to change that, and it is a small build.

---

**Where things stood, end of 2026-08-03 (first session) — the study chain.**

**The chain now runs.** `plans/done/THE-STUDY-CHAIN-PLAN.md`, built in one session from
real use. The diagnosis is worth keeping in front of you because it is the
shape of most of what is still wrong anywhere in this codebase:

> Everything in the Pavilion **produces** something. Almost nothing that gets
> produced can become the **input** to the next thing.

Three joints were missing and every room on either side of them already worked:
a plan drafted by the AI died as text in a note; nothing in the app knew which
lesson you were actually *on*; and a book on your own shelf could not become an
analysis you keep. All three are joined now — **note → lesson → a path you are
walking → ☀ Today**, and **book → dissection → investigation**. `data.study`
is one field; a book dissection is a `data.hall.dissections` entry that knows
its book. No new store was invented for either, on purpose.

Guarded by `test/live/study-chain.mjs` (33 checks) and the `plan-to-lesson.js`
cases in `npm test`. Both were verified by deliberate sabotage, per rule 2.

**Still true, and still the most important line here:** `0.1.0-beta.3` has
**zero downloads**. Everything above is more good work that no second human has
seen. The chain being built does not change what comes next; giving it to one
person does.

---

**Where things stood, end of 2026-08-02.**

`0.1.0-beta.3` is **published and verified** (asset digest matches the hash in
the notes) and has **zero downloads**. That is the honest state of the project:
everything built for other people — the welcome packet, the feedback composer,
the release page, the guides, the first-ten-minutes flow — has still never met
a second human. The steward's call is to polish before promoting, which is
right. But the next real information comes from one other person's first ten
minutes, not from any list in this repo.

**The day's lesson, and it is now the first thing `CLAUDE.md` says: every
serious bug found on 2026-08-02 was found by LOOKING.** None were found by
reasoning. A Lab that was built and unreachable, three panels that could not be
dismissed, a staircase that was only a sign, an Index that hid the shelves the
steward had just spent an evening making, a documented drop gesture that did
nothing anywhere. All of them found in about ninety seconds of walking around,
by a person, after passing tests written by me.

**Closed on 2026-08-02:** every finding from the first real sorting session
(#34–#40), the drop-anywhere lie (#33), book bundles end to end with a real
welcome packet, the Stacks learning custom shelves, Security 101 — and with it
**the last `status:'planned'` stub in the Learning Tree. Every lesson is real.**

**Genuinely open, in the order I would take them:**
0. **Walk the chain yourself before anything else** (added 2026-08-03). Take a
   real book off your own shelf, dissect it over two sittings, make a plan from
   what you found, put it in the tree, pick it up, and see whether ☀ Today
   offers you the right thing the next morning. It passes 33 live checks, which
   is not the same as being *good*, and the seams between rooms are exactly
   where this project's bugs have always been.
1. **Give it to one person.** Not a public push — one person who will say when
   they are confused. Everything else is guessing.
2. **The pool door in-game** (`BOOK-BUNDLES-AND-THE-POOL.md` B2) — 75 MB sits
   in MinIO and cannot be seen from inside the Pavilion.
3. **`pull-fulltext.py`**, through the S3 API. The symmetrical half of
   `push-fulltext.py`, and the reason is recorded in `make-bundle.mjs`: reading
   the pool by poking at MinIO's files worked and returned corrupt text.
4. **Piper for voice** (`VOICE-PLAN.md`). The OS voices got the steward most of
   the way — Windows' Natural voices, which are installed and never found.
5. **The macOS `.dmg`** — never built. CI can do it on a `v*` tag.
6. **`overlays.js` is ~10k lines.** *(**12,966** as of 2026-08-10 — this entry
   was written when ~10k was true and did not move with the file.)* No bug has
   ever come from that, the pure logic is already out in `data/*.js`, and there
   is a map at the top with a test keeping it honest. When it is split: by room,
   one at a time, while already working in that room. Never as a big-bang
   refactor. **That instinct was right and is now the actual plan** — the order
   in `plans/OVERLAYS-SPLIT-PLAN.md` is derived from `data/places.js`'s `scene`
   field, which is literally "by room", and five regions are already out.

**2026-08-02 — the Science Hall gained the Bench, and the research room finally
has a real subject.** The steward brought a concrete project — *build a universal
TV remote from scratch* — as the beta test `RESEARCH-ROOM-PLAN.md` always said
electronics should be. The reading list, the six-stage ladder, the parts, and the
five investigations it will produce are in
[`plans/UNIVERSAL-REMOTE-PROJECT.md`](plans/UNIVERSAL-REMOTE-PROJECT.md), along
with an honest audit of what the Hall supports today.

That audit's first finding is built: **a build had no home.** Self-experiments
are `a practice + one 1–5 measure, daily` — right for meditation, wrong for
making a thing. So the **Bench** (`data.hall.builds`, in the Hall under
self-experiments) logs *what I expected → what I did → what actually happened*,
and does it in **two phases on purpose**: the prediction saves alone, and only
then is the result half reachable. There is no path to edit a guess after the
fact. Guarded by `test/live/bench.mjs` (12 checks) because that property could
rot into one all-at-once form and still look perfectly fine.

**Then, same day, three more of that audit's gaps closed** — datasheets, paper
books, and the room:

- **A shelf entry now has a `kind`**: a book, 📄 a paper, ⚙ **a datasheet**
  (carrying a `part` number), or 📕 **owned on paper**. Set from a dropdown in
  Your Library; `setBookKind()`.
- **Datasheets get a lookup, not a browse**, because nobody browses one: `ds` at
  the Computer lists them by part, `ds <part>` opens the thing. `ls` gained a
  three-character kind column.
- **Books you own on PAPER** — no text here and never will be, which is the
  honest part. They stay findable and citable, and **`referenceShelfBlock()`
  tells the Computer, the Tutor and the Investigator that you own them**, so the
  answer can be *"you have that one, chapter 4, go and look"* instead of a worse
  explanation from memory. That is the whole reason the kind exists.
- **🔬 The Lab** (`openLab()`) — the gathering view: builds, datasheets, the
  paper shelf, investigations, experiments. It **owns nothing**; every count is
  read live from where the thing lives. This is `RESEARCH-ROOM-PLAN.md` Phase 1
  ("My Research") and the Hall plan's L1 room, both at once.
- **It cost no new building.** The Workshop's Unfinished Floor already carried a
  MAKER'S BENCH placeholder promising *"a home for real-world physical projects
  — a build, a repair."* That is what got built, so the placeholder **opened**
  rather than a room appearing beside it. `scenes.js` keeps the sprite key
  `makersbench`; only the visible name changed to THE LAB.
- Fixed in passing: the reader printed the literal word **"undefined"** under the
  title of every book added by hand (no `source_url`). Guarded, and tested.

**Guards:** `test/live/lab.mjs` (16 checks) and `test/live/bench.mjs` (12).

**One gap left from that audit:** the **Electronics track** — 201 is three
`(planned)` stubs and there is no 301. The six-stage ladder in the project file
should *be* that track. (The fifth item — a hard, measured exemplar investigation
in the Hall — is best written once the steward has actually run one.)

**The one open platform gap: macOS.** Most of the first testers are on Macs and
the `.exe` is Windows-only. A macOS app cannot be built on Windows, so there are
three answers, in [`SHIPPING-THE-BETA.md`](plans/SHIPPING-THE-BETA.md): the web
build (works today, auto-deploys from `main`), CI
(`.github/workflows/build-installers.yml`, both platforms on a `v*` tag), or by
hand on a real Mac ([`MAC-BUILD.md`](MAC-BUILD.md), written for someone with no
context).

**The three gates to a real beta** (nothing large):
1. **[done 2026-07-28 — ⚠ SUPERSEDED 2026-08-10]** The welcome-packet decision
   was resolved by honesty rather than bulk: a seed of **27 texts** (6 complete
   source texts, 11 written for the Pavilion including three guides, 10 classics
   carried as summaries that said so in the reader and invited the real book).

   **All 27 were deleted on 2026-08-10 and `SEED_LIBRARY` is now `[]`.** Kept
   here because the *reasoning* still stands and got sharper — honesty over
   bulk, taken all the way. The welcome packet is now a **document**
   (`docs/BOOKS-TO-SOURCE.md`), not a payload. Do not read the count above as
   current; nothing ships on the shelf.
2. **[done 2026-07-28] The installer is cut** — `release/Sand Pavilion Setup 0.1.0-beta.2.exe`,
   and it is the first one ever verified as an *artifact* rather than as
   source. Before it, the packaged app **did not boot at all**: no
   `vite.config.js` meant absolute asset paths, which resolve to the
   filesystem root under `file://` — a title screen with a dead button and
   nothing behind it (`BETA-TESTING-FEEDBACK.md` #17). Always run
   `test/live/packaged-boot.cjs` before cutting another.
   **Never the plain `electron:build`**: that reads `.env.local` and bakes this
   machine's Supabase URL and key into the installer. `scripts/verify-beta-build.mjs`
   now runs inside both beta scripts and fails the build if a cloud host, a
   JWT-shaped string, a Supabase key or MinIO credentials survive into the
   bundle (added 2026-07-28, after a network probe caught a dev build calling
   Supabase on startup — `BETA-TESTING-FEEDBACK.md` #16).
3. **[done 2026-07-28] The install test** — downloaded from GitHub, installed,
   opened, used. Both origins now hold saves (`localhost:5173` for dev,
   `file://` for the installed app) and neither disturbs the other, exactly as
   predicted. Before this, the machine had a broken **0.0.1 from 8 July** whose
   localStorage held *nothing* under `file://` — disk-level proof the packaged
   app had never once run (#24).

**Test the artifact you ship, not the one you develop in.** The single most
expensive lesson of 2026-07-28, learned three times in one day: the packaged app
had never booted (#17), a plain build shipped this machine's cloud keys (#16),
and the deployed *website* was phoning Supabase while the README promised it
didn't (#27). All three were invisible to every existing test and obvious within
minutes of running the real thing and watching what it did. Both build paths now
carry `scripts/verify-beta-build.mjs`, and `vercel.json` pins the deploy to
`build:beta` so the promise is enforced where it is made.

**When a local model gets something wrong, ask it something smaller** — the
standing lesson from 2026-07-28 (`BETA-TESTING-FEEDBACK.md` #15). The lesson
draft was one call asking for five labelled fields and returned one step; split
into a chain of single questions it returns five, and the person watching gets a
"6 of 8" progress line and a Stop button instead of a spinner. Same cure for the
librarian's sort (sixty titles → eight at a time). Prefer a smaller ask to a
cleverer parser; it is usually the better *interface* as well as the more
reliable prompt.

**Then:** hand it to two or three people and let `BETA-TESTING-FEEDBACK.md`
fill up.

**Real but optional depth, each with a plan:** per-resident model assignment
(`BETA-LAUNCH-PLAN.md` #3 — still doesn't exist; `detectAI()` picks one
connection for everyone); voice *in* (`SpeechRecognition`); the Science Hall's
physics/electricity sandbox; the five sketched Workshop rooms; character
customization; the visual polish tail.

**Structural, and harder the longer it waits:** the move off Supabase
(above), and the seam between this personal instance and a lean shareable one
(`TOOL-COMMONS-PLAN.md`).

**Built late 2026-07-28, and the reason the rest matters:** `☀ Today`
(`data/the-day.js` + the pause menu) answers *"why open this today?"* — at most
five things actually waiting, each one press away, computed on open from saved
data with no AI and no network. **Sebastian's stand-up** delivers them one at a
time instead of presenting a form. `plans/done/WHY-OPEN-IT-TODAY-PLAN.md` holds the
diagnosis they came from — three complaints that turned out to be one problem:
everything here was a place you *could* go and nothing was *waiting for you*.
**The next move is not more building — it is using it for a real day**, because
every remaining item is better designed after that than before it.

**The positioning decision, 2026-07-28** (`plans/TRUST-LEVELS-AND-GATEWAYS-PLAN.md`):
**the website is the commons, the installed app is your Pavilion.** Different
things, different jobs — the site is a library you visit, the app is a house you
live in, and ownership is the point of the split. The commons site is *additional,
never a replacement*: do not remove the playable browser build, which is currently
the only Mac answer. Same plan covers cloud gateways (the provider layer already
speaks `ollama`, `openai-compatible` and `anthropic`, so it is presets and
task-routing, not protocol) and the green/yellow/red badge — where the colour
answers exactly one question, *what leaves this machine*, and red means "we cannot
honestly say", never "you are compromised", which nothing can detect from inside.

**Two plans written 2026-07-28 that shape near-term work:**
`plans/CAPTURE-PATHWAYS-PLAN.md` — bringing a page you're reading into the
Pavilion, with the load-bearing decision that **extraction is deterministic
Python (a Caravan connector), never an AI job**; the model only ever sees clean
text. And `plans/ONE-STEP-AT-A-TIME-PLAN.md` — Sebastian and the Learning Paths
as chains of small asks rather than forms and walls, generalising the morning's
lesson-drafting fix into a house pattern. Its first item (Sebastian's stand-up
as a chain) is the highest feeling-per-line-of-code change currently available.

**The longest-horizon thinking** is `plans/OPEN-COMMONS-PLAN.md` (2026-07-28):
sharing what you build, an AI representative that filters for *you* rather than a
platform filtering at you, provenance-not-verdicts on downloads, and reading the
internet into your own Library. Written as a plan, deliberately unbuilt — every
line of it is better designed after real users than before them.

**The master roadmap** is `plans/PLATFORM-ROADMAP.md`; the north star, stated
by the user, is *ease, direction, and turning knowledge into use* — the
tie-breaker for what gets built next.

**At session end:** append to `archive/dev-log-YYYY-MM-DD.txt` and update this
file's "What's next" to match reality. Commit only when asked; the project
commits straight to `main`.

---

*Everything turns to sand, so give it away first.*
