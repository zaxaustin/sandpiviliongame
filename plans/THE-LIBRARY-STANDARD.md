# The Library standard — copy what libraries already do

*Written 2026-12-21. Open plan: nothing below is built except where it says so.*

> *"we should take a pause here and look at what is already established in
> online libraries and copy those existing systems — we are just putting it
> together."* — the steward, asked where a newcomer's first books should come from

> *"set up a system for the library for me and other people — we have the
> protocols in place but they're not good for new users or have a game-like
> system that makes this better for the frontend users."*

**The steward's choices (2026-12-21), binding:**
- **First books:** step one of the walk is a **guide**, not a delivery. The
  welcome packet comes **at graduation** (as [`THE-WELCOME-PACKET.md`](THE-WELCOME-PACKET.md)
  always said).
- **What makes it a game:** the **shelves fill in the world**; **growth badges,
  once each**; and **share a shelf with a friend**.
- **Where the text comes from:** copy the established systems. That is this
  document.

---

## 1 · What the established libraries do

Read 2026-12-21. Every row is a system that millions of people already
understand, which is the point: a newcomer who has used any of them already
knows how ours works.

| system | what it standardised | what we copy |
|---|---|---|
| **OPDS** (the catalogue feed every e-reader app speaks: KOReader, Thorium, Moon+, Calibre) | A book is an entry with title, author, language, subjects, rights and **acquisition links**; a catalogue is a feed you browse, search and take from with one tap | The **shape of a catalogue entry**, and the **browse → take one** gesture |
| **Project Gutenberg** | Catalogue data is **public domain** and published for programs to use (offline catalogues, OPDS). Subjects are **Library of Congress subject headings**, plus Gutenberg's own **bookshelves**. The site itself is for **humans**: robots get blocked, and heavy users are asked to use the catalogue files and host their own feed. The XML OPDS feed sunsets in 2027; OPDS 2 (JSON) is in testing. | Read the **catalogue files**, never crawl the site. One book on one press is a person's download, not a robot's |
| **Standard Ebooks** | Clean, typeset public-domain EPUBs. The **New Releases** feed is open to everyone; the full catalogue feeds and bulk downloads are a **Patrons Circle** perk; single books are free to download | Link to single books; never assume the full feed |
| **Open Library** | Three **reading shelves** every reader already knows: *Want to read · Currently reading · Already read*. Free search and subject APIs. **Lists** anyone can make and share | The **three reading shelves**, and **a list as the thing you share** |
| **Calibre** (the desktop library manager) | Several **libraries**; **tags** (can be nested); a **virtual library is a saved search**, not a copy; a content server that publishes your library as OPDS | **Shelves you name are saved views, never copies**; your library can be offered as a feed |
| **Library of Congress Classification** | 21 main classes, A–Z (B philosophy & religion, P language & literature, Q science…). The outline is **free to read online**. Dewey is **under copyright** (OCLC) | If one subject scheme is adopted, it is **LCC's main classes**, not Dewey and not one we invent |
| **Goodreads / LibraryThing** | Shelves, ratings, a yearly **reading challenge** | The shelves only. **Not** the challenge: a count to beat is a score, and THE-THREE-TIERS rules out points and levels |

Sources: [Gutenberg robot access](https://www.gutenberg.org/policy/robot_access) ·
[Gutenberg offline catalogues and feeds](https://www.gutenberg.org/ebooks/offline_catalogs) ·
[Linking to Gutenberg](https://gutenberg.org/policy/linking.html) ·
[Standard Ebooks feeds](https://standardebooks.org/feeds) ·
[Standard Ebooks bulk downloads](https://standardebooks.org/bulk-downloads) ·
[Open Library search API](https://openlibrary.org/dev/docs/api/search) ·
[Open Library reading log API](https://openlibrary.org/dev/docs/api/mybooks) ·
[Gutendex](https://github.com/garethbjohnson/gutendex) ·
[calibre content server](https://manual.calibre-ebook.com/server.html) ·
[calibre GUI (virtual libraries)](https://manual.calibre-ebook.com/gui.html) ·
[LCC outline, free online](https://www.loc.gov/aba/cataloging/classification/lcco) ·
[OPDS](https://en.wikipedia.org/wiki/Open_Publication_Distribution_System)

---

## 2 · The five layers, and what we already have for each

The scout of 2026-12-21 (a fresh save, by mouse) found the Library sorting
books **four different ways**: tradition shelves in the form, *kinds* in the
Index, "your shelves" in the Catalogue, and named shelves on Your Shelf, with
"Unfiled" stored as `Personal`. Every established library separates the same
five questions. Separating them is most of the fix.

| layer | the question | the standard | ours today | change |
|---|---|---|---|---|
| **1 · the record** | what is this book? | OPDS / Dublin Core: title, author, language, subjects, rights, source | catalogue rows carry title, `attribution`, licence, `source_url`, tradition | Call `attribution` **"By"** on screen (the reader says "Source: Epictetus"). Keep subjects from the source when it has them (Gutenberg's LCSH) |
| **2 · where it sits** | which part of the library? | **one** classification scheme | tradition shelves, *kinds* and named shelves, all at once | **Decision A** below |
| **3 · you and it** | have I read it? | Open Library's *Want to read · Reading · Read* | `readingPos` (page) and `read` exist; Today already says "continue from page N" | **Derive** the three from what you did (opened, paged, finished). Never stored, never asked |
| **4 · finding more** | where do I get the next one? | an **OPDS catalogue**: browse, take one | a 1,325-word intake panel; sites named in `<code>`, not linked, 1,900 px down | **The guide** (L3) |
| **5 · sharing** | how do I give my shelf to someone? | Open Library **Lists**; Calibre's server | `openDroppedBundle` (sha256-checked, manifest shown before anything lands); `data/bequests.js` carries a book manifest | **A shelf you share is a list** (L6) |

**The line that does not move** (`data/sourcing.js`, the steward 2026-08-02):
*"Local libraries for personal use can be OK, but SPREADING it for free is where
we draw the line."* A shared list carries **titles and where to get them**,
plus the text only where the licence is public domain or CC0. A personal copy
never leaves your machine through a share. That is also exactly what Open
Library lists do: they point at books, they do not contain them.

---

## 3 · The game layer — the steward's three picks, made of evidence

THE-THREE-TIERS holds: every mark is **something you actually did**, never a
point, a level or a score. The 🌱 HUD pill ("it grew", no number) is the
precedent.

- **The shelves fill in the world.** Today the room is painted full whatever
  you own: the scout's screenshots of 0 and 10 books are **pixel-identical**.
  Draw each shelf from what is on it: an empty case is empty, and a book you
  bring in appears on its shelf as a spine. Derived on every draw from the
  catalogue, never stored. The Your Shelf case by the reading nook first.
- **Growth badges, once each**, in the existing badge book, a handful only,
  each given for a real act:
  - *the first book you brought in yourself* (there is none today; stage 1 is
    proved by a count);
  - *a book read to its last page*;
  - *a shelf of your own named and filled*;
  - *a shelf you handed to someone*.
  The once-per-subject rule from the missions standard applies where a badge
  could repeat.
- **Share a shelf with a friend:** L6 below.

---

## 4 · The order of work

Each is one branch, tested and looked at, per CLAUDE.md.

| # | slice | needs a decision? |
|---|---|---|
| **L1** | **The newcomer's first book, without friction** (the scout's list): 🎒 in the full-text view; "📖 Open it now" keeps the way back to the walk; a 📁 *Choose a file* button on the intake's first card; *where to get books* first, as real links; the welcome stops promising books that are not there; "By", not "Source"; stale lines in PROTOCOLS Protocol 1 and the intake | no: **✅ built 2026-12-21** (`test/live/first-book.mjs`) |
| **L2** | **The three reading shelves**, derived: Want to read (never opened) · Reading (a page kept) · Read (finished). Shown on Your Shelf and in the reader | no: **✅ built 2026-12-21** as 📚 To read · 📖 Reading (a page past the first, or a note in your own hand) · ✅ Read (your press, and the same press takes it back). Views, never places; nothing stored but the press (`data/reading-shelves.js`, `systems/library/commands.js`, `test/systems/reading-shelves.mjs`, `test/live/reading-shelves.mjs`) |
| **L3** | **The guide at step one**: a short list of good first books, each with its real page (Standard Ebooks or Gutenberg), what to press there, and the drop zone beside it. The walk's beat-1 note names it | **Decision B** |
| **L4** | **Where it sits**: one scheme, everywhere | **Decision A** |
| **L5** | **Shelves fill in the world** + the growth badges | no: **✅ built 2026-12-21.** Your Shelf's case draws one spine per book you brought in (the demo excluded), ✅ books wear a gold band, past twelve they lie stacked on top; one tile outside, every book inside (*the TARDIS rule*). Badges once each: 📥 A Book You Chose, ✅ Read to the End, 🗄 A Shelf of Your Own (three books on a shelf you named). **The fourth, a shelf handed on, comes with L6** (`data/library-growth.js`, `test/systems/library-growth.mjs`, `test/live/library-growth.mjs`) |
| **L6** | **Share a shelf**: export a shelf as a list (titles, authors, source links, and the public-domain texts); a friend drops it in, sees the manifest first, takes what they want | decided (§5). **L6a ✅ built 2026-12-21**: 🤝 Share on a shelf you named → one file, 🌍 free / 🤝 declared / 📋 list; the receiver reads any declaration before anything is added; a stripped or relabelled file is not trusted (`data/shelf-share.js`, `test/systems/shelf-share.mjs`, `test/live/share-shelf.mjs`). **L6b next:** the pull between Pavilions, and the fourth growth badge (a shelf handed on) |
| **L7** | **The welcome packet at graduation** ([`THE-WELCOME-PACKET.md`](THE-WELCOME-PACKET.md)): the L3 list, offered as a choice, carried by the L6 list format | after L3 and L6 |

## 5 · Decisions for the steward

- **A · One scheme for where a book sits.**
  1. **Library of Congress main classes** (21, A–Z: the free, established one;
     what Gutenberg uses); the tradition shelves become the subdivisions of
     B (philosophy, religion) where they live now.
  2. **Keep the tradition shelves as the rooms** and make *kind* and named
     shelves **saved views** (Calibre's virtual libraries) rather than places.
  3. Something else.
- **B and C · ANSWERED 2026-12-21**, in one message:

  > *"I wanted to use a docker like system to have books in fetch it in
  > between different pavilions and different people. Shared shelf can be
  > anything as long as it's declared ahead of time Be like warning this is
  > in copyright safe and if it is copyright safe then it should be more
  > publicly available than something that can be just shared privately My
  > idea is to make sure we cover our ass liability wise but also as freely
  > as possible that people share knowledge I understood in life there's
  > always a give and take let that take be knowledge and let us work hard
  > to give more of that out to the world"*

  **What it decided.** Every book travels one of three ways, chosen by the
  evidence in its text (`data/copyright.js`, never a model) and by a press
  (`data/shelf-share.js`):

  | | what goes | who may have it | how far it may go |
  |---|---|---|---|
  | 🌍 **free** (open licence, public domain) | the text | anyone | may be passed on again; the only books that may ever go somewhere public (the pool, a website), which also needs `mayEnterCommons` (freely gathered too) |
  | 🤝 **declared** (in copyright, or not established) | the text, **only after the sharer presses the declaration** | the person it is handed to | hand to hand only; never public; stays declared on every re-share |
  | 📋 **list** | title, author, where to get it | anyone | anywhere; what a declared book becomes if not declared |

  **The honest limit, said in the panel itself:** *a declaration is not a
  licence.* It records who chose to share what, before the fact, and it keeps
  the Pavilion a tool a person uses rather than a publisher: **nothing in
  copyright is ever hosted, listed publicly, or sent anywhere without a
  person's own press.** It does not make an unlicensed copy lawful where the
  law says otherwise, and the person sharing carries that. **Before any
  public pool or website goes live, a lawyer should read this table**; the
  hand-to-hand file is the same thing an email attachment already is.

  **"Docker-like", taken literally:** a shelf is a manifest of books with a
  sha256 per text, exactly like an image's layers. **L6a (built today)** is
  the file you hand on. **L6b** is the pull: one Pavilion fetching a shared
  shelf from another's pool (MinIO, already running here) on a press, with
  the same manifest shown first; 🌍 books only, unless the two people have
  each declared. Decision B's narrower question, fetching a single book from
  Gutenberg's own link on a press, is read as **yes** by the same answer;
  it is L3's to build.

## Verification, when built

- A fresh save is still **empty**, and every suite still exercises the empty
  shelf (rule 1; THE-WELCOME-PACKET's guard).
- Tests use `test/live/_books.mjs` and `library-sources/`, never a packet.
- Look at it: the room at 0, 1, 3 and 10 books must **differ**.
