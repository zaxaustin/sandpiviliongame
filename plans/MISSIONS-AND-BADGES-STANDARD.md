# Missions and badges: the standard (recorded 2026-12-21, Stage 2)

**Status:** decided by the steward, NOT built. Recorded so it is not lost while
Stage 1 (make the personal Pavilion dependable) comes first. See ROADMAP.md.

## The steward's words

> *"we need to standardize the missions and badges to reflect actual work done
> and hand them out minimally when the person is growing in skills and to help
> people follow their dreams."*

> *"they should be the same difficulty and we have a standard way of operating.
> i want to have a feeling of consistency and authority. our authority does not
> come from us but from the truth that is in front of us. the whole goal is to
> train people in the things they want to learn."*

> *"the ranks are good. i want a good way for these to be operational, with
> examples we can do today as me as the user. i want them to be standardized in
> the idea, i want them to be a functional part of the game. we have how it
> should be set up, now it's time to refine the execution."*

## Badges: decided

- **All 25 existing badges stay exactly as they are**, including the 11 that mark
  a first use (First Steps, First Cast…) and the six day and streak badges.
- **Add growth badges, earned once per subject.** Derived from the same evidence
  as *Your track record* (`data/track-record.js`), so the two cannot disagree:
  - 📖 Understood: the first book with a note in your own words;
  - 🔨 Made: the first thing you made;
  - ✅ Finished: the first module finished by its evidence;
  - 🎓 Walked: a whole course walked by its evidence;
  - ⛰ Next level: a second walked course at a higher level.

  Plus one badge earned once ever: ⚖ Corrected, the first Bench correction.

  **The model's work never earns one. A press alone never earns one. Nothing is
  revoked.**
- Given rarely: at most one popup at a time, and never while you are typing.
  The Badges panel shows one "next on the way" line per subject, which points
  you somewhere without becoming a checklist.

## Missions: decided

- **The ranks stay** (F to C seeded; S at the top of the ladder). A rank describes the
  scope of the work, never the person.
- **One standard for every mission:** rank · purpose · eightfold · a plan two
  levels deep with at least two Missing nodes · at least three packages. The C
  card stays the stated exception.
- **Every package is the same unit at every rank: one sitting's work that ends
  in one thing you made**, with a stated `make` (what exists when it is done) and
  a stated **proof**. Authority comes from what is in front of us:

  | proof | what the Pavilion sees |
  |---|---|
  | `fold` | an entry in that fold's ladder |
  | `course` | a course of yours, not the model's |
  | `walked` | a course of yours walked by its evidence |
  | `ready` | the readiness checks passed (graduation) |
  | `written` | your own words for this package, kept on its card |
  | `account` | work in the world the Pavilion cannot see: your account, **labelled as your account** |

  A ticked task alone never makes a package done.
- **F-rank is carryable before graduation.** Its four packages *are* the road
  to graduation. The gate's own sentence is about carrying *somebody else's*
  work, and F is your own feet. Today `missionToToday()` refuses F to anyone
  who has not graduated, which shuts the road it describes. E and above keep
  the gate.
- **Examples the steward can do on day one:** write the livelihood note (F,
  through the Right Livelihood ladder); start one course of your own (F); name
  the loop in one sentence (E, written on the card).

## Where the code is

`src/game/data/badges.js`, `src/game/data/missions.js`, `src/game/ui/missions.js`,
`src/game/data/track-record.js`; the tests that pin missions today are in
`test/smoke.mjs` and `test/live/missions.mjs`, `test/live/right-livelihood.mjs`.
