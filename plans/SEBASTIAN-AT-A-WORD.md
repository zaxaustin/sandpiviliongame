# Sebastian, at a word — the first step toward JARVIS

*Written 2026-09-30. **APPROVED 2026-12-19, on one condition: "as long as it
follows the 8fold path"**, reframed the same day as a spirit he keeps rather than
a rule (see §0), and with the steward's three requirements in §0½, which override the rest. **Slice 1 BUILT 2026-12-19** (ROADMAP step 4 lists exactly what). It is ROADMAP
step 4, built as the first customer of the **Today** system (ROADMAP step 3), so
the "pure store helpers" of §2 become Today's commands, and the note and log
helpers become Records commands.*

## 0 · The spirit he keeps: the Eightfold Path

> *"i aprove the sebasitan plan as long as it follows the 8fold path"*
> (the steward, 2026-12-19), and later the same day:
> *"What is important that Sebastian is able to keep in mind that 8fold path —
> not that this is a rule that you must follow at all times, especially when we
> get into memory later."*

**A spirit he keeps in mind, not a rulebook he is audited against.** This
matches the standing decision *don't force the model to conform*: identity,
knowledge and grounding, never a list of rules. Sebastian works under
`BUTLER_CHARTER`, which carries one sentence of it as part of who he is. He
never preaches the Path or bends a secular goal toward it.

The table is **what the spirit looks like in the bar** — a description to build
toward, not a set of gates:

| Fold | What it means for a butler | What it looks like in the bar |
|---|---|---|
| **Right View** | sees things as they are; shows what he understood before he acts | the live preview of the parsed intent; an ambiguous command offers its readings instead of guessing; 🏠/☁ on anything that reaches a model |
| **Right Intention** | serves *your* intention, never his own or the app's | no nudge he was not asked for; `ask` hands your words on as your words |
| **Right Speech** | true, plain and kind; never claims what didn't happen | "Done" only after the write succeeded; a failure says so plainly; a model's words stamped as his |
| **Right Action** | acts on your press or a permission you gave; every act can be undone | permissions start empty; the ledger with [Undo] |
| **Right Livelihood** | real help for your real life, taking nothing for it | no upsell; nothing leaves the machine |
| **Right Effort** | enough, and not more | the day block is four lines at most, the remainder named |
| **Right Mindfulness** | brings your attention back to now, gently | one quiet ping when a reminder you set is due, even while a panel is open |
| **Right Concentration** | protects your focus | the bar floats over your work; Esc returns you exactly where you were |

**Only three things are hard tests**, because they protect the steward rather
than describe a manner: **the undo is real**, **permissions are narrow**, and
**nothing writes or moves without a press**. Everything else is taste, and
rule 2 (look at it) is its instrument. *"We don't have to nitpick."*

**When memory arrives** (slice 3, a long-term companion), the spirit is carried
by his identity and what he remembers of you — never by adding rules to his
prompt.

## 0½ · The steward's three requirements (2026-12-19)

These **override** anything below that disagrees.

### 1 · Undo must be real: a history, like a git repository

> *"the undo must be real and we should be able to undo what he done like some
> kind of git depository"*

"Undo the last thing" is not enough. Every action Sebastian takes is recorded
in **his ledger**, and any entry in it can be undone:

- **Each entry records:** when, the words you typed, the kind of action, which
  system command ran, and **the exact change**: what the touched records looked
  like before and after. It is a commit, not a description.
- **Undo reverts that one entry**, the way `git revert` does: it applies the
  inverse change and records the undo as its own entry, so the history is never
  rewritten and an undo can itself be undone.
- **A conflict is said, never guessed.** If you have since edited the same note
  or reminder by hand, undo shows both versions and asks, rather than
  overwriting your later work (Right Speech; rule 6).
- **The ledger is readable:** "What Sebastian has done", newest first, each with
  [Undo]. Capped (200 entries) with the remainder named.
- **How the architecture makes this cheap:** Sebastian never writes the save.
  He calls Today and Records **commands**, and each command returns the inverse
  of what it did. The ledger stores those. This is a direct payoff of ROADMAP
  Phase C: with 151 scattered writes, a real undo would be impossible to trust.
- **Where it lives:** a new save field, `butlerLog`, owned by **Residents**
  (it is Sebastian's record of his own actions). It goes into `owners.js`,
  DATA-ARCHITECTURE §2 and `DATA_MAP` in the same commit.

### 2 · Permissions are narrow until understanding is reached

> *"Permission to add reminders must not imply permission to create notes,
> publish content, or move the character."*

- **One permission is exactly one kind of action.** No kind implies another,
  and there is no "allow all".
- **All off by default.** Without a permission, every action shows its card and
  waits for [Do it].
- **[Always do this kind]** sits on every card, beside [Do it]. Granting is one
  press, and so is revoking. (A "three presses first" rule was proposed and
  dropped 2026-12-19: nitpicking.)
- **Never grantable in this slice:** publishing or sharing anything, deleting
  anything, and moving the character. Opening a room by command is a move, so
  it always takes your Enter on the card (rule 9, question 2).
- **Revoking is one press** and takes effect immediately.
- `npm test` holds it: permissions default to empty; each permission key maps
  to exactly one intent kind; publish, delete and move kinds cannot be stored
  as permissions at all.

### 3 · Start with a small command set

> *"Open a room, read today's plan, add a note, add a task, and create a
> reminder. Expand only after those work reliably."*

**The first slice has five commands, and only five:**

| command | kind | writes? | system |
|---|---|---|---|
| open a room | `open` | no, but moves you, so always your press | World (places) |
| read today's plan | `today` | no | Today (query) |
| add a note | `note` | yes | Records (command) |
| add a task | `todo` | yes | Today (command) |
| create a reminder | `remind` | yes | Today (command) |

Anything else is handed to his chat **as your words** (`ask`), which acts on
nothing. **`find` is deferred** to the next slice, along with desktop
notifications and voice. A command joins the set only after the first five
have been used for real and have their live tests green.

**So the tables and lists below are trimmed by this section:** `find` (§1) and
the desktop-notification permission (§4) wait for the second slice.

## Context

> *"alright then lets keep working i wana aim for jarvis like in iorn man"*

Sebastian today is a good conversationalist who knows your day, and **he talks
but does not do.** A JARVIS-like butler takes an instruction from wherever you
are, understands it instantly, and carries it out, while staying trustworthy
about what he does.

**The steward's decisions (2026-09-30):**
- **Typing first, voice later.** This slice is the command bar and the actions.
  Voice-in is the next slice.
- **Standing permissions.** You choose kinds of action Sebastian may do without
  asking. Each one is visible and revocable.

**How that keeps rule 9 intact:** a command you typed and sent with Enter is
your words and your press. A standing permission is a press you gave in
advance, for a kind of thing you ask for. **It never covers anything a model
proposed.** Actions suggested in his AI replies always get their own press.

**What already exists to build on (surveyed 2026-09-30):**
- `parseScheduleTime()` and `sendSebastianPlanToToday()` in `ui/overlays.js`:
  his timed lines already become calendar entries with reminders.
- `termRun()` in `ui/overlays.js`: the Computer's deterministic dispatcher.
  `find` searches `Store.allDocs()`.
- `PLACES` (data/places.js): every room's door, as window exports.
- `sweepReminders()` + `#butlerPing`: the shoulder-tap.
- `currentDayItems()`, `butlerDayRead()`, `todaysTaskLine()`: his read of the
  day.
- `speak()` with Kokoro, which ships British male voices (`bm_george`,
  `bm_lewis`) not yet in the build's voice whitelist.

**Gaps:**
- No hotkey beyond single keys.
- The add-functions (`addCalendarEvent`, `saveIdea`, `createNoteInLog`) all read
  DOM forms, so none can be called with text.
- No fuzzy room matcher.
- ⚠ **Reminders never fire while any panel is open.** `update()` in main.js
  returns early on `state.ui`, and `sweepReminders` lives inside it. A butler
  that goes quiet whenever you are working is the first thing to fix.

---

## 1 · Understanding a command — `data/intents.js` (pure, deterministic)

`parseIntent(text, ctx)` → `{ kind, …, summary }`. Code does the understanding,
instantly (rule 7). The model handles only what code cannot.

| kind | examples | result |
|---|---|---|
| `open` | "open the library", "course board", "my tree", "electricity" | fuzzy match over PLACES labels + the menu's other doors + pinned course titles |
| `remind` | "remind me thursday at 2 to call the grant office", "dentist tomorrow 9:30am", "in 20 minutes stretch" | `{date, start, title, remind:true}` |
| `note` | "note: …", "jot …", "idea …" | a Log entry (kind idea/note) |
| `todo` | "todo …", "add … to today" | a spark on today's planner |
| `today` | "what's on today", "what's next" | read-only: the day block, answered instantly |
| `find` | "find stoics", "find ohm" | read-only: books + notes + courses, pressable |
| `ask` | anything else | handed to Sebastian's chat, as your words |

- `parseScheduleTime` **moves here** from overlays.js, with overlays importing
  it (one definition).
- A small date parser: today, tomorrow, weekday names, next <weekday>,
  "in N minutes/hours", 3pm, 15:30, "at 3".
- An ambiguous command **says so** and offers the two readings, rather than
  guessing (rule 6).

## 2 · Doing it — pure store helpers, one path

`addCalendarEntry(data, e)`, `addLogEntry(data, text, kind)` and
`addTodaySpark(data, text)` in a pure data module. The existing form handlers
(`addCalendarEvent`, `saveIdea`) **are refactored to call them**, so there is
one way in, not two (rule 4).

## 3 · The bar — `ui/butler-bar.js` (a panel module on the seam)

- **Opened by** the **`** key (not while typing) or a 🎩 button on the HUD. It
  floats over whatever you are doing and does not close your panel.
- **Empty, it shows the capped day block** asked for on 2026-09-26: due today ·
  the next step of what you are walking · one thing set down · the stake (the
  latest *next* in the Right Livelihood ladder, if written). Four lines at
  most, no counts that judge.
- **As you type,** it shows live what he understood, e.g. *📅 Thu 2 Oct ·
  2:00 PM — call the grant office · 🔔*.
- **Enter:**
  - A read-only intent answers in place.
  - A write or move: **permitted kind** → done at once, with *"Done · Undo"*;
    **not permitted** → a card: **[Do it] [Always do this kind] [Cancel]**.
    Pressing "Always" is the press that grants the permission.
  - `ask` → opens his chat with your words.
- **Undo for the last thing he did.** A butler you can correct is a butler you
  trust.
- **"What Sebastian may do without asking"** lists the kinds (open rooms · add
  reminders · jot notes · add to today · tap you on the desktop), each
  revocable. **All off by default.** Stored in `data.settings.sebPermissions`.

## 4 · Reminders that actually reach you

- `sweepReminders` runs whatever panel is open, and `#butlerPing` sits above the
  overlays. Guard D still holds: the sweep may not call a door.
- **Desktop notification, opt-in** (one of the permission kinds): when the
  window is not focused, a reminder you set arrives as an OS notification. A
  new IPC `desktop-notify` → Electron `Notification`. Absent on the web build,
  and says so.

## 5 · His voice, out only (small)

- Add `bm_george` and `bm_lewis` to the build's voice whitelist in package.json.
- The bar has a 🔊 toggle (off by default) that reads its answers aloud in
  Sebastian's voice. `speak()` as it is.

## Critical files

- **New:** `src/game/data/intents.js`, `src/game/ui/butler-bar.js`,
  `test/live/butler-bar.mjs`
- **Changed:** `ui/overlays.js` (move `parseScheduleTime`, form handlers onto
  the helpers, window exports, `initButlerBar`) · `main.js` (backtick key, the
  sweep outside `state.ui`) · `index.html` · `style.css` · `entities.js` (state
  keys) · `electron/main.cjs` + `preload.cjs` (notify) · `package.json` (voices)
  · MANUAL / MAINTAINING / dev log

## Verification

**`npm test`, each guard broken on purpose:** `intents.js` pure; ~40 real
phrasings (ambiguous ones included) parse as expected; one definition of
`parseScheduleTime`; form handlers go through the helpers; **permissions
default to empty**; **no path from a model reply executes without a press**;
the bar runs an intent only on Enter or a click; the backtick does nothing in
an input; `sweepReminders` not gated by `state.ui` and still calls no door; the
notify channel exists in preload and main, and its absence on web is said.

**Live `test/live/butler-bar.mjs`:** backtick opens the bar over an open panel;
empty bar shows the day block; a typed reminder shows the card and writes
nothing; *Do it* writes, Undo removes; *Always* grants, the next is written
directly, revoke restores the card; "open electricity" moves only on Enter; a
reminder fires while a panel is open; zero page errors; existing suites green.

**Rule 2:** build, screenshot the bar (empty, typing, card, done), read every
picture, then a blind look.

## Slice 3 · Sebastian keeps watch (from plans/HANDOFF-2026-12-21.md §C)

**C1 ✅ 2026-12-20: the clock, and notifications that reach you.** The bells
you set reach you as Windows notifications with the Pavilion minimized
(`electron/watch.cjs` keeps the time; `data/watch.js` decides what;
`ui/watch.js` hands it over and shows the card). Off until you press **Let them
reach me outside the Pavilion** in *What Sebastian has done*; **Quiet for
today** in one press. **He asks; he doesn't watch** (DESIGN-PRINCIPLES
objective 1).

**C2a ✅ 2026-12-20: 🎯 keep me on it, and the check-ins.** A block with an
end can be kept-on from the day view. He asks at the start, halfway (≥45 min)
and the end: one card, the answers as presses, an Undo on each, and the end's
answer kept on the entry as a fact (`kept`). *Change the plan* opens this bar
with the block named. A clicked check-in notification opens this bar **on the
question** (`butlerShowCheckIn`). The bar's agenda shows 🎯, not 🔔, for such a
block, because its start check-in is its bell.

**C2b ✅ 2026-12-20: said here, and where.** *"block 9-11 for writing and keep
me on it"* (one entry, one Undo; with no end the reading says the 🎯 cannot
apply, never drops it quietly), *"keep me on it"* (the block you are in, or
the next today), *"keep me on writing"*, *"stop checking in"*. `watch` and
`unwatch` are **not grantable**: the card shows no "Always" for them, and a
kind outside `GRANTABLE` can no longer render "Always do this for undefined".
A 🎯 block names a room, and the now strip says when you have been away from
it ten minutes, with Back to it. Next: R (beta.8.1), C3 (tray), C4 (hotkey).

## Next slice (voice)

Push-to-talk into the same bar: local Whisper through `@huggingface/transformers`
on the Kokoro install pattern — one pressed download, offline after that.
