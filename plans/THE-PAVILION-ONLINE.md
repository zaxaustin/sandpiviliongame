# The Pavilion online — a website, the Inner Pavilion, and a reason to come

*Written 2026-09-30. **Nothing here is built.** A first sketch of the site is a
design canvas: <https://claude.ai/artifact/K8RqGMtR447eDf1Jcnvzos> (private
until the steward shares it). It has four screens, linked: the front door, the
Commons, the Mission Board, and the Inner Pavilion.*

> *"its time to start thinking about what a website or an online community could
> look like for the inner pavilion"*
>
> *"people dont see a reason or a purpous for joining just yet and we have things
> we can do to make it more appealing"*

This builds on, and does not replace:
- [`THE-THREE-COURTS.md`](THE-THREE-COURTS.md): Outer, Inner and Core.
- [`COMMONS-BACKEND-PLAN.md`](COMMONS-BACKEND-PLAN.md): the packet is the unit,
  and Phase 1½ is the front door.
- [`PRIVACY-AND-WEBSITE-PATHWAY-PLAN.md`](PRIVACY-AND-WEBSITE-PATHWAY-PLAN.md):
  the non-negotiables.
- [`CREDIT-AND-COMMONS-FRAMEWORK.md`](CREDIT-AND-COMMONS-FRAMEWORK.md):
  reputation is a record, not a score.
- [`THE-THREE-TIERS.md`](THE-THREE-TIERS.md) §4: what graduation is.

---

## 1 · Why nobody has a reason to join yet — said plainly

He is right, and the reasons can be named exactly. A community is worth joining
when there is somebody there, something to receive, something asked of you, and
some way to know that what you gave mattered. Today there is none of the four:

| a person looks for | what is there today |
|---|---|
| **other people** | none visible. Every course on the commons is signed "The Pavilion". |
| **something to receive** | four courses, all written by one person. |
| **something asked of them** | missions can be read, and nobody can carry one. |
| **a sign that giving mattered** | nothing flows back to the giver. No packet has ever moved between two people. |

**None of this is fixed by a website.** A site with nothing on it is a landing
page for an audience that does not exist yet (COMMONS-BACKEND said so in July,
and it still holds). The site is where the four things become *visible*. They
have to become *real* first, and most of that work is in the app.

## 2 · The reason to come, in three layers — each real before it is advertised

The front door says them in this order, because a person meets them in this
order:

1. **For yourself.** The Outer Pavilion has to be worth it alone, on the first
   day, with nobody else in it. It nearly is: the Library, the day, the living
   tree, and the residents. What is missing is below (§4).
2. **With other people.** Courses by people who walked them, on one shared
   tree, free to take — and **a letter back** when one helped you. This is the
   thing the internet does badly and the Pavilion can do well: human-written,
   walked, slow, and credited in words rather than numbers.
3. **Beyond yourself.** Missions. They are problems too big for one life,
   carried in pieces, readable by everyone and carried by those who have made
   something.

**The purpose is the path between them.** *Better yourself → better the world*
is the three courts, and the site's job is to show that path honestly. It has a
gate, and **the gate is on the claim, never on the learning.**

## 3 · What the site is — four pages

| page | for | what is on it |
|---|---|---|
| **Front door** | anyone who has heard of it | what this is; the real tree as the picture; the three reasons; the three courts; four real courses from the commons; what stays private; download |
| **The Commons** | anyone | the commons tree; each course with its branch, its purpose, its licence, *why it was passed on*, and **letters back in words, never a count**; the bare branches, named; how a course gets on the tree |
| **The Mission Board** | anyone | the F→S ladder (B, A and S "not written yet"); a mission's plan and what it is missing; **who is carrying what — never who is ahead**; "add to what is missing" open to everyone |
| **The Inner Pavilion** | people who have made something | how you come in (outer court lived in, one course of your own or one walked with your notes, a sitting practice that keeps a record); **your page** (your tree as you choose to show it, what you gave, letters received); **Letters**; **the Round Table**; **carry a piece** |

**What it refuses, out loud, on the page:** no feed · no likes, followers or
streaks to perform · no ranking of people · no ads and no data (there is none
to sell) · **the server never judges.** Each of these is already a rule of this
codebase. The site only has to keep them.

**How you come in without an account:** the graduation packet. When the gate
is met, the Pavilion writes a packet signed with a keypair that only that
machine holds. That public key is the door. There is no password and no email.
This is PRIVACY-AND-WEBSITE §1.4 and COMMONS-BACKEND "identity without
accounts", unchanged.

## 4 · What makes it appealing, in order — most of it is in the app

Each item is a reason, and each one is honest only once it is built.

1. **A first armful of books** (`THE-WELCOME-PACKET.md`), so day one is not an
   empty Library. The hook already waits in `tutorialStart()`.
2. **Sebastian as a real butler.** *"Remind me Thursday at 2"* becomes a card
   with a press; the capped day block; reminders you set reach you. **This is
   the reason to open it tomorrow**, and a community is made of people who
   came back.
3. **A course packet that carries the course**, not its titles
   (`RICH-COURSE-IMPORT` Phase D), and **letters back**: taking a packet makes
   a small thank-you file, and the giver's tree shows it as gold. This is the
   first thing a person can give, and the first thing that tells them it
   mattered.
4. **The sit.** The Inner gate names *"a sitting practice that keeps a
   record"*, and there is nothing underneath it: `toggleMeditate()` changes a
   posture. The gate cannot be honest until this exists.
5. **★ The four people, one course each, on a bare branch.** This is the
   demonstration that matters more than any page. Right now the commons tree
   has one author. The first fruit on it signed by somebody else is the moment
   the Pavilion becomes a community. It costs nothing, and it needs a build in
   their hands.
6. **Then the static site** — front door and Commons — once there is something
   to show. It is Phase 1½ of COMMONS-BACKEND: an `index.json` and an
   `index.html` over the same folder of packets. **It can live on Vercel**,
   where the web build already deploys (<https://sandpiviliongame.vercel.app>),
   for nothing, with publishing as the steward committing curated packets.
   That needs GitHub back.
7. **Then the Inner Pavilion online**: keys, graduation packets, letters and
   carrying. This is the first thing that needs **writes**, which means
   COMMONS-BACKEND Phase 2 (a small signed API) and a real server decision.

## 5 · Open, for the steward

- **Where the site lives, and its name.** Vercel (free, static, already there),
  or the €4.50 VPS in COMMONS-BACKEND. There is also the separate `sand-pavion`
  repository, meant as the "Outer Vessel" (PRIVACY-AND-WEBSITE §2), which is not
  on this machine: does the front door live there or here?
- **Whether the Inner pages are readable by everyone** — the missions are — and
  only the *writing* waits on the key. The lean is yes: the gate is on the
  claim.
- **The Round Table's medium**, for a standing hour: in the app, or a plain
  video link.
- **Letters: how slow.** Once a day is the sketch. It follows the pacing rule:
  slowness has to *be someone*, not a delay made to look like pace.
