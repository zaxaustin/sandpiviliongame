# Tomorrow, and the two weeks after: the overlays split, made safe for agents

*Written 2026-12-20 (evening), from four agents' reports and the lead's
review. The steward: "lets get ready to tackle more of the overlay cleanup
using the modular system … I will trust your judgement on what needs to be
done to make the codebase better … see what others are doing … lets swarm".*

Read with [OVERLAYS-INTO-THE-MONOLITH.md](OVERLAYS-INTO-THE-MONOLITH.md) (the
method, unchanged: **a panel leaves `overlays.js` only after its system owns
its writes**) and [HANDOFF-2026-12-21.md](HANDOFF-2026-12-21.md) §E (agents on
overlays.js). This file **corrects §E's pilots** with what the census measured
and **adds three safety rails** the research says agent extractions need.

---

## What the swarm found, in one screen

| agent | what it changed in the plan |
|---|---|
| **Overlays census** (read-only) | `overlays.js` is 14,761 lines; **131 of the ratchet's 145 writes are in it**. The pilots' line numbers and suites in §E were stale or wrong (below). **The ratchet undercounts**: writes through an alias (`const e = data.x…; e.y = …`) are invisible, so "ratchet at 0" ≠ "owns its writes". Smoke's ReferenceError guard did not follow panels into `systems/*/ui/` (**fixed 2026-12-20, `6a1151b`**). Init wiring for the whole file sits *inside* the Writing Desk region (L6012–6248). |
| **Code-health audit** (read-only) | 14 findings ranked by harm. **#1: an unreadable save was silently overwritten by an empty one: fixed 2026-12-20 (`65b7500`, `test/live/save-safety.mjs`)**. The rest are the backlog below. |
| **Refactoring research** (web) | LLMs don't copy-paste, they re-type from memory, so a "verbatim" move by an agent is not verbatim. **Build a deterministic mover first.** Agents delete assertions to go green, so **lock the oracles mechanically**. Metrics get gamed, so **read every diff that lowers the ratchet**. |
| **Product research** (web) | Ten ideas, five things not to copy (below, §5). The strongest evidence it found is for **retrieval practice**: testing yourself, not rereading, is what builds understanding. |
| **Golden-master builder** (worktree) | `test/live/panel-snapshots.mjs` (E1). *To be reviewed and merged first thing; see S0.1.* |

---

## 1 · S0, tomorrow morning (the lead; nothing moves yet)

1. **Review and merge the golden master (E1).** Check it against the research:
   pin inputs, don't scrub output (clock, seeded `Math.random`, locale); **do
   not collapse whitespace** (in a verbatim move a whitespace diff is real);
   recording is a separate command from comparing; prove it red by changing
   one label. If it stores one big `panels.json`, consider one file per panel
   (a reviewer can read a small diff). `innerHTML` does not see listeners or
   closures, so the window-export guard and the behaviour suites stay.
2. **Build `tools/move-region.mjs`, the deterministic mover.** Parse with
   `acorn`, cut the region by `node.start`/`node.end` (byte-identical by
   construction, never re-printed), find its free identifiers with
   `periscopic` or `eslint-scope`'s `through`, and write the import lines,
   the `init<Name>(deps)` shim and the window-export list. **Reaching outside
   is right here and is said so:** correct scope analysis is not reasonably
   hand-buildable, and these are devDependencies that never ship. Names
   inside template-string `onclick="…"` are invisible to scope analysis, so
   the inline-handler guard stays the check for those. Prove it: move a
   region, move it back, and `git diff` is empty.
3. **Re-anchor `test/sabotage/architecture.mjs`** off `export function
   openCalendar(){` (L19, L70) and `data.waypoints.unshift(` (L73) onto frame
   lines that will not move. Otherwise P1's agent would have to edit a test,
   which its brief forbids. Do it in the lead's commit, before P1.
4. **Make the ratchet see alias writes, or say it can't.** Either count
   `persist()` calls per region as a second number the review reads, or add a
   check for the alias pattern. Until then, every pilot's step 1 audits each
   `persist()` in its region by hand.
5. **Lock the oracles (needs the steward's OK, as it is a settings change).**
   A `PreToolUse` deny rule so an extraction agent cannot edit `test/**` or
   `test/snapshots/**`. Prose in a brief is not a lock (Beck: agents delete
   assertions to go green).

## 2 · The pilots, corrected (one per session, one agent, reviewed)

| # | region (current lines) | system | commands first | ratchet | suites (and gaps to fill first) |
|---|---|---|---|---|---|
| **P1** | **Calendar, L1241–1417** (not 1217–1400). Leave `sendChatMessage` L1421–1534 behind: it is Residents code under the calendar's header. The L1418 tombstone holds the map's only "Sebastian's reminder" anchor, so move the anchor with it (smoke L1047). | today | `Today.removeEvent(id)` (revert needs a **re-insert** branch, at its old index) and `Today.setRemind(id, on)` (into `RESTORES`). The 🎯 pieces stay in `ui/watch.js` (Residents) and reach the panel through `deps`, never an import. | 145→144 | sebastian-calendar, today-commands, sebastian-watch, butler-bar, dogfood-walk, panel-snapshots. **Gap: nothing clicks Remove or the 🔔 toggle.** Add those clicks first, with an Undo check (that is also audit #7). |
| **P3** | **Still Open L3474–3492 + Upcoming L10271–10305** | today | none (read-only) | 0 | preflight only. Snapshots carry it. Needs `sparkCardHTML` (L6507) and `upcomingIcon` (L6599) through `deps`; keep `window.__spOpenUpcomingItem` verbatim. |
| P-Day | **THE DAY L7676–7819** | today | none | 0 | first-week, living-tree, study-chain |
| **P2** | **The Log + Paths L10307–10461**, plus `sendLogEntryToToday` (L11466–11481, inside the Bequest region) | today | `addIdea, removeIdea, ideaToPath, ideaToDay, addPath, addPathStep, setPathTitle, setPathWalked, removePath`; `revert()` learns `ideas` and `paths`. **`updatePathField` takes a field name from an onclick: the command whitelists `title`.** | →137 | **No suite opens the Log, and none touches paths beyond preflight.** Write `test/live/paths-log.mjs` first. |
| R1 | Records Hall + Activity Log | records | none | 0 | records.cjs, preflight |
| R2 | Inventory / backpack L14239–14554 | records | `carry(kind,key)`, `setDownCarried(key)`, `setAside`/`takeUp`, `dropStale()`; `carryMigrate` belongs in storage migrations | →126 | backpack, terminal-carry, study-tray, resident-reach.cjs, carry-grounding |
| R3 | Your Notes: **commands and routing only** | records | `setNoteMeta`, `setNoteReach`, `updateNote`, `deleteNote` | →115 | note-search.cjs, note-authorship, notes-by-book, study-chain |
| R4 | Your Notes: the verbatim move (797 lines) | records | none | 0 | same as R3 + writing-desk |

**Deferred, on purpose:** Stand-up (no live suite: write one before touching
it). The Writing Desk (~1,270 lines, writes four systems) waits until the init
wiring inside it (L6012–6248) has been gathered into the frame. The chat stack
waits for `Records.setChatNote` and `addCourse` going to Learning.

**Cheap cleanups any session can take** (census §5d–e): dead `hideChatPhone`
L634, `forgetChapterCache` L5279, `unrecognizedDropProject` L11523 (its write
is −1 on the ratchet), the no-op `renderManageLibraryLegacy` L14175, and the
unused `export { setSebMode }`. Also refresh the file's own map, which still
says "~13,000 lines" and anchors "Activity Log" on the menu.

## 3 · The extraction agent's protocol (replaces HANDOFF §E2's brief where they differ)

- **One region, one worktree, one branch, one reviewed merge.** The steward's
  decision: "one at a time, reviewed".
- **The agent never re-types a moved block.** It runs `tools/move-region.mjs`
  and then fixes up the seam only.
- **Commands before the move**, each with its undo and its checks in
  `test/systems/commands.mjs`. The agent reads every `persist()` in the region,
  not only the ratchet's count.
- **Stop and report, never "fix":** any red test, any snapshot difference, or
  any test that would need editing to pass. Never regenerate snapshots.
- **Evidence, not claims:** the report pastes the commands it ran and their
  last lines.
- **A second, read-only reviewer agent** (`Read, Grep, Glob` only) reads the
  diff before the lead does.
- **The lead's review:** `git diff --color-moved=dimmed-zebra main...<branch>`,
  where anything that isn't grey is the review list and should be only imports
  and the `init(deps)` wiring. Then: the ratchet moved for the right reason
  (no write relabelled); `systems/<x>/index.js` doesn't re-export the `ui/`
  file; nothing in `systems/` imports `ui/overlays.js`; **look at the panel**
  (rule 2). Record the result in the "Agents" section of
  OVERLAYS-INTO-THE-MONOLITH.md.
- **Later, a boundary tool:** `dependency-cruiser` `forbidden` + `no-circular`
  rules can replace some of the regex scrapes (one already broke on CRLF).
  Use it for dependency direction only, not API-shape checks: Shopify's
  Packwerk dropped its privacy checks and kept the dependency checks.

## 4 · The code-health backlog (from the audit, ranked by harm to a daily user)

| # | what | where | size | when |
|---|---|---|---|---|
| ~~1~~ | ~~An unreadable save silently overwritten~~ | store.js / entities.js | | **fixed `65b7500`** |
| 2 | **Kokoro failure reports "page finished"**: with the reader in the pocket it may turn page after page to the end and move your bookmark there (reasoned from the code, not yet reproduced). `ttsLastError()` has no caller. | tts-kokoro.js:97, 186–192; tts.js:77 | S–M | **next fix: reproduce first** |
| 3 | **Uncapped prompts.** The Research Desk sends every book's summary on every message (~135k characters at 415 books: the Monk-on-294-books bug again). The Grant Desk sends the full text of every document. Chat history is uncapped in four places. The smoke guard checks a hand list of four builders (rule 4). | overlays.js:8361, 10048; 7070, 6149, 8425, 10141 | M | soon |
| 5 | A failed save warns once per session, then stays silent forever | entities.js `saveWarned` | S | soon: a HUD "not saving" mark that clears on success |
| 7 | Remove on a calendar entry: one press, permanent, no undo (and the same pattern in four other places) | overlays.js:1408 and others | S | **folds into P1** |
| 8 | A book's database delete isn't awaited: if it fails, the book comes back next boot | overlays.js:12717 | S | soon |
| 4 | ~20 AI call sites say "The connection flickered" whatever happened | overlays.js:4805, 6484…, study-table, course-board, lesson-tree | M | one `aiFailLine(err, who)`; merges five chat loops |
| 6 | UTC/local day mismatches (activity log, three copies of `day()`, note versions, 7-day horizons) | entities.js:60, growth.js:58, records.js:75, track-record.js:82… | S–M | with #12 |
| 9 | Guard D (nothing moves you unpressed) is a hand list of 3 and checks only each function's own body: `sweepMessages` and `refreshNowStrip` are missing, and a dropped file can open the storage panel through `setTimeout(openStorage)` | smoke.mjs:6220; overlays.js:12466 | S–M | derive from main.js's frame loop |
| 10 | Five "create" buttons do nothing on an empty field, silently | archive, research, request, grant ×2 | S | any short session |
| 11 | A failed catalogue hydrate is unsaid (unsure) | main.js:182 | S | check first |
| 12 | Six date helpers with different failure values | entities, intents, watch, overlays, daily-tasks, the-day | M | one `data/dates.js` |
| 13–14 | Dead code (12 items) and two small drifts ("up to 60" typed instead of `ACTIVITY_CAP`, `humanSize` ≠ `humanBytes`) | see audit | S | cheap cleanups |

## 5 · What others do, and what the Pavilion takes from it

Ideas ranked by fit with DESIGN-PRINCIPLES. Each one is checked against the
rule it would break if built naively.

1. **"Changed plans" as a full answer** at a block's end, beside Kept it /
   Partly / Not today, with an optional reason. Shown only as a dated list,
   never as a %. *Tiny; fold into B3.*
2. **Questions you write for your future self.** A "ask me this later" press
   in the Reader; the question comes back in Today at 1, 3, 7 and 21 days; you
   answer in your own words and mark *got it* or *not yet* as a fact. It
   becomes the track record's evidence of *understood*. Retrieval practice
   beats rereading (Roediger & Karpicke 2006); Matuschak's mnemonic medium is
   the idea. **Rules:** you write the question, and a model may only *suggest*
   one, labelled as the model's; no "overdue" number, and a daily cap. *A
   PAVILION-ACADEMY slice; the strongest single idea.*
3. **"Shutdown complete".** When you open the Pavilion after your own end
   time, or ask, each open item gets one press: tomorrow, a later day, or let
   it go. Then one closing line. Tomorrow still starts empty, and nothing is
   carried over automatically (Motion's overdue pile is what not to build).
4. **A capacity line when you plan:** "blocked 6 h of your 5 h free". Plain
   numbers, no red, no action. *B3.*
5. **Rescheduling only with consent.** A block that passed unkept is offered
   two free slots, worked out by plain code, and moved on one press, with an
   Undo. This is the opposite of Motion and Reclaim's automatic reflow, which
   their reviewers dislike.
6. **"Your Pavilion as a folder":** export notes as Markdown, the calendar as
   `.ics` and the rest as JSON, with an import that reads them back. Tested as
   a round trip (Ink & Switch's local-first ideals; today's save-safety fix is
   the same instinct).
7. **Your own words said back at block start**: "You said: when I sit down,
   I open the draft first." Quoted word for word, never paraphrased by a
   model.
8. **Tips at the moment of first use**, inline, once each, never a modal
   (Apple HIG onboarding).
9. **A fresh-start card** on the first open of a new week or month: one quiet
   card inside the Pavilion, never a notification.
10. **"Sit with me"**: one sentence at block start, a resident in the room, a
    report at the end. Ranked last because the evidence for body doubling is
    weak.

**Not to copy:** automatic reshuffling of your calendar (Motion, Reclaim);
watching screens or apps (Rize, Recall, which had to retreat to opt-in);
punishments (Habitica's lost health, Forest's dead tree); backlogs that grow
into debt; more streak machinery (keep the one stated exception, add nothing).

Sources for every claim are in the research agents' reports, summarised in
`archive/dev-log-2026-12-20.txt`. Both say which claims they could not verify
(the product research found no Reddit or HN threads; user opinion there comes
from review sites).

## 6 · The order, all together

**Tomorrow:** S0.1–S0.4 (merge E1, build the mover, re-anchor the sabotage
tests, a ratchet note), then **P1 by an agent**, reviewed. In between, audit
#2 (Kokoro: reproduce, then fix). **Then the queued slices from the handoff
resume:** R (cut beta.8.1), C3 (tray), C4 (hotkey), B3 (the schedule mirror,
with ideas 1 and 4), B4. **One pilot per session** runs alongside them:
P3 → P-Day → P2 → R1 → R2 → R3 → R4. Audit items land in short sessions
between.
