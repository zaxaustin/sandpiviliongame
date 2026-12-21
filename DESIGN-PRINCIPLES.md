# Design principles: what the Sand Pavilion is for

*Written 2026-12-19, one of four founding documents, alongside
[ARCHITECTURE.md](ARCHITECTURE.md), [DATA-ARCHITECTURE.md](DATA-ARCHITECTURE.md)
and [ROADMAP.md](ROADMAP.md).*

**Status: AGREED 2026-12-19.** The four objectives are the steward's own words
from that day. Everything else here is gathered from rules the project has
already paid for (CLAUDE.md, MAINTAINING.md and the plans).

This is the document to open when a feature is being argued about. ARCHITECTURE
says *how* the code is built. This says *why the thing exists at all*, and
therefore what to cut.

---

## The four objectives

> *"We have already built what I want the Sand Pavilion to be … what I want to
> do is be able to streamline what we currently have to fit these four
> objectives."* (the steward, 2026-12-19)

Every room, panel, notification and number in the Pavilion should serve at least
one of these. A feature that serves none of them is **moved to the Inner court**
(see [THE-THREE-COURTS](plans/THE-THREE-COURTS.md)), not deleted. *Demoting is
reversible; cutting is not.*

### 1 · A place to arrive, not a dashboard demanding attention

> *When you open the Pavilion, it should feel like entering a place. It should
> gently show what's happening in your world without presenting twenty urgent
> things to do.*

**What it asks of the code:**
- **One arrival surface.** Today it is spread across ☀ Today, Still Open,
  Upcoming, the Stand-up, the calendar, the due badge and Welcome back. Five
  of them answer the same question: *what is waiting for me?*
- **A short list, capped, with the remainder named.** "3 things, and 4 more
  when you want them", never a wall. `data/the-day.js` already has the four
  rules that keep the day from becoming a nag; the arrival surface is built on
  those rules, not beside them.
- **Nothing is "late".** Things are *past their date* (changed 2026-09-29).
  Coming back after a month is a welcome, not a bill.
- **Passive, never pushed.** A glanceable badge you can ignore; no pop-up, and
  never on by default. Reminders fire only because you set them.
- **Interruptions you asked for are allowed** (amended 2026-12-20, at the
  steward's word: *"interrupt me … help me get back on track with the proposed
  schedule we already talked about together"*). Sebastian may reach you
  outside the Pavilion, as a Windows notification, for **the bells you set on
  your own calendar**: opt-in, off by default, one press quiets him for the
  day. And the line that does not move:

  > **He asks; he doesn't watch.** Sebastian knows only what is in the
  > Pavilion: your calendar, your blocks, which room you have open, and what
  > you answer him. He never reads other apps, window titles, URLs,
  > keystrokes or the screen, and nothing about your answers leaves the
  > machine. Interruptions happen only because you turned them on, and one
  > press quiets him for the day.

  A notification that fires may show a card and mark the bell rung; it never
  moves you. Only clicking it (a press) opens anything. `npm test` holds both
  halves: guard D (a bell never navigates) and `test/systems/watch.mjs` (the
  clock reaches for no screen, window, keystroke, network or other app).

**It forbids:** red counts, urgency colour, a menu of 29 doors as the first
thing a person sees, and "you haven't visited in N days".

### 2 · Growth that is visible but not coercive

> *Your garden, learning tree, projects, library, and world can reflect the
> things you've invested in. Progress should represent real development, not
> simply time spent clicking.*

**What it asks of the code:**
- **Growth is DERIVED from artifacts, never stored as points.** The living tree
  grows from notes you wrote, modules you finished, books you brought in
  (`data/growth.js`). The quest is `stageState()` and your own courses, rendered
  (`data/tutorial.js` refuses to be a second progress system). There is no XP,
  no level and no score anywhere, and that is a rule, not an accident.
- **No numbers on the tree.** Decided 2026-09-26.
- **Every mark of growth points at the thing that made it.** Click a leaf and
  you reach the note. Growth you cannot trace to your own work is decoration
  that lies.
- **Nothing locks the learning.** *The gate is on the claim, never on the
  learning.* Reading a mission, a course or a book is open to everyone on day
  one.

**It forbids:** loss framing ("your tree will wilt"), punishing a gap, and any
comparison with another person.

**MOMENTUM IS ALLOWED, AND REWARDED. Decided 2026-12-19.** The click badges
(`first-menu`, `first-steps`, `first-cast`) and the daily-task streak
(`🔥 N days in a row`, badges `streak-3/7/30`) **stay**:

> *"stay but u can pause it if its causing bugs. we want people to build
> momentum, the least they can do is check in once a day and get rewarded and
> then maybe stick around for more."*

So objective 2 has a stated companion: **a small reward for showing up is how
momentum starts, and momentum is how real development begins.** The first-time
badges are the tutorial's way of saying "you found it", and the streak rewards
the daily check-in. The line they must not cross is the one above: they reward,
they never punish. A broken streak is never announced as a loss, and the
"25 days of work, whenever they were" badge (`twentyfive-tasks`) keeps counting
what you did across any gap.

**If the streak causes bugs, it may be paused** (hidden and not counted) without
asking again. Pausing it is not removing it.

**LIFE IS THE PROGRESSION. Stated 2026-12-21.** The steward, while the Library
was learning to fill in the world:

> *"in video games the idea of progression is hard to get right. what we shall
> do is let life be the progression! where this is the ultimate grind because
> it is real and infinite. we are not racing to the sky but providing a place
> where we can build the foundations to reach there one brick at a time."*

This is objective 2 in one sentence, and the test it gives every "game feel"
feature is short: **one brick is one real thing you did.** A book on Your
Shelf's case is a book you brought in; a leaf is a note you wrote; a ✅ is a
book you said you finished. So the world shows the bricks and never the sky:
**no top to reach, no ladder of levels, no race against anyone (yourself
included), and nothing that crumbles while you are away.** The progression is
infinite because life is, and it is honest because every brick is traceable to
the act that laid it.

### 3 · Turn intentions into meaningful action

> *A person might arrive wanting to learn electronics, understand a Buddhist
> text, write a story, or improve their livelihood. The Pavilion should help
> them turn that intention into manageable steps.*

**What it asks of the code:**
- **One road from "I want to…" to "today I will…".** The pieces exist: an idea
  becomes a Path, a Path or a course becomes steps, a step becomes a daily task,
  and a finished task leaves an artifact. Today the road runs through about six
  rooms with different words for the same move. It should be one verb chain
  with one vocabulary.
- **Steps are small enough to start today.** The model may *draft* steps; the
  person promotes them (rule 9). A step names where it happens and what it
  leaves behind.
- **Three tiers that are not the same word** (THE-THREE-TIERS): a *daily task*
  is one day; a *quest* is the path to graduation and is derived, not stored; a
  *mission* comes after graduation and is gated only on the claim.
- **Sebastian is the fast lane.** One keystroke and one sentence ("remind me at
  4", "open the Library", "note: …") turns an intention into an action without
  walking anywhere. That is [SEBASTIAN-AT-A-WORD](plans/SEBASTIAN-AT-A-WORD.md).

**It forbids:** plans nobody can act on today, dead ends (every artifact must be
reachable *and* actionable from where you see it), and a model writing steps
into your plan without a press.

### 4 · Community based on contribution, not popularity

> *I would reward useful teaching, thoughtful feedback, collaboration, and
> sharing knowledge. I would avoid follower counts, popularity rankings, and
> competitive leaderboards as the primary measure of value.*

**What it asks of the code:**
- **What is recorded is what was GIVEN and what it was USED FOR.** A receipt
  ("your course was walked by someone who wrote back") is the unit of standing,
  not a count of likes or followers (CREDIT-AND-COMMONS S1).
- **Credit flows back to the giver** with provenance: who made it, from what,
  under what licence. `data/sourcing.js` and `visibility.js` are the
  vocabulary.
- **Contribution opens the Inner court**: having authored a course, not having
  been popular. That gate is already specified (THE-THREE-COURTS).
- **Nothing moves by itself.** Work becomes shared only because a person
  deliberately handed it over. No feed decides for you.

**It forbids:** follower counts, public leaderboards, ranking people against
each other, and an engagement-maximising feed. Mission ranks F→S are a record
of *your own* path and must never be shown as a comparison between people.

---

## The principles underneath, already paid for

These come from earlier scars. Each is in CLAUDE.md with its story; they're
listed here because every one of the four objectives leans on them.

1. **The visitor is the author.** Writing into a person's record or moving them
   needs a press. A model's words are stamped as the model's and never read
   back as theirs. Speed is free; authorship is not. *(CLAUDE.md rule 9.)*
2. **The pace is a person, not a spinner.** Slowness lives only where it *is*
   someone, as a character's speaking rate. Machine latency is a cost, never
   dressed up as pace.
3. **No background work, ever.** Every AI call is triggered by a human action.
   No polling, no sync, no upload.
4. **Deterministic code first.** Counting, matching and de-duplicating are done
   in code. The model is for what code cannot do.
5. **Say "I don't know".** A wrong answer is worse than none, because a note
   will cite it.
6. **Absent or locked, never degraded.** A feature that needs something missing
   says so plainly and says how to turn it on.
7. **Nothing is a dead end. One keystroke to anywhere.** Built but unreachable
   is the same as unbuilt.
8. **Local-first, and labelled.** No cloud account is required. Anything that
   leaves the machine says ☁ where the person is looking.
9. **Ownership through making.** The Library starts empty because *filling it
   yourself* is the point. The same holds for the tree and the courses.
10. **Guidance, not enforcement.** The line is at *spreading*, not *holding*.
    Never audit a person's own shelf.
11. **The low-res look is a resource choice.** The machine's power goes to the
    model and the index.

---

## The feature test

Before building or keeping anything, answer these in order. A "no" on 1 means
Inner court or out. A "no" on 2 to 5 means redesign.

1. **Which of the four objectives does it serve?** Name one. "It's cool" means
   Inner court.
2. **Does it pass rule 9?** Does it write or move without a press? Whose words
   end up in the record?
3. **Does it add to the arrival surface?** If yes, is it capped, passive and
   free of urgency?
4. **Does it show growth?** If yes, is that growth derived from an artifact
   and traceable to it, and free of numbers that judge?
5. **Does it touch another person?** If yes, does it record contribution
   rather than popularity, and does it move only on a deliberate hand-off?

**What no test can measure:** whether a person actually *feels* like the
author, or feels arrived rather than summoned. That is measured by use and by
looking at it (rule 2), never by `npm test`.
