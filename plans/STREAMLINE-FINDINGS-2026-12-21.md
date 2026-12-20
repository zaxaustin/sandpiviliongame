# Streamline findings: two scouts, 2026-12-21

**Status:** findings, ranked. The items marked **Stage 1** are dependability
bugs and are queued right after the six Stage 1 items (ROADMAP, top). The rest
feed the merges ROADMAP already plans (step 3 ☀ Today, 5 Notes, 6 Learning,
7 Library, 8 the courts).

The steward: *"dont be afraid to use agents to scout the codebase and get
better feedback on how to streamline the app to make it more useable."* Two
read-only agents went out:
- **The usability scout** drove the built app by mouse and keyboard, in two
  journeys: a brand-new visitor, and a daily user's morning with a pinned clock
  and no model. Its scripts and pictures are in the session scratchpad, not the
  repo.
- **The code scout** read the menu, the panels and the doors.

Neither edited anything. Every claim below was **seen** in a screenshot,
**read** in the code, or both, and says which.

## Stage 1: what makes the daily Pavilion undependable

| # | finding | how found | fix |
|---|---|---|---|
| S1 | ✅ *Fixed 2026-12-21 (branch `s1-book-resume`; `test/live/book-resume.mjs`).* ~~**Reopening a book starts at page 1.**~~ The scout read to p.4 of 9, closed the book, then Shelf → Open → Read the full text, and it opened on p.1. `openFullText(currentDocSlug())` passes no page. `rememberPage()` runs only when a book is pocketed. | seen + read | Remember the page on every turn, and open at the page it was left on. "Resume current book" took 4 presses, and then you had to remember the page yourself. |
| S2 | ✅ *Fixed 2026-12-21 (`the-day.js` rule 2b; `book-resume.mjs` §4).* ~~**Today calls a half-read book "not opened"**~~: Walden at p.4 was listed as "one of 2 you have not opened". `the-day.js` rule 6 filters on `read` only and ignores `readingPos`. | seen + read | Leave books with `readingPos > 0` out of rule 6, and add "Continue Walden, page 4". |
| S3 | ✅ *Fixed 2026-12-21 (`intents.js` note pattern; 4 cases).* ~~**"add a note: x" becomes a to-do titled "A note: x"**~~, because the to-do pattern in `data/intents.js` is checked before the note pattern. | seen | Accept "add a note"; add an intents case. |
| S4 | ✅ *Fixed 2026-12-21 (`test/live/add-by-hand.mjs`); it was every BATCH drop too.* ~~**Adding a book by hand files it under Theravada.**~~ The form says "leave it Unfiled", but there is no Unfiled option, so the first option wins. The success line also has no Open button. | seen | Make Personal/Unfiled first, and add 📖 Open it now. |
| S5 | ✅ *Fixed 2026-12-21; `npm test` holds the word.* ~~**Upcoming still says "overdue", in red.**~~ DESIGN-PRINCIPLES says "past its date". | read | Change one word and the colour. |
| S6 | ✅ *Fixed 2026-12-21 (`butler-bar.mjs` §10).* ~~With no model, a phrase the bar does not know (e.g. "how is my week" before today) **opens the full chat, which then fails**~~ ("connection flickers"). | seen | With no model, answer in the bar with what it CAN do. Never open a door onto a failure. |

## The menu: 58 buttons, not 29

✅ *Done 2026-12-21 (branch `menu-all-rooms`).* The first
page is now **30 buttons plus Resume** (was 58): the nine room sections moved,
unchanged, to a second page, **🚪 All rooms**, behind one full-width button
under *Your day*. `placesSections()` is untouched and still the only source;
"← Back to the menu" returns, Esc closes. The smoke guards moved with it: the
chain menu → `openAllRooms()` → `renderAllRooms()` → `placesSections()` → back
button is held link by link, and the rooms coming back to the first page
fails. `STATED_TWICE` is gone, replaced by a derived rule (below).
`every-room.mjs` presses every room through the All rooms button.

`renderMenu()` showed 58 buttons plus Resume, under 14 headings. Its sections:

| section | buttons |
|---|---|
| Your day | 15 |
| Carrying | 2 |
| Rooms (9 sections, from `places.js`) | 29 |
| Local AI | 3 |
| Account & data | 5 |
| Save & session | 4 |

DESIGN-PRINCIPLES itself says not "a menu of 29 doors".

Five doors open the same panel twice: Lab, Your Notes, Calendar, and Steward Review = Caravan Desk. The smoke `STATED_TWICE` list allows them.

**Cheapest real win (code scout):** keep `placesSections()` exactly as it is, but
render it on an **"All rooms" page** behind one button. That takes the top
level from 58 to about 29, merges nothing and loses nothing. The menu guards in
smoke move with it.

## Seven places to put a thought

- The Log
- The Writing Desk's "Today's log" (a second bullet journal)
- Today's Tasks
- `todo:` in the bar (a spark)
- Your Notes
- Paths
- Still Open

`data/records.js` already says *"Six log-ish surfaces share no vocabulary."*
**The bar is the one capture point** to grow, and the two bullet journals are
the first merge. That is ROADMAP step 3 and step 5.

## One panel, two names

✅ *Done 2026-12-21 (branch `menu-all-rooms`). Labels only:
no function, id or save field renamed.* Each took the name `data/places.js`
(or the panel's own title) already gave it:

| door | what it was called | the one name now |
|---|---|---|
| `openCatalog` | Catalogue / The Stacks | **📇 The Catalogue** |
| `openMyLibrary` | Your Shelf / Your Library / Sort my books | **📕 Your Shelf** |
| `openInventory` | Inventory / Your Backpack | **🎒 Your Backpack** |
| `openCalendar` | Calendar / Sebastian's Calendar | **📅 Sebastian's Calendar** |
| `openReviewQueue` | Steward Review / Caravan Desk | **🐫 The Caravan Desk** |

"⚙ Sort my books" named a button that does not exist; it now says *📕 Your
Shelf → ✨ Have the librarian sort these*. npm test now fails if a door shown
on both menu pages carries two names. ⚠ Not swept: activity-log lines still
say "Steward Review Queue" (they are a record of what happened, and old saves
carry the old words anyway), and prose that means the whole Library ("Your
Library starts empty") was left alone on purpose.

✅ Today's "🖥 The index" opens the Computer, not The Index — it now says
**🖥 The Computer**.

📜 is used for the track record, the Activity Log and the Records Hall alike.

## Smaller, every session

- The **badge toast covers panel titles**: seen in six or more shots and in today's track-record picture. This is Stage 1 item 4.
- ✅ *Fixed 2026-12-21 (branch `small-frictions`; `test/live/dogfood-walk.mjs` §8½).* ~~Calendar rows in ☀ Today have **no times**, and clicking one opens Upcoming rather than the calendar day.~~ A calendar row now reads *📌 14:30–15:30 Dentist* and opens that day in the calendar; other rows go where they went.
- ✅ *Fixed 2026-12-21 (`Today.editEvent`; `sebastian-calendar.mjs` §9).* ~~Calendar blocks have no ✎ edit by mouse; the add form is below the fold at 800 px.~~ ✎ Edit in place with an Undo; ＋ Add beside the day's name.
- ✅ *Fixed 2026-12-21 (branch `small-frictions`; `test/live/dogfood-walk.mjs` §8¾).* ~~**The walkthrough doesn't bring you back:** Walk → "Bring a book in" → ✕ lands you in the world.~~ A room opened from a walk door closes (✕ or Esc) back onto the walk, at the stage and scroll you left; a room opened any other way closes exactly as before.
- ✅ *Fixed 2026-12-21 (branch `small-frictions`).* ~~`favicon.ico` 404s on every load.~~ index.html links `build/icon.ico` (the app icon); `dogfood-walk.mjs` fails on any 404 at load.

## What works, and must not break

1. **The 🎩 bar:** one key to open, the cursor already in the box, a preview before
   writing, a card to confirm, Undo, and "What Sebastian has done".
2. **The now strip, and Today's cap of five** with its reason.
3. **Stand-up**, which works with no model, asks one question at a time, and lets you skip any.
4. **Esc/✕ closed every panel the scout opened.** There were **zero page errors in every run.**

## Not verified

The desktop app's own behaviour, a live model, drag-and-drop import, and the
1280×720 layout of Today. The scout's timing of the toast was faulty; the
"covers titles" claim rests on the pictures.
