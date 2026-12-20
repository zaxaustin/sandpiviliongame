# The three tiers — a daily task, a quest, a mission

**Status:** the vocabulary, settled. No code in this file.
**Date:** 2026-09-04
**Author:** the steward, in conversation
**Depends on:** `MISSION-SYSTEM-PLAN.md`, `MISSION-WORKSPACE-PLAN.md`,
`INDEPENDENT-COURSE-GRADUATION.md`
**Written because:** three words were being used for one idea, and the
difference has to be visible to a *person*, not merely true in the code.

The steward, 2026-09-04:

> *"My main concern is differentiating between the missions, the daily tasks
> and the other things. The mission should be a very high bar where we're not
> gonna let people do that until they graduate. They can see the missions,
> maybe contribute if they want, but you really can't get access to them unless
> you graduate. And that should be the daily tasks and the quests, I guess, for
> the task to do to get to graduate. We can make this like a game 'cause we
> have these features, but I want to remember that this needs to stay serious,
> and we want to have a pathway for people to really go ahead and build their
> own things."*

---

## The table

| | **Daily Task** | **Quest** | **Mission** |
|---|---|---|---|
| Size | one day | weeks — it has an end | larger than one life |
| Who sets it | you | the path sets it, you walk it | the world already needs it |
| Available | now | now | **after you graduate** |
| Where it lives | `data.dailyTasks` | **nowhere — derived** | seeds in `data/missions.js`, your half in `data.missions` |
| It ends in | a day recorded | **graduation** | work somebody else can carry |
| Built? | yes, 2026-08-08 | the pieces exist, the surface does not | **yes, 2026-09-04** |

Read down the "it ends in" row and the whole design is there. A day ends in a
record of that day. A quest ends in you being someone who can make a thing and
hand it on. A mission ends in work that outlives whoever carried it.

### ★ THE ONE EXCEPTION, AND IT IS THE SPINE — the Eightfold Path

The steward, 2026-09-05: *"the Eightfold Path is truly one of the only things
that can be both a mission and a daily task as well as a quest… a good path is
good in the beginning, good in the middle and good in the end."*

**A fold is all three at once**, and that is not a hole in the table above — it
is what the word *path* means:

| | as a **daily task** | as a **quest** | as a **mission** |
|---|---|---|---|
| Right Speech | today, say the true thing | walk its course once | a lifetime, unfinished |

Everything else in this Pavilion is exactly one of the three. This is the
stated exception, and the reflection ladder in the Keep is the only surface
built for it — *"never finished… no score here and nothing to complete; that's
on purpose."*

⚠ **And the Path is where the Pavilion's own refusals came from**, which is
worth saying because it was never said. The steward's reason for it is that it
corrects **without self-hate** — it *"acknowledges the change that happens every
day and points us in a good way to walk forwards."* That is the same instinct
already written into `the-day.js` (*"a guilt inventory… the opposite of a
habit"*), `daily-tasks.js` (*"nothing turns red and the word overdue does not
appear"*) and the fold ladder itself. The app has been imitating this ladder for
months without naming it.

The eight fold courses, which of them can honestly be written today, and why
three of them cannot: **`plans/THE-EIGHTFOLD-COURSE-LADDER.md`**.

---

## 1 · A DAILY TASK is one day, and it is finished

Built. `data/daily-tasks.js` and `ui/daily-tasks.js`, and its own header holds
the design:

> *"the expiry is for the user to see so he knows that this is for today, so
> make a plan for today and what you are able to digest today."*

Tomorrow starts empty, on purpose. The date is a framing device, not a stick.
Nothing turns red and the word "overdue" does not appear anywhere in it. One at
a time — `canTake()` refuses a second with a sentence, because *"a list of
everything outstanding is a guilt inventory."*

**This tier is finished and is not to be extended into the others.** A daily
task that quietly persisted across days would be a quest wearing the wrong
clothes, and a second task system is the thing the whole slice forbids.

---

## 2 · A QUEST is the path to graduation, and IT IS NOT A THIRD STORE

**This is the important sentence in this file.** A quest is not a new record
type. It is the graduation path *made visible*, derived on read from things
that already exist for their own reasons:

- the five stages of `data/tutorial.js` — and which stage you are on is
  **already** derived, never stored, because *"two progress systems that must
  agree is rule 4's exact shape and this file refuses to be the second one"*
- your own courses on the Course Board, and `courseStanding().missing` — what
  the standard still asks for
- `readyChecks()` — the five-row "could a stranger walk this?" check, three
  rows derived and two the visitor's own honest judgement
- `data/badges.js`, which is already *"things to try without a forced
  walkthrough"*

So the quest surface is a **view**, and the correct build is a renderer over
`stageState()` + `readyChecks()` + the board.

> **2026-12-20: its first home is *📜 Your track record*** (slice B2), under
> *Where you are on the way*: `pathStep()`, the one accessor the Mission Board
> and Sebastian already share, rendered as **the next thing** with a door onto
> the walk. Never "stage 2 of 5": the Mission Board's rule, that a tally of how
> far along a person is toward being allowed something is a score of them,
> holds here too, and `test/live/track-record.mjs` fails on any "x of y" in the
> room. The rest of the quest (your courses and `courseStanding().missing`)
> arrives per subject as *the next honest step*. If a `data.quests` array ever
appears, something has gone wrong: it will drift from the facts it duplicates,
exactly as `hideAllOv()`, the window exports and the overlays map each did.

**This is where "we can make it like a game" lives.** A path with a visible
position on it, a next thing, and a real end. What keeps it serious is that
every single step is an artifact you actually made — a book you chose, a note
you wrote, a lesson, a course, a thing handed to somebody. Never a point, never
a level, never a score. The Pavilion has refused those in writing three times
already (`badges.js`, `the-day.js`, `daily-tasks.js`) and this does not reopen
it.

---

## 3 · A MISSION is after graduation, and the gate is on the CLAIM

**Built 2026-09-04** — `data/missions.js` (pure: the ladder, four seeds, and
`missionGate()`), `ui/missions.js` (the board and the workspace), and a station
in **the Keep** at (2,8), between Right Livelihood and Right Speech.
`MISSION-SYSTEM-PLAN.md` has the ranks; `MISSION-WORKSPACE-PLAN.md` has the
workspace shape. What shipped is the minimum living system: Header, Living Plan,
What Is Missing, Work Packages and a local notebook are real; the Knowledge
Shelf and hosted work are honest, labelled stubs.

**The ladder is shown whole, F → S, and only four rungs are written.** The empty
ones say so — *"not hidden, not earned, simply not written"* — because the plan
keeps the sky visible on purpose and a ladder that stops at D is a quiet claim
that nothing is above it. **No SS/SSS anywhere**, guarded.

**Your half of a mission never touches the seed.** `data.missions[id]` holds
exactly three things — the gaps you named, the notes you kept, and which
packages you took — merged on read. Same shape as `data.catalogEdits` →
`mergedDocs()`, and chosen because copying shipped records into the save is how
every personal book ended up in the catalogue twice on 2026-08-18.

**What is open to everyone, always:** reading a mission. Its rank, its title,
its purpose, its Eightfold note, its whole Living Plan, and every **Missing**
node in it. On day one, before anything. A mission you cannot read is a tease,
and a locked door with a rumour behind it is not this project.

**What graduation gates:** *carrying a package* — claiming a piece of somebody
else's larger work as yours to do.

⚠ **That is not a new kind of lock.** It is `data/tutorial.js` rule 3, word for
word: **the gate is on the claim, never on the learning.** No room locks. The
Library never locks. Nothing in the Keep, the Study, the Workshop or the Café
becomes unreachable, and no course is hidden. The only thing that changes when
the flag flips is that "carry this" stops being greyed out.

The steward's own reasoning, from the day daily tasks were named:

> *"you cant do missions unless you graduate lol"*

`carrying.js` has kept the name `mission` unclaimed in `KINDS` since then,
deliberately, *"for the graduated thing, whenever that arrives"* — and there is
a scar attached: `mission` sat in `KINDS.places` for a day with **no surface at
all** and nothing noticed, because the guard only ran one way. When the mission
surface is built, both directions get checked.

**`MISSIONS_NOT_BUILT` was a promise, and it was kept on 2026-09-04.** It was a
pinned constant telling a graduating person *"Missions are not built… If
Missions are ever built they will read this."* They do. It is
**`WHAT_GRADUATING_MEANS`** now: the missions were readable all along, and
carrying a piece of somebody else's work is the one thing that changed. The
`npm test` guard changed sides with it — it now fails if the text claims they
are unbuilt, fails if it stops naming what actually opened, and fails if it
implies reading was ever the prize.

---

## 4 · What graduation actually is — the steward's own answer

Asked on 2026-09-04 whether the F-rank gate should read the existing tutorial
flag or be widened to the Course Board, he answered something much larger than
the question, and it is recorded here verbatim rather than summarised:

> *"To me, to get to the inner pavilion you wanna reach the first jhāna. In
> Buddhist meditation they should be able to meditate, find some stillness and
> then find bliss — if they can do that, that's the first part. The second part
> for passing should be making your own course to teach something. It can be
> anything as long as it doesn't exist before, or if it does exist before, go
> through the course and add your notes.*
>
> *The next thing that we need to focus on is: what else do they need to
> contribute before they're ready, before they're able to contribute to a
> greater societal whole? That requires completing a bunch of courses, like
> things that we haven't built yet — proper etiquette and conduct, how to
> meditate, how to interact in society, and having a base skill that they can
> use to flourish and function in society.*
>
> *Some of these things we really haven't built yet, especially a pathway on how
> to get there — and for even myself: how do I get out of this hole I'm in and
> figure out what kind of skills and abilities I have, and how can I train
> myself to get more concrete work?*
>
> *Once I see that people are able to reach a state of self-sufficiency and they
> have some spare time — that is very critical, the spare time is critical —
> then we can move on to working together as a societal whole. Obviously this is
> the goal, a picture-perfect world. What we should do is build a ramp and
> courses to get there, and that should be mainly the next stage."*

### What of that exists today, honestly

**⚠ There is no meditation practice in this Pavilion. There is a posture.**
`toggleMeditate()` in `src/game/main.js` cycles the avatar through
`sitting → lying → standing → none` and plays a blip. It records nothing, times
nothing, and writes nothing to `data.temple`. The Keep's seventh fold says
*"Press M. Walk, stand, sit, lie down — the four postures were always this
fold, made literal"*, and `inv-meditation-attention` in the Science Hall calls
it *"the four postures and the daily sit (M)"* — **there is no daily sit.** A
first-jhāna gate has nothing underneath it at all, and that is the single
largest gap between this file and the code.

**Your own course exists, half.** `INDEPENDENT-COURSE-GRADUATION.md` requires a
course you designed and finished. It does **not** contain the steward's second
option — *walk an existing course and add your own notes* — and that half is
both more reachable for most people and closer to what the Learning Desk
already records (`data.courseWork` holds attempts, and the `stuck` line was
written explicitly *"for the people coming after them"*).

**The courses that would form the ramp do not exist.** Conduct and etiquette ·
how to meditate · how to interact in society · one base skill you can live on.
`STARTER_COURSES` ships two real ones (Junior EE, the Theoretical Minimum) and
neither is any of these.

**The pathway he asked for on his own behalf does not exist.** *"How do I get
out of this hole I'm in and figure out what kind of skills and abilities I
have."* There is no skills inventory anywhere in the Pavilion and no route from
one to concrete work. Named here rather than quietly counted as covered.

**The readiness measure is not a course count.** Self-sufficiency, and *spare
time*. Nothing measures either, and it is not obvious anything should — but the
tier table must never be read as "finish N courses and you have arrived."

---

## 5 · Where the Mission Board will stand

**The Keep, beside the Eightfold Path** — decided 2026-09-04. F-rank *is* Right
Livelihood in alignment with the eight folds, and fold 5 already stands there as
a sign the visitor can read.

Two guard changes it will cost, written now so the session that builds it starts
from an answer:

- `SCENE_ORDER` in `data/places.js` gains `'keep'` — `npm test` checks that the
  order covers exactly the scenes `PLACES` names, no more and no fewer.
- `SCENE_WITHOUT_PLACES.keep` goes away. It currently reads *"people and the
  eight folds, not furniture"*, which stops being true the moment a board stands
  there.

Both are honest changes rather than exemptions, which is the test.

---

## What this file is not

It is not a build order. `MISSION-SYSTEM-PLAN.md` and
`MISSION-WORKSPACE-PLAN.md` hold that, and `INDEPENDENT-COURSE-GRADUATION.md`
holds the gate as it stands today. This file exists so that the next person to
open any of them knows which of the three words they are reading, what is
already derived and must not be stored twice, and which parts of §4 are a
description of the Pavilion and which are a description of a wish.
