# Sebastian, at a word — the first step toward JARVIS

*Written 2026-09-30. **APPROVED 2026-12-19, on one condition: "as long as it
follows the 8fold path"** (see §0). Nothing here is built yet. It is ROADMAP
step 4, built as the first customer of the **Today** system (ROADMAP step 3), so
the "pure store helpers" of §2 become Today's commands, and the note and log
helpers become Records commands.*

## 0 · The condition: Sebastian follows the Eightfold Path

> *"i aprove the sebasitan plan as long as it follows the 8fold path"*
> (the steward, 2026-12-19)

**This is about how he behaves, not what he says.** Sebastian works under
`BUTLER_CHARTER`, and the standing rule holds: never skew a secular goal toward
the dharma. He does not preach the Path. He *is built to* it. Each fold below
is a property of the bar, and where a test can hold it, the test is named.

| Fold | What it means for a butler | How the build keeps it | Held by |
|---|---|---|---|
| **Right View** | he sees things as they are and shows you what he understood before he acts | the live preview of the parsed intent; an ambiguous command offers both readings instead of guessing; 🏠/☁ on anything that reaches a model | `npm test`: ambiguous phrasings return two readings, never one |
| **Right Intention** | he serves *your* intention, never his own or the app's | no suggestion to stay longer, no nudge he was not asked for; `ask` hands your words on as your words | `npm test`: the bar adds nothing unasked (no write and no open without Enter or a click) |
| **Right Speech** | true, plain and kind; never flattering, never claiming what didn't happen | "Done" appears only after the write succeeded; a failure says so plainly (rule 5); a model's words are stamped as his, never read back as yours | live: a failed write shows the failure, never "Done" |
| **Right Action** | he acts only on your press, or a permission you gave in advance, and every act can be undone | standing permissions start **empty**; a model's proposal always needs its own press; Undo for the last thing he did | `npm test`: permissions default to empty; no path from a model reply executes without a press |
| **Right Livelihood** | his help is real work for your real life, and he takes nothing for it | no upsell, no data leaves the machine; the day block's last line is your own *next* from the Right Livelihood ladder | review |
| **Right Effort** | enough, and not more; he does not make work | the day block is four lines at most and capped with the remainder named; reminders are only the ones you set | `npm test`: the block is capped |
| **Right Mindfulness** | he brings your attention back to now, gently | one quiet ping when a reminder you set is due, even while a panel is open; never repeated, never escalated | live: a reminder fires once while a panel is open |
| **Right Concentration** | he protects your focus | the bar floats over your work and never closes your panel; Esc returns you exactly where you were | live: the panel underneath is unchanged after the bar closes |

**If a later feature would break a fold, the fold wins** and the feature is
redesigned, the same way DESIGN-PRINCIPLES' feature test works.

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

## Next slice (voice)

Push-to-talk into the same bar: local Whisper through `@huggingface/transformers`
on the Kokoro install pattern — one pressed download, offline after that.
