# The Sand Pavilion — A Visitor's Handbook

This is the user manual: how to actually *live* in the Pavilion once it's
running — every room, every desk, every resident, and where your things are
kept. It assumes nothing technical. Getting the app running in the first
place is the [README](README.md)'s job ("Running it — every mode"); filling
your Pavilion with books and your own AI is [`PROTOCOLS.md`](PROTOCOLS.md)'s
job. This handbook is the layer between: *what everything is and how to use it.*

Two promises, up front, that make the rest easy to relax into:

- **Nothing breaks by clicking around.** Every panel closes with Esc or the
  ✕ in its corner. There is no wrong door.
- **Nothing phones home.** Everything you write, read, and plan saves to
  this device. The only network the Pavilion touches is the one you
  deliberately give it (your own local AI, or a cloud key you add yourself).

---

## 1. The controls, all of them

| Key | What it does |
| --- | --- |
| **Arrows / WASD** | Walk |
| **E** (or Enter) | Talk, read, open a desk, fish — "interact with what I'm facing" |
| **Esc** | Close whatever's open; with nothing open, the pause menu |
| **☰** (corner button) | The pause menu, same as Esc |
| **M** | Meditate in place — cycles sitting → lying → standing; any step ends it |
| **`** (backtick) or **🎩** | Sebastian, at a word: type what you want, from anywhere, over whatever is open |

**With a book open**, the arrows change job rather than doing nothing:

| Key | In the reader |
| --- | --- |
| **← →** | Turn the page |
| **↑ ↓** | Scroll the page you're on |
| **Esc** | Close the book (your place is kept) |

Typing in the note box takes the arrows back, so writing a note never turns the
page out from under you.

On a touch screen, an on-screen D-pad and E button appear on their own.

**Esc is the whole map.** The pause menu opens on *your day* — ☀ Today, the
calendar, the Log, your notes — and your save. One button in it, **🚪 All
rooms**, turns to its second page: **every room in both Grounds**, grouped
under the room it stands in — the Writing Desk under the Study, the Grant Desk
and the Commons Table under the Café, the Record Stone under the Inheritance
Hall, and so on down to the pond's Hearth. **← Back to the menu** goes back a
page; **Esc** closes it like any panel. You can walk to any of them too, and
walking is worth doing; it is just never the only way in. If a room exists, it
is on that page.

**Sebastian, at a word.** Press **`** (the key above Tab), the **🎩**
button, or **🎩 Sebastian, at a word** in the menu's *Your day*, and type. An
empty bar shows your day and a row of examples; pressing one fills the box so
you can see what it does (it still writes nothing until you press). **Esc**
or **✕** closes it. He understands five things without any AI at all, so this
works the same on a slow model or on none:

| You type | He does |
| --- | --- |
| `today` · `what's on today` · `agenda` | reads you today's calendar and to-dos, four lines at most |
| `remind me at 4pm to stretch` · `remind me in 20 minutes to check the oven` · `remind me tomorrow at 9am to pay rent` | a reminder on the calendar, with the bell on |
| `todo: buy milk` · `add call the bank to my list` | a to-do on today |
| `note: …` · `add a note: …` · `jot down …` | a note in Your Notes, in your name |
| `fix: the reader lost my page` (or `bug:` / `friction:`) | a note tagged **friction**, stamped with where you were — so what annoyed you can be found and fixed |
| `open the calendar` · `go to the lab` · `the library` | opens that room |
| `block 2-4pm for writing` · `book a call with Sam tomorrow at 3 for an hour` · `schedule the dentist friday at 2:30pm` | an entry on the calendar, belled so it reaches you when it starts |
| `call mum at 4pm for an hour` · `dentist friday 2:30pm` (a time, no verb) | offers an entry first, a plain reminder second, or asking him — you choose |
| `move the dentist to 5pm` · `push stand-up to monday` · `push lunch back 30 minutes` | moves it (changing only the start keeps its length) |
| `what's next` · `what should I be doing` | what you're on now, until when, and what comes next |
| `when am I free` · `when am I free tomorrow` | the open stretches of the day, between 08:00 and 22:00 |
| `how's my week` · `how did I do` · `how was today` | the week (or today) as your calendar and your own answers have it: the 🎯 blocks you **kept**, **partly** kept, did **not today**, or have **no answer yet**, by name; what you tended and rested; time toward each of your subjects; a few plain facts with their reasons. No score, and resting is never counted against you. Ends on a door to *Your track record* |

Anything else goes to his chat, as your words — **when an AI is connected.**
With none, he does not open a conversation that cannot answer you: he says so
in the bar, with your words, lists what he *can* do (each one pressable), and
offers **🔌 Connect an AI**. While you type he shows what he
understood; when a phrase could mean two things (`at 3` is 3 am or 3 pm) he
shows both and you pick with ↑ ↓. **Nothing is written until you press.** The
first time, each kind shows a card: **Do it**, **Always do this for
reminders** (or notes, to-dos, calendar entries, or moves: one kind at a time), or **Cancel**. Opening a
room is always your own Enter.

**Everything he does can be undone.** *What Sebastian has done* lists it,
newest first, each with **Undo**; undoing is recorded too, so the history is
never rewritten. If you changed the thing yourself since, Undo shows you both
versions and asks. The same list shows which kinds he may do without asking,
each with **Ask me first** to take it back.

**Staying on topic.** Under the top-left corner, a quiet line says what you're
on and what's next, for example *▶ Now: Deep work · until 11:00 · then Dentist
14:30*. It never pops up or chimes, it disappears when nothing timed is left
today, and clicking it opens today's calendar. In **☀ Today**, a calendar
entry shows its time (*📌 14:30–15:30 Dentist*) and pressing it opens that
day in the calendar. **📅 Sebastian's Calendar** sits in the
menu's *Your day*, and opens on **today** (the month is one press back, at the
top). The day view marks the
entry you're in with **▶ now**, lists your free stretches, and has a **🎩 Tell
Sebastian** button: anything you type there without a day lands on the day
you're looking at.

**Reminders reach you while you work.** A reminder you set taps you on the
shoulder even with a panel open: a small card by the phone, once, never a
popup.

**And outside the Pavilion, if you want them to (desktop app).** In *What
Sebastian has done*, under **How he reaches you**, press **Let them reach me
outside the Pavilion**. From then on a bell you set also arrives as a Windows
notification when the Pavilion is minimized or behind another window, and
clicking it brings the Pavilion back with Sebastian's bar open. When the
Pavilion is in front of you, it is the usual quiet card instead, never both.
**Quiet for today** silences him until tomorrow; **Only inside the Pavilion**
turns it off. He reaches you only for the bells you set: he never looks at
other apps, sites or your screen. If Windows' *Do not disturb* is on, Windows
holds the notifications until it ends. The web version rings only while its
tab is open, and says so.

**🎯 Keep me on it.** Any calendar entry with a start *and* an end has a
**🎯 Keep me on it** button in the day view (or tick the 🎯 box when you add one
by hand). Sebastian then checks in at the start, halfway (for blocks of 45
minutes or more), and at the end, and the day says the times. Each check-in is
the same small card, with the answers as buttons: at the start **On it**, in
the middle **Still on it** or **Back to it**, at the end **Kept it**,
**Partly** or **Not today**. **Change the plan** opens his bar with the block
already named (*move Writing to *…), so the new time is a few words away. It
moves nothing until you press. **Quiet for today** is on every card. Every
answer has an **Undo**. What you answered at the end shows on the block
(*You said: partly*), as a plain fact about the day and never a score. A block
that ended unanswered offers the three answers right on the calendar.
He asks only about the latest point: open the Pavilion after a block ended and
he asks "How did it go?" once, not three times. If you let him reach you
outside the Pavilion, check-ins arrive as Windows notifications like your
bells. Clicking one opens his bar on the question. **If you have been away from
the computer for five minutes, a check-in waits until you are back.** He knows
only *that* you are away, never what you were doing. A 🎯 block's start
check-in is its bell, so it rings once, not twice.

You can also say it: **"block 9-11 for writing and keep me on it"** makes the
entry and marks it 🎯 in one go (one Undo takes back both). **"keep me on it"**
marks the block you are in, or the next one today, and **"keep me on
writing"** marks one by name. **"stop checking in"** unmarks it. Marking an
existing block always shows a card first; it can never be set to "always".

**📍 Where its work happens.** A 🎯 block shows a room under it, guessed from
its title (*Writing* → the Writing Desk, *Read …* → Your Shelf, *Lesson …* →
the Course Board) and labelled as a guess. Choose another room from the list,
or **Anywhere** if it does not belong to one. A title that names no room gets
no guess: a wrong room would be worse than none. If you have had another room
open for **ten minutes** during the block, the line at the top of the screen
says *▶ Writing · you are away from the Writing Desk*, with **Back to it**,
which opens the room when you press it. It never pops up, never chimes and
never moves you, and it is not saved anywhere. His calendar and his bar don't
count as away, and neither does the title screen or a dialog; *Quiet for today*
quiets it. He knows only which panel is open, never what is in it.

**Saving is automatic.** Every real action persists immediately. The title
screen tells you plainly whether saving to this device is working.

---

## 2. The map — what's where

**There are two Grounds, and one road between them.** They are not gated, not
earned and not sequential — just two places, the way a village has a quiet end
and a working end.

| **The Pavilion Grounds** — where you study alone | **The Works** — where you make, meet, give and rest |
|---|---|
| the Keep | the Workshop (three floors) |
| the Library (+ second floor, and something else) | the Café |
| the Study | the Inheritance Hall |
| | the pond, and the dock |

Walk **east along the plaza road** to go from the Pavilion to the Works, and
back west to return. Signposts stand at both ends.

**You never have to walk it.** Press **Esc**, then **🚪 All rooms**, and the
menu lists *every room in both Grounds* under the room it stands in. Walking
is scenery, not access; nothing in this Pavilion is reachable only on foot.

- **The Pavilion Grounds** — the quiet end. The Keep to the north, the Library
  and the Study to the west, wandering deer and bunnies, and the road east.
- **The Works** — the working end. The Café and the Workshop face each other
  across a sand plaza with **the Hearth** burning in the middle; the
  Inheritance Hall stands off down its own lane at the southwest; and the pond
  is in the southeast corner, with **SAGARA the Fisher** on the bank. Face the
  water from the dock and press **E** to fish.
- **The Library** (west of the Pavilion Grounds) — shelves of real, readable books, a shrine by the
  door, a bean-bag reading nook, and **Your Shelf** (see §4). It is bigger
  inside than outside. The ground floor holds six lineage shelves; a **spiral
  staircase at the back (east side)** climbs to a **second floor** — Hindu and
  Native American traditions, and the **Fiction** and **Non-fiction** wings —
  so the collection can grow past one room. There may be more to this room than
  is written here.
- **The Study** (through the Library's east door, or its own south door) —
  the day-planning room: the Writing Desk, the **Learning Desk**, the Course
  Board, the Learning Tree, Your Notes, the Computer, and the Request Board.
- **The Workshop** (the Works, north-east) — the working building, three floors. Ground
  floor: Sebastian, his calendar, the Archive / Research / Caravan desks.
  One floor up: the Records Hall. Above that: an unfinished floor, honest
  about being unfinished.
- **The Café** (the Works, north-west) — the outward-looking room: the Counter, the Grant Desk, and
  **the Commons Table** (see §11), where work people wrote and chose to hand on
  is laid out for anyone, and where your own goes out if you decide it should.
  The Commons Table needs no account and no server.
  **The two boards on the wall — the Notice Board and the Residents' Board —
  are dormant in this build, on purpose.** They are the other kind of sharing:
  they need a shared database that does not exist yet, so they open and tell
  you so rather than doing anything. Nothing is broken; there is simply nothing
  behind them until a Commons server exists. Everything else in the café works.
- **📇 The Catalogue** (the Index → 📇 Browse by section, or All rooms → The
  Library) — the whole Library sorted
  into a real catalog for when it gets big: **Section → Subsection → books**
  (Religion & Spirituality → Buddhism / Hinduism / Daoism…, plus Philosophy &
  Classics, Science, Non-fiction, Fiction). The physical shelves stay a curated
  handful; the Catalogue holds *everything*, your own 👤 books included.
- **The Inheritance Hall** (the Works, southwest corner, down its own lane) —
  a walled garden with no roof and no door, and the
  only place here that arrives **completely empty**. See §10: it's ground you
  plant things in, and it holds nothing except what you or someone else put
  there.
- **The Keep** (north of the Grounds) — the Pavilion's temple: the Buddha
  and Ganesha shrines, the eight signs of the Eightfold Path walked south
  to north, and the Mountain Monk's own quarters. Walk up to any of the eight
  fold-signs and it opens as a **reflection ladder** — write where you honestly
  are with that aspect of your life and one way to push it further, kept and
  added to over time. It's never scored and never "done" on purpose: the point
  is that you can always keep climbing. The Monk can be asked about any single
  fold right from its panel.
    - **You no longer have to walk to a stone to open one.** `☸ The Eightfold
      Path` in the pause menu's 🚪 All rooms opens the path at the first fold, and a strip of
      numbers moves you between all eight. ⚠ Nothing on that strip is ever
      marked done, and that is deliberate — a fold is not a task you complete.
    - **📚 A course for the fifth fold.** *Right Livelihood — the fifth fold,
      asked honestly* is on the Course Board's starter shelf: five modules on
      what you can actually do, what your living costs and who pays for it,
      what you would refuse, and where your practice and your earning already
      touch. It ends by handing you to the Right Livelihood ladder, and it is
      offered rather than installed — nothing is pinned until you press.
    - **🗺 The Mission Board** stands on the west wall, a pace from **Right
      Livelihood**, and that placement is the whole idea. A **mission** is work
      that outlasts a day and usually outlasts a person: F is standing on your
      own feet, E is one useful thing kept running where you live, D is a
      neighbourhood good that survives you stepping back, and the ladder goes
      on past those to ranks nobody has written yet — which say so plainly
      rather than being hidden.
    - **All of it is open to read from your first minute** — every rank, every
      plan, and everything still missing from one. Nothing is scored and no
      rank is ever put on *you*.
    - **What is missing** is a permanent section on every mission, not a
      footnote. You can add to it, and what you add is marked as yours.
    - **The one thing that waits** is *carrying* a piece — taking a work
      package into your own day. That opens when you have made a course of your
      own and edited it until a stranger could walk it. Until then the button
      tells you so in a sentence; it does not go quietly grey, and nothing else
      is locked.

---

## 3. The residents — who to talk to, for what

**👥 Who to ask** in the pause menu is the directory, and it is the short
answer to this whole section. Seven residents, each a different **job** rather
than a different voice — ask the wrong one and you get a worse answer than the
Pavilion can actually give. Every card is a door: press it and you are talking
to them, wherever you happen to be standing.

- **Sebastian — the hub.** Your day: the plan, the calendar, what is due.
  **Start here**, and ask him when you don't know who to ask.
- **Quill — the librarian.** What is on the shelves: finding a book, what one
  is about, summarising and comparing.
- **The Tutor — the teacher.** Breaking a hard thing down until it is genuinely
  understood, then quizzing you and reviewing your work.
- **The Steward — the workhorse and the go-between.** The preparatory work
  (**📋 pre-notes on a book before you read it**), where you stand on the
  progression path, and who to take a given job to.
- **The Investigator — evidence and claims.** Is it true, and what would show
  it wasn't.
- **The Mountain Monk — meaning and conduct.** The question the others hand over.
- **The Computer — the terminal.** Lists and searches this machine; mostly needs
  no AI at all.

Any of them will hand you on **by name** when a question isn't theirs. That is
part of the job, not a brush-off.

**The two buttons beside the chat box.** **Ask** sends your question. **🔎**
sends the same question *and* searches everything you have ever written for it —
so *"what did I write about impermanence?"* has a real answer. It is a separate
button on purpose: one press, one question, one search. There is no switch that
leaves it on, because your notes being read should always be something you just
did, not something you once agreed to. What it finds is shown to you and goes
into your 🎒 backpack, so you can see it, carry it elsewhere, or put it down —
and 🔒 sealed notes are never searched, even by this.

In a browser tab the 🔎 is **locked**: searching your own notes needs the small
database the desktop app carries. Press it and it tells you so. Everything else
in the conversation is identical, and anything already in your backpack is being
read regardless, because you put it there.

**They speak at the pace of speech, and the pace is yours to control.** A reply
arrives in the log a few words at a time rather than landing as a wall of text —
about the rate a person reads comfortably, and **the Mountain Monk is slower**,
because that is who he is. The words themselves are already here; only the
*showing* is paced, so nothing is waiting on it. Three controls, and all three
are one press:

- **⏸ Hold** appears under the log while a reply is being said. It stops the
  reply exactly where it is, so you can finish reading a sentence without
  chasing it; the row then reads

  > ● held — they are mid-sentence, nothing is lost

  and the button becomes **▶ Carry on**, which picks up at the same character.
- **Click the log** to skip straight to the end.
- **📱 Pocket it** to walk off. They keep talking while you are away, so you
  come back to where they have got to rather than to the beginning.

Nothing here can lose you a word: the whole reply exists the moment it arrives,
and every one of these only changes how much of it is on screen.

### A little more on three of them

- **Quill** (the Library) — ask what to read given where you actually are in
  life, not just what a book is called. When a conversation turns into "I
  should study this properly," she can draft it into a course you pin to the
  Course Board. *Breaking the subject down afterwards is the Tutor's job.*
- **The Mountain Monk** (the Keep) — always runs on the largest AI model
  installed on your machine and takes real time to think; his reasoning streams
  live, so you can watch the thought form. Slow and profound is the job
  description, and it is a standing rule rather than an accident.
- **Sebastian** (the Workshop) — reads the honest shape of your day and can
  draft a schedule in conversation, dropping it — timed events and all —
  straight into your day. Pick his **path**: **🌱 Ease in** (one meaningful
  thing, kept light) or **🎯 Work mode** (a real schedule he'll hold you to).

They only talk once an AI connection exists (§7). Before that, everyone
still has scripted things to say, and every desk still works.

**Tell a resident something once, and have it stick.** In any conversation, the
**✎** button on the right sets **standing instructions** for that resident —
something they should carry into every reply without you retyping it. *"I'm
working through electronics this year." "Answer in Spanish." "Keep answers to
three sentences." "I work nights; never suggest a morning."* There are
suggestions to click, tailored per resident, and each resident has their own.
It's added to what they're told, never replacing who they are — and if your
instruction genuinely clashes with their character, they'll say so rather than
quietly ignore either.

**See exactly what your AI was sent.** The **🔍** button beside it shows the
last thing handed to your model, verbatim: the full instructions, your message,
nothing summarised and nothing hidden. This is the one part of the Pavilion you
would otherwise have to take on trust, so it's shown to you in full — including
your own standing instructions, so you can watch them take effect.

---

## 4. The Library — reading, notes, and Your Shelf

- **Read a book:** face a shelf, press E, browse spines with ◀ ▶, open with
  E. Books with a **📖 Read the full text** button are complete, real,
  page-by-page texts, not summaries. **A book opens where you left it**, and
  says so above the text (*Back where you left off: page 4 of 9*) with a
  **⏮ Start from page 1** press. Just opening a book writes nothing; turning
  a page remembers it, pocketed or not.
- **Illustrated books keep their pictures.** Drop an `.epub` with diagrams,
  plates or step-by-step drawings and the figures come in with the text and sit
  on the page where they belong — a drawing book that says *"you can see that
  the outline on the left is very basic"* now actually shows you the outline.
  The book's cover appears beside it in the Index and on the shelf, and the
  Reader says how many illustrations came with it.

  **A book always tells you what it kept.** If some pictures were too large to
  keep, or the file uses a format this machine can't open, the book says so
  rather than quietly dropping them. **In a browser tab there is nowhere to put
  them** — a tab keeps everything in one small save — so you get the text and
  the cover, and the book says the desktop app keeps the pictures too.
- **Read aloud, and it stays with you.** 🔊 reads the page — and when the page
  finishes it **turns itself and keeps going**, so you can listen to a whole
  book without touching anything. **⏸ Pause** keeps your exact place, and
  ▶ Resume picks up mid-sentence, not from the top of the page. Voice and speed
  live in the pause menu's **🔊 Voice settings**.
- **A warmer voice, if you want one** *(desktop app only)*. The voices above are
  your computer's own — free, instant, and they sound like a satnav. At the
  bottom of **🔊 Voice settings** the desktop app offers **Kokoro**, a small
  neural voice that reads like a person. It is **entirely opt-in**:
    - **88 MB, downloaded once**, when you press the button. Nothing is bundled
      in the installer, and it goes into your own data folder.
    - **After that it never touches the network again** — not once, not ever,
      including with the machine offline. It runs on your processor.
    - **Four voices**: *Heart* and *Bella* (American), *Michael* (American, the
      steady one for long reading), *Emma* (British).
    - **It starts about two and a half seconds after you press read-aloud**, and
      then stays comfortably ahead of you. The system voice starts instantly —
      that is the whole trade.
    - **Switch back whenever you like**, with one press, and **🗑 Remove the
      download** frees the disk. Nothing about it is one-way.
  The system voice remains the default and never stops working; if the download
  is missing — a save carried from another machine, say — you are simply back on
  it, rather than pressing read-aloud and getting silence.
- **Nothing you do destroys the reading any more.** Close the panel, open your
  notes, walk off, talk to a resident — the book parks itself on the little
  card in the bottom-left corner, which shows where you are (`⏸ paused · p.34 ·
  41%`) and has its own ⏸/▶. If a resident speaks a reply, the book steps aside
  and waits rather than being lost.
- **Getting somewhere in a long book:** ±10 seconds for a misheard sentence,
  **±10% of the book** for real distance, **Go to page…** for somewhere exact,
  and **⏮/⏭ Chapter** to move a chapter at a time. Beside those buttons the row
  tells you where you are — **ch. 5 of 26** — and it reads the book's own table of
  contents where there is one, so a chapter carries its real name rather than a
  number. Plenty of texts genuinely have no chapters (the short suttas here, or
  anything converted from a PDF); those say **“no chapter marks in this text”**
  instead of leaving you wondering where the buttons went.
- **Every note you take knows where you were.** Jot one while reading and it is
  filed with its chapter and page — `ch. 5 · page 8` — so a thought you had six
  weeks ago can be found again by where it happened, not just when.
- **📖 All my notes on this book** (under the note box) gathers everything you
  have ever written about the book in front of you, in the *book's* order and
  grouped under its chapters — your own notes and the AI's together. It is the
  same Your Notes panel, narrowed; the **📚 Every book** chip takes you back out.
- **Listen while you jot:** start read-aloud, then use the note box right there
  (the audio keeps going as you type). Want your *whole* notebook while it plays?
  Press **🗒️ My notes (keeps playing)** — it opens Your Notes without stopping the
  reading, with a **▸ back to the book** banner to return. Listen, jot, come back.
- **Pocket a book and walk around:** press **📕 Pocket & walk** to close the
  reader and roam the grounds while it keeps reading aloud — exactly like
  pocketing a conversation with the phone. A small card sits in the bottom-left
  corner (it pulses while reading); tap it to drop back into the book — **on the
  very page you left**, not at the beginning — or ✕ to put it down.
- **Let the AI read with you:** the Reader always shows **✨ Overall impression**
  (its thoughtful take on the whole book) and, in the full text, **✨ Analyze this
  page** (a close read of the passage you're on). Click either with a local AI
  connected and it writes its take straight into your book notes below — a real,
  engaged use of your local model, not just chat. No AI connected yet? The button
  tells you so and points you to **⚙ Manage AI connections** rather than simply
  vanishing.
- **Every note says who wrote it, and that is not decoration.** Each one carries
  its author on the same line as its date — *user 1*, or *the AI, for user 1*
  with the model named. It reads the same way in three places: the Reader, the
  Writing Desk, and, most importantly, **inside the prompt a resident is given**.
  Before this, the assistant's own notes came back to it as *"their own notes on
  this book"*, so it could build you a lesson out of its own earlier output while
  believing you had written it.
  **The AI's notes are not hidden or filtered out** — they are real notes and
  they stay wherever notes go, including into what a resident reads. They just
  say whose they are. Notes written before this existed are labelled correctly
  too, worked out when they are read; nothing in your save was rewritten.
  Until profiles exist, everyone is *user 1*, said out loud rather than left
  blank.
- **Ask about the book while you read:** **💬 Ask about this book** (or, in the
  full text, **💬 Ask about this page**) opens a conversation with **Sebastian**
  grounded in exactly what's in front of you — the summary, or the page you're on.
  Ask him to explain a passage, define a word, draw out an idea, or just talk it
  through. **Pocket the chat** (the phone) to keep reading while he thinks, then
  tap to read his answer. This is the fastest way to *digest* a book, not just read it.
- **Take notes while reading:** the note box in the Reader files a note to
  that book (and that page, if you're mid-text). Every note has a
  **→ Bring to today's plan** button — one click and it lands on the
  Writing Desk as a "spark," attributed to the book. Reading becomes doing;
  that button is the whole point of the room.
- **🔬 Dissect this book — pull one apart over weeks, and keep it.** The
  Reader's **Work with it** row has **🔬 Dissect this book** (or, in the full
  text, **🔬 Dissect from here**). It opens a dissection that *belongs to that
  book* and stays: close the app, come back next month, it's all still there.
    - **Your question goes first.** "What am I actually after here?" — written
      before anything runs, the same discipline as the Bench upstairs. Every
      lens afterwards answers with it in view. A dissection with no question is
      just four paragraphs about a book.
    - **Then take passes at it,** one lens at a time: **◉ What is it claiming? ·
      ⚓ What is it resting on? · ⚠ Where is it weak? · ⚙ What do I do with it?**
      Each works on *where you actually are* — the page you opened it from, or
      the summary if no page was open — and the panel says which, always, so an
      appraisal of the blurb can never pass itself off as a close read.
    - **🗒️ Pull in my notes needs no AI at all.** It gathers the notes you typed
      beside the text, with their page numbers, into the dissection as a pass of
      your own. (Notes the AI wrote are deliberately left out — a dissection is
      meant to be yours.)
    - It's kept in **🔬 The Lab** under **Dissections**, and **→ Open an
      investigation from this** carries the whole thing into the Science Hall as
      real evidence when you're ready to make a claim of it.
- **📋 Today's Tasks** (pause menu, under **Your day**, beside ☀ Today — or ask
  Sebastian) — what you sat down to do today, at a size you can actually finish.

  **If the board is empty and you have never set a task, it offers you a first
  week**: bring one book in, leave one note beside it, take one step of a
  course — and one thing of your own, which it deliberately leaves blank
  because nobody here is going to suggest what your life should contain.
  Pressing that offer only **fills the form**; nothing is set until you press
  *Set it for today*, same as always. Once you have set one task the offer never
  comes back — it is a first week, not a standing suggestion.

  You can also say **which kind of day's work it is** — 🎓 learning or
  🌿 personal. Skip it and the Pavilion works it out where it honestly can (work
  taken from a course is study) and assumes nothing where it can't.

  This is not a to-do list and it does not follow you around. You set **two or
  three things**, each with a place it happens, and tomorrow starts empty. That
  is the whole point: it makes you scope the work to a real day, and it lets a
  big goal — *learning electronics*, say — be eaten one sitting at a time
  instead of sitting there being enormous. Name the bigger thing under **"part
  of something bigger"** and the board keeps showing you where today fits.

  Each step says **where it happens**, and the board takes you there in one
  press — get a text (the Request Board), read it here, draft a lesson from it
  with the Tutor, a step on the path, the desk, the bench, ask someone, write a
  note. One kind has no button on purpose: **🌍 out there.** *"Go to the town
  library."* *"Wire the 555 timer."* *"Read pages 40–60 on paper."* The Pavilion
  holds those and lets you tick them off, because it is here to support real
  study, not to replace it.

  **Nothing here is ever late.** When the day ends, what you set out to do and
  what you got to are both written into that day's log, honestly, and the board
  is clear again. Anything can be taken up again with **↻ Do this again today**.
  Finish everything you set for a day and it counts — there are badges for days
  finished and for days in a row. A new badge is said in a small strip at the
  bottom-left for a couple of seconds, never over a panel's title, and never
  while you are typing: it waits until you leave the box, and several are
  said together. All of them are in 🏅 Badges, in the menu.

- **Carry a book:** 🎒 takes it with you, readable from anywhere via the
  pause menu's **🎒 Your Backpack**.

  **Your backpack is what a resident can see.** This is the whole point of it,
  and it works in both directions: nothing of yours reaches a resident unless
  you put it there, *and* a resident genuinely reads what you did put there. So
  the way to have a real conversation about a book or a note is to carry it in.

  Open the backpack and the top line tells you exactly where you stand —
  *"3 of 4 things are visible to a resident when you ask"* — with a 👁 mark on
  each item that is. Things on the **↓ Pick up later** shelf are not in your
  hands, so they are not seen; 🔒 sealed notes are never seen. The cap of 20 is
  there to keep your attention on a few things rather than a hundred, and to
  keep a resident's reading small enough that it stays fast and stays accurate.
  Nothing is ever lost — everything is still in the Library and the Notes Log.

  If you want the numbers, **Your Data → "Show how much room the backpack is
  taking, in tokens"** adds a bar. It is off by default and only worth turning
  on when you are tuning a local model.
- **What a resident actually looked up, under every reply.** You never have to
  take their word for it. Three lines appear beneath the answer, and the app
  writes them from what it really sent — not from anything the model said:
  - *They can see what you are carrying* — the backpack items that fitted.
  - *📚 Searched the shelves for "x", "y" — 2 found: "…", "…"* — the Library
    search every resident makes on every question. **Nothing found is a real
    answer**, and it says so: it is a fact about your library, not the subject.
  - *📖 Read 2 passages from Walden (p.161, p.56). 853 of 2600 characters used.*
    — the pages of a **carried** book that were actually put in front of them.
  - *🔎 Searched your notes for "…"* — only when you pressed the 🔎 send button,
    never otherwise.
- **Carry a book and they can quote it.** The shelf search finds books by title,
  author and shelf; it does not read inside them. **Putting a book in your 🎒
  backpack does** — the Pavilion searches its actual pages for what you just
  asked and hands the resident the two best passages, labelled with the page
  numbers the reader shows you, so you can turn to them and check. Only what you
  are carrying, only the two books you picked up most recently, and never more
  than a couple of paragraphs in total. If nothing in the book matches, the
  receipt says so — that is a real answer about your book.
  Sebastian and the Computer do not get passages: one keeps your day and the
  other lists what is on this machine, and a page of prose helps neither.
- **Watching the model think.** **Your Data → "Let the model show its reasoning,
  and show it to me"**, off by default. With it on, a reasoning model thinks out
  loud first and a **💭 thought for a moment** panel appears under the reply. It
  is the best way to understand why an answer came out the way it did — and it
  is *much* slower: the same question to a 9B model here took **1 second off and
  107 seconds on**. Not every model can do it; the panel names yours and says
  which. Turn it on when something looks wrong, and off again afterwards.
- **The Index** (📑, from any shelf) — every text in one searchable list.
- **Dropping a BATCH — one subject at a time.** Whatever shelf is picked in the
  intake form is applied to **every file in the drop**. So name a shelf only when
  the whole batch really is that subject; a mixed pile belongs in **Unfiled**.
  Unfiled is not a limbo — it is the **librarian's inbox**. The AI sorter works
  the unsorted pile and deliberately leaves alone anything you placed yourself,
  so a batch filed onto the wrong shelf is the one state where it cannot help.
  If that happens: open **⚙ Manage my books**, click that shelf, and press
  **↩ Send all N back to the pile**. Nothing is deleted.
- **The shelf starts empty, and that is on purpose.** Nothing ships with the
  Pavilion — no starter books, no samples. A library nobody chose is inert, and
  filling your own is where the sense of owning it comes from. So the first
  thing to do in this room is put one book on a shelf.
  [`docs/BOOKS-TO-SOURCE.md`](docs/BOOKS-TO-SOURCE.md) is a starting list if you
  want a first armful. *(Earlier versions shipped 27 texts; they were removed on
  2026-08-10.)*
- **Your own books — the short version: drag the file onto the window.** A
  `.txt` or `.epub` dropped **anywhere on the Pavilion**, from any screen, lands
  on your own shelf and is readable at once, and when it is one book, the card
  that says so offers **📖 Open it now** and waits until you answer (*Later*
  puts it away). You do not have to be in a
  particular room, or on a particular panel. That is the whole method, and it
  works for every website in the world — if your browser can download it, the
  Pavilion can shelve it.
- **📥 Bring a Book In** — the intake table in the **Library**, standing right
  beside Your Shelf, and the walk's first step. This is the place to start if
  you're not sure how any of this works. Its **first card is for someone with no
  book yet**: links to Standard Ebooks, Project Gutenberg, SuttaCentral, arXiv
  and PubMed Central, and which download button to press on each. Then
  **📁 Choose a file…** (or drag it onto the window), and it says it landed,
  with **📖 Open it now**. The rest of the panel offers the type-it-in-by-hand
  form and tells you **exactly which folder on your disk** the text ends up
  in; a datasheet, a paper book and where books may come from are one press
  away under *More*. (The **Caravan Desk** in the Workshop is still there, and is
  now the specialist end of the same job — the review queue and importing a
  batch fetched by a connector.)
- **The longer form** — at the **Caravan Desk** (Workshop) or via *Add a text by
  hand*: drop an
  `.epub` or `.txt`, pick a shelf (it starts on **📥 Unfiled**, the sorting
  pile, which is right for a mixed batch), press **📚 Add to my Library now**,
  and **📖 Open it now** is right there on the line that says where it went. **Your
  Shelf is yours — no license or source needed.** A personal copy for your own
  reading is your business; leave those fields blank, pick any shelf, and it's
  in. (Only the shared **review queue** — a certified library for others —
  requires a real, redistributable license.) The
  book appears **on the shelf you chose** (e.g. *Paradise Lost* on Classics,
  under P), marked **👤** as your own addition, and readable like any other
  text — findable by walking to that shelf or by Index search. Every book you
  add also gathers on **Your Shelf**, the small case by the reading nook, so
  you can always find your own additions in one place. Full guide:
  [`PROTOCOLS.md`](PROTOCOLS.md) Protocol 1.
- **Add many books at once** — at the Caravan Desk, **drop a whole pile of
  `.epub`/`.txt` files together**, or use **📁 Choose files… (one or many)**.
  One file fills the form to review; **many files go straight to Your Shelf** on
  the shelf you picked, each marked 👤 as yours (personal copies, no license
  needed). A progress line counts them in, one bad file never stops the rest,
  and you can re-file any of them afterward under **⚙ Manage my books**.
- **Where a book's text actually goes, and how to tell.** Every book carries a
  small badge saying where *its own* text is kept — read from the book, not from
  what happens to be running, so the badge stays honest even when something is
  switched off:

  | badge | what it means |
  | --- | --- |
  | 🐳 **Docker** | in local Docker storage (MinIO). No practical limit, and shared between machines that reach the same container |
  | 💾 **this machine** | a real file in the app's own data folder. Hundreds fit; it never leaves this computer |
  | 📄 **in the save** | the text is inside the save itself. Only a few fit this way — a browser tab has roughly 5–10 MB in total |
  | 📝 **summary only** | a card with no full text behind it. There is nothing to open yet |

  There is a **shelf line** showing the whole tally, and the intake table tells
  you where the *next* book will go **before** you drop it.

  **The local shelf holds 500 books, and the number is yours to change.**
  📦 *Where your books are kept* shows what your library actually weighs and
  what the disk has spare, then lets you set the limit anywhere between 25 and
  5,000. It is a guardrail against a runaway import filling your disk — not a
  limit on what the Pavilion can hold.

  Past your limit the Pavilion does not simply refuse: it offers to raise it,
  and mentions Docker as the way past the disk entirely. **Lowering the limit
  never removes a book you already have** — it only stops the next one going to
  this machine.
- **Use `npm run electron:dev`, not `npm run dev`, if you run from source.** A
  browser tab cannot reach the database, your book files, or Docker, and browser
  storage is per address — so your library will look empty there even though it
  is perfectly safe. See §8.
- **📕 Your Shelf — your own shelves, your own names.** Walk up to **Your
  Shelf** (the case by the reading nook) and it opens **📕 Your Shelf**: every
  book you brought in, and the tools to sort them out. **No license and no
  source are ever needed here** — a personal copy is your business. Papers,
  drafts, a work manual, something you wrote yourself: all of it belongs here.

  The Library's own shelves are *lineages* — Theravada, Mahayana, Daoism,
  Chinese, Hindu, Tantra, Christian, Native American, Classics — and
  they were never going to fit a real personal collection. So **make your own**:
  press **＋ New shelf of my own** and name it whatever you actually own —
  *Electronics*, *Work*, *Recipes*, *Papers to read*. Your shelves exist only in
  your Pavilion, and one opens and reads exactly like any other shelf in the
  building.

  If your library is already a pile, the **Sort them out** section is the cure:
  search it, tick several books at once, and **move them all** to a shelf in one
  go. Anything not yet filed sits under **📥 Unfiled** so you can see the size of
  the job. Same-title duplicates are flagged.

  **🤝 Share a shelf.** Every shelf you named has a **🤝 Share** button. It
  makes **one file** you hand to someone however you like (email, a USB
  stick, a shared folder), and they drop it on their Pavilion window. Nothing
  is sent anywhere by itself. Each book travels one of three ways, read from
  the evidence in its own text:
  - **🌍 Free to pass on**: open licence or public domain. The text goes, and
    they may pass it on again.
  - **🤝 Hand to hand, declared**: in copyright, or its status isn't
    established. Its text goes **only if you tick the declaration**: *"I am
    handing these books to someone I chose, not publishing them … I have the
    right to share them, or I accept that sharing them is my
    responsibility."* They read your declaration before anything is added,
    and the books stay 🤝 on their shelf, so if they hand them on, they
    declare too. **A declaration is not a licence**; the panel says so.
  - **📋 On the list only**: the title, the author and where to get it. This
    is what a 🤝 book becomes if you don't declare.
  On the receiving end, the file's every book, how it came and any
  declaration are shown first, and **nothing is added until you press**.

  **Your reading: 📚 To read · 📖 Reading · ✅ Read.** The three shelves every
  online library has, kept for you from what you actually did, so there is
  nothing to file. A book is **📖 Reading** once you turn past its first page or
  write a note of your own in it; it is **✅ Read** only when *you* say so, with
  **Mark as read** in the reader (in the text itself, too, beside 🎒). Pressed
  by mistake? Press it again and it comes off. Each book on Your Shelf says
  where you are with it ("📖 Reading · page 4"), the three chips show just those
  books (a view: nothing moves), and **📖 Reading now** at the top opens each
  book you are partway through at the page you left. A note the librarian
  wrote does not count as your reading, and there is no goal and no count of
  books per year.

  **The case fills as you do.** Your Shelf in the Library room draws one
  spine for every book you brought in yourself, in the order you brought
  them, and a book you marked read wears a gold band. Past what the little
  case holds, books lie stacked on top. Like a certain blue police box it is
  bigger on the inside: the case stays small, and pressing **E** on it opens
  every book you have. (The demo shelf's five books are not drawn: you did
  not choose them.) Three badges mark the first bricks, once each and never
  again: **📥 A Book You Chose**, **✅ Read to the End**, and **🗄 A Shelf of
  Your Own** (three of your books on a shelf you named).

  **✨ Have the librarian sort these** does the rest, and it works the way a
  person actually sorts — **twenty books at a time, then it stops.** Press it
  again for the next twenty. Rules run first and file the obvious ones with no
  AI at all (a title with "Sutta" in it does not need a model's opinion); only
  the genuinely unclear ones are handed on.

  **It is allowed to say it does not know.** A book it cannot place honestly is
  marked **needs a look** rather than guessed at — a wrong shelf is worse than
  none, because it is a book you will never find again. Those stay in the pile
  for you, and **↺ Clear "needs a look" marks** lets it try them again later.

  **Then you review its work, grouped by where the books are going:**

  ```
  → Nature   4 books                    [✓ File these 4]  [✕ Not this shelf]
      the AI   Walden
      the AI   Our National Parks
      rule     Man And Nature
      the AI   Sailing Alone Around The World
  ```

  Read one at a time, a wrong suggestion looks like any other line. Read as a
  group, the book that does not belong is obvious. Beside each title it says
  whether a **rule** or **the AI** chose it, because those deserve different
  amounts of trust. File a whole shelf, reject a whole shelf, or drop a single
  book with the ✕ beside it.

  **Nothing moves until you press something.** Not even a rule's placement. A
  suggestion is not a decision.

  Renaming a shelf carries its books with it. Removing a shelf returns its books
  to Unfiled — **nothing is ever deleted by tidying**.

  **Who wrote it.** Adding a book by hand now has an **Author** field, filled in
  for you when the file says (most Project Gutenberg texts announce their title
  and author in the first few lines). It matters more than it looks: the author
  is what a resident searches when you ask *"do I have anything by Epictetus?"*

  Books added before this existed were shelved without theirs. **✎ Recover
  missing authors** reads it back out of each book's own stored text — no AI
  involved, and it only ever fills in a missing author. One you set yourself is
  never touched.

  **What kind of thing is it?** Beside each book is a small dropdown, and it
  changes what the rest of the Pavilion does with the entry:
    - **a book** — the ordinary case, nothing special.
    - **📄 a paper** — shows up under the Computer's `papers`, and **☀ Today**
      will notice if you brought one in and never pulled it apart.
    - **⚙ a datasheet** — you'll be asked for the part number once, and from
      then on `ds <part>` at the Computer opens it instantly. (A datasheet is
      never read start to finish; it's looked up. So it gets a lookup.)
    - **📕 owned on paper** — a real book on a real shelf across the room, one
      you can't scan and shouldn't. Add it with **just the title and author and
      no text at all** — that's expected. It stays findable and citable, it holds
      your page notes, and **the residents will know you own it**, so the answer
      to a hard question can be *"you have that one — chapter 4, go and look"*
      instead of a thinner explanation from memory. That last part is the whole
      reason to record one.

- **⚖ Which of these can I pass on?** Checks every book you've added, all at
  once, and sorts them into: carries an open licence · looks public domain ·
  looks to be in copyright · can't be established. It then offers to move the
  last two groups onto a shelf of their own, *"Personal — mine to read, not to
  pass on"*. **Nothing is ever deleted, hidden, or made unreadable** — a
  personal copy needs no licence and stays yours forever. The only thing this
  changes is which books are allowed to travel in a bequest or a packet. Each
  moved book remembers the shelf it came from, so you can undo any of it by
  hand if you disagree. It's a recommendation, not a legal opinion. None of this touches the
  certified shelves.

---

## 5. The Study — planning the day and the long paths

- **The Learning Desk** — beside the Writing Desk, and the difference between
  them is the whole point: *the writing table is for writing, the study table
  is for studying.* This is where a course's practice is actually **worked**.

  Open it (**🧠** in the pause menu's 🚪 All rooms, or walk up and press **E**) and it shows
  the module you are up to and what it asks of you — the **practice**, the
  **thing you make**, the **question to answer honestly** — read straight out
  of the module, so an author writes them once and nothing has to be kept in
  step.

    - **A module tells you its contract, in the order you meet it.** Read the
      book first, if it names one — with a press to open it. Then **the
      theory** (the few things to rebuild from scratch, not recall), **the
      homework**, **what you make**, and **by the end of this part, you should
      be able to…** — the level, stated before you start rather than discovered
      after. Where a practice repeats, it says so: *once a day for 20 days*,
      with a plain tally of how many **days** you have kept. Not a streak —
      nothing to break, and two attempts on one day are one day.
    - **A short checklist says what gets you to the next module** — and it
      fills itself in. Read the book · write notes as you read · do the
      homework and keep what you got to · keep it up for the days the course
      asks for. **There is nothing to tick.** A row goes green because you
      actually marked the book read, actually wrote a note on it, actually kept
      an attempt, actually sat on that many separate days. **A note the model
      wrote does not count as yours** — the row says so (*"none of yours yet —
      the model wrote 1, which is not counted"*) rather than ticking on a
      summary you did not write. Nothing about it is
      stored, so it cannot go stale and there is no second list to maintain.
      Then *✓ Mark this module done* means something when you press it.
    - **And it says what it cannot see.** Whether you can rebuild the theory
      from a blank page, whether you actually made the thing, whether you are
      at the level the module named — no program can check those, so they are
      listed under **"and these are yours to say, nobody can check them for
      you"**, with no tick of any kind. That is the honor system, in the place
      it applies. The "N of M" count never includes them: a score you cannot
      finish is a stick.
    - **📋 Take this into today** turns what is left of a module into today's
      tasks, each with a door to the room where it happens. It carries only the
      rows a program can check — the honest ones stay with the module, because
      *"tick when you can rebuild the theory"* turns a question you answer
      truthfully into a box you clear. If today already has tasks, it says so
      in a sentence rather than quietly doing nothing.
    - **The blank page comes first.** You write your attempt before anything
      else is offered. The three AI beats — *another problem like this*,
      *explain the theory*, *look at what I wrote* — are not greyed out before
      then; they are **not there**. They appear the moment there are words in
      the box, and they react to what you wrote rather than writing first.
      Anything a model says is stamped as the model's and is **never** put into
      your attempt.
    - **Before you start, three words, and they are optional:** *not yet* ·
      *with my notes* · *on my own*. It asks again once you have written. Both
      answers sit beside the attempt in words — there is no number, no score,
      nothing added up, and no streak. Skip it and the desk says plainly that
      there is nothing to compare, rather than inventing an answer.
    - **"not yet" is a door, not a shrug.** It offers the previous module, the
      book this module reads, and what the course expects you to have brought.
      It offers; it never moves you, and it never un-ticks a module you have
      marked done.
    - **Where you got stuck** — one optional line, and it is the one thing here
      written with somebody else in mind. It stays on this machine and goes
      nowhere; there is no way to publish it. It exists so that one day, if you
      choose, what cost you an afternoon can save the next person one.
    - **📥 Hand this in to be marked** *(needs an AI)* — once you have kept
      an attempt, a model reads it **against the bar the course's own author
      wrote** in *By the end*, and against nothing else. It answers in three
      words — *meets the bar* · *not yet* · *cannot tell from this* — never a
      score, because a score gets averaged and an average of your work is a
      stick. When it is short it says exactly what is missing and gives **one**
      concrete piece of extra work, with a press to have another go. **It
      changes nothing**: not your words, not your own answer about whether you
      could do it, not whether the module is done. Those stay yours.
    - **🖨 Print the practice** — the practice and the artifact on a plain page
      and nothing else, because the goal is doing it away from the screen.
    - **📓 Your work on this course** — everything you have written, across
      every module, with its dates. The same attempts also appear in the
      **Records Hall** beside the days you finished.
    - **✎ Ask for one more module** — for a course you are already walking. It
      is told which modules exist, **which of your own books touch the
      subject**, and anything you wrote about getting stuck. With a local AI it
      asks directly; without one it hands you the prompt for a chat window and
      takes the module back in a paste box. Either way it arrives as a draft
      and **nothing is added to your course until you press**.
    - **🗂 This course as files on your disk** *(desktop app)* — writes the
      whole course into a folder of its own: `README.txt`, `course.md`,
      `syllabus.md`, and a `work/` file per module holding what you wrote.
      Plain Markdown, readable by anything, yours with or without the Pavilion.
      **📂 Open the folder** opens it in Explorer. Hand someone `course.md` and
      they can walk the same course; `work/` is your own working and is not
      part of it. In a browser there is nowhere on your disk to put a folder,
      so it offers the course as a single file instead and says why.
    - **📚 A book** — the second tab, and it is the old Study Table: work
      through a book you are carrying, one unit at a time, with your notes
      growing beside it. It used to live inside the Writing Desk's toolbox and
      moved here. **The page reads exactly as it does in the Library** —
      the same parchment, the same size, one page at a time with Prev/Next, and
      your notes in a column beside it rather than below. A note you write
      keeps the page you were actually on.

- **The Writing Desk** — today's page, and the one room where the work you
  are actually doing is all on one surface. Write the day's intention, keep
  notes alongside, and open the toolbox for:
    - **📖 The book in front of you.** Pocket a book in the Reader (**↓**) and
      walk off with it; it lands here. The desk shows the chapter and page you
      are on, opens it again in one press, and lets you **write a note about it
      without leaving the desk** — that note keeps the same chapter and page a
      note taken in the Reader would.
    - **💬 Call someone over.** A picker of every resident — Sebastian, Quill,
      the Tutor, the Steward, the Investigator, the Mountain Monk, the
      Computer. **One at a time, on purpose:** the one you called over is
      working for you, and each keeps their own separate thread, so calling the
      Tutor over never hands her the librarian's conversation. Whoever is here
      is told what is on the desk — today's intention, what is due, your sparks,
      and the book you are holding. Sebastian is there when you open it, since
      the day is his job.
    - **🗂 Your notes** — what you wrote **lately**, and what is **worth
      another look** (written and not opened in over a fortnight; the same
      quiet rule ☀ Today uses). Every one of them opens; a book note opens the
      book at the page it was written on. Your filing cabinet of freeform named
      notes is still below it.
    - **🧘 Talk it over with the Monk** — on any note, in **🗒️ Your Notes**.
      Every other door turns a note into something else (a plan, a lesson, a
      dissection); this one just lets you sit with it. He is given your words
      as *yours* — your own thinking, not a passage to interpret — and will ask
      what is underneath it before he answers. Needs a local AI connected.
    - **✨ Draft a lesson from this (AI)**, on the book panel — your local AI
      turns the book, the page you are on, and your own notes on it into a
      lesson plan **written into a note first**. You read it, edit it, and only
      then press **🌳 Put it in the tree**. Nothing ever reaches the tree
      without that press.
    - **sparks** (notes brought over from books/research, each with a
      done-checkbox), **rhythm blocks**, and **past days**.
- **🌳 The Course Board** — the long paths. **It opens on a tree.** The
  trunk is what everybody needs (*Start here*, *Learning to learn*,
  *Standing on your own*), the branches are the fields you grow into —
  Science, Mathematics, Technology, Letters, the arts, the hand — and they
  fork further (Science → Physics → Electricity). The eight folds of the Path
  are its roots; each opens its own ladder. Three tabs:
    - **🌳 Your tree** — a real tree, painted in the Pavilion's own pixels,
      that **grows from what you actually do here**. A book you read, a note
      you write, a day's work finished and a module you try each grow a
      **leaf** — on that course's branch if it belongs to one, in the crown over
      the trunk if not. A course you are walking **blossoms**; one you walked
      all the way bears **fruit**; something you handed on to somebody else
      shows as **gold**. The branches you have not touched are bare twigs, so
      you can always see the shape of what is out there. It opens here once
      you have pinned anything.
        - **Hover a leaf** to see what it is and the day it grew; **press it**
          to open it.
        - **It follows the real seasons** — the same greens as the trees on the
          Grounds, autumn orange, snow in winter — and **the leaves never fall**.
          Time away takes nothing off it.
        - **There are no numbers on it**, no level and no score. It is a picture
          of what you made, and nobody else's is compared to it.
        - A note a model drafted grows nothing until it is yours.
    - **🌍 The commons** — every course that has reached you: the ones the
      Pavilion ships and any course someone handed you as a packet. A bare
      branch is drawn as a **bud** — *nothing written here yet*, not hidden and
      not earned. It opens here on a fresh start. People grow this tree
      together; your own grows only where you walk.
    - **☰ The list** — the traditional board: every course you have pinned,
      searchable, by category, with the archive.

  **🌱 The Greenhouse** (the Workshop's Unfinished Floor, or the pause menu's 🚪 All rooms)
  opens your tree too — its sapling in the world leafs out as you grow. When
  something has grown this week a small **🌱** sits on the bar at the top; press
  it to see your tree. Nothing pops up by itself. And if you have been away a
  few days, **☀ Today** opens with *"Welcome back. Your tree kept everything you
  grew."* — it never says how long you were gone. A book you are partway
  through shows there as **📖 continue from page N, where you left off**, and
  one press opens the text at that page; ☀ Today never calls a book you have
  begun "unopened".

  **📜 Your track record** (pause menu, under *Your day*) is the same growth
  in words, and it is **a mirror, not a judge**. At the top sits **your
  direction**: one sentence, in your own words, kept only when you press *Keep
  it* (and *change it* whenever you like). Under it, **the next thing on your
  way**, never a count of how far along you are. Then **this week**: the
  blocks you asked Sebastian to keep you on, grouped by your own answer (*kept
  it*, *partly*, *not today*, *no answer yet*, *still to come*), each a door to
  its day; what you tended and what you **rested, by choice**; the time on your
  calendar toward each subject, with the word in the block's title that tied it
  there (with no course of your own, it says it cannot tell); and a few plain
  observations, each with its reason (how much of today is timed, the longest
  free stretch left, today's task with no time set aside, starts after 23:00).
  Then, subject by subject:
  what you **made**; which books you **understood** (a note of your own
  written inside them, with the dates, so *"14 notes over three weeks"* can be
  seen) and which you have only **read**; the modules you **finished by their
  evidence** (a tick alone does not count); **the next honest step** (a 201 is
  suggested only once a 101 is walked with its evidence), which, while a course
  is still being walked, carries **📋 Take it into today**: one press makes
  today's task from the first module its evidence does not meet yet, the same
  as the Course Board's button (one task a day; a second press says it is
  already today's work), and the answer appears under the button you pressed;
  and **what to read next**. Below that: **where you were wrong and wrote it down** (a guess you
  logged at the Bench before you measured, and what really happened, which is
  the highest line in the record), **the model's work** (shown, never counted
  as yours), and **what the record cannot see**, said plainly. There is no
  score anywhere, nothing is stored, and every line opens the thing that
  earned it. Two subjects never merge: electronics and Pali stand apart.

  Press any branch to see what hangs on it. A course from the commons opens
  as a **preview** — nothing is pinned until you press *Pin it to the board*.
  **Nothing on the tree is locked, and nothing is counted**: ○ could walk,
  ◐ walking, ● walked, and that is all it says. A course that names no branch
  — a checklist you pinned, say — hangs on **🌱 Your own**, never nowhere.
  *(For authors: a course names its place with one line in its file,
  `branch: science.physics.electricity`. The branches are listed in
  `src/game/data/course-tree.js`.)*

  You can still categorize (Practice / Study / Skill / Work / Health /
  Personal), search, and archive when finished, on the list. Quill and the
  Computer can draft a course from a conversation; you always review before
  pinning.
    - **A module opens as a room, not a wall of text.** Whatever its author
      labelled — *what this module is for*, the teaching itself, *go through
      this first*, the practice, the reflection, what you end up holding — each
      gets its own heading, in the order they wrote it. A short checklist course
      is untouched: it stays a plain list.
    - **A strip of numbered pips** above the modules shows the whole path, where
      you are on it, and what you have finished. Every one of them is pressable,
      including ones far ahead — **nothing on a course is ever locked**, and
      reading ahead is not the same as finishing. **→ Next room** moves you
      without ticking anything.
    - **An artifact slot.** If a module asks you to *make* something, there is
      finally somewhere to say what you made and where you put it — a link, a
      file path, or one line. It is kept on this machine, it never travels
      inside a course you hand on, and **it ticks nothing**: a link is not a
      motor, and nobody can check that for you.
    - **🤵 Ask Sebastian about this course.** He can see which course you are
      on, which module, and what is left — so "where am I?" has an answer. In
      his own conversation there is a **📋 Where am I on the board?** button.
    - **Ready for others.** On a full course *you* wrote, the list of what the
      standard still asks for sits open, because making it walkable by somebody
      who never met you is the point. On somebody else's course, and on your own
      personal checklists, it stays folded away — a list of three things about
      tidying the shed is not a failed course.
    - **It opens as three choices**, so there is nothing to work out:
      **📥 Bring a course in · ✍ Draft a high-standard one · 📐 What
      "high-standard" means.**
    - **Under them, real courses to read before you write one.** Junior
      Electrical Engineer, the Theoretical Minimum, and Right Livelihood — all
      of them meet the standard, and opening one teaches more than any
      checklist can. Nothing is pinned until you press.
    - **And the whole arc, in seven steps.** The same authoring protocol the
      drafting prompt hands a model, shown to you as well: each step says which
      tool in the Pavilion does it, whether the Pavilion can carry that step or
      it is yours alone, and has a door straight to it. Four of the seven are
      marked **yours** — the goal, the practice, the polishing and the handing
      on. Nothing here can do those for you, and a course where a machine did
      them is a course nobody chose.
    - **📥 Bring a course in.** A real course — modules with actual
      explanatory text, practice, reflection and an artifact — arrives as a
      Markdown file. **Paste it, or drop a `.course.md` anywhere on the
      window, or at the book table** where you add books; all three go the
      same way. You see the title, how many modules, and whether it reads as a
      **📘 full course** or **personal tracking** *before* anything is saved.
      Two real courses are listed there to start from, and nothing is pinned
      until you press.
    - **✍ Draft a high-standard one.** Four short questions about **where you
      are starting from** — what you have already done, what you can do
      without looking it up, where you last got stuck, what you have to hand —
      then **📋 Copy the prompt** and paste it into ChatGPT, Claude, Grok or a
      local model. It carries the method, the format and your answers, so what
      comes back is built for you rather than for a stranger. **No connection
      and no API key are needed** — it is text on a clipboard. Bring the reply
      back through *Bring a course in*. Written out in full as **Protocol 4**
      in `PROTOCOLS.md`.
    - **Walking one.** Only the module you are on is open; the rest are a line
      each until you click them. Progress reads *3 of 9 modules*. **🔊 Read it
      to me** speaks a module aloud and rolls into the next one, the same as
      reading a book aloud — one click stops it. The course's own *About this
      course* opens the first time you meet it and folds after that, and it
      never goes away.
    - Your **simple checklists are untouched** and clearly labelled *personal
      tracking* — a list you keep for yourself is a fine thing to keep, and it
      is not being compared to anything.
- **🛠 The Learning Tree** — the Pavilion's own guided lessons: setting up
  (Getting Started), then Coding, Electronics and Security, each lesson
  marked with what it *comes after*. Every lesson opens; only the tick waits
  for the one before it. Open it from the **pause menu** (🚪 All rooms → The Study → 🛠 The
  Learning Tree), or from the Course Board's trunk (*Start here → Setting
  up*). Moving these lessons onto the Course Board's tree is the next step;
  for now they live only in this room. To add your own
  path alongside it, have **Sebastian, Quill, or the Computer draft a course**
  from a conversation and pin it to the Course Board — you review it first.
    - **Take a lesson with you.** Open any lesson and use **📓 Save to my Notes**
      to pull its whole outline into your Notes (no AI — always works), or
      **✨ Draft a lesson plan (AI)** to have your local AI turn it into a
      personal, scheduled study plan (goal → timed sessions → a hands-on task
      each → a self-check). Both land in **🗒️ Your Notes**, editable and
      book-linkable.
    - **Turn any note into a plan.** In a note's editor, **✨ Make a lesson plan
      from this note (AI)** shapes whatever you've written into the same kind of
      plan. So the flow is: lesson → Notes → a plan you can actually follow.
    - **🌳 Put this in the tree — and this is the one that closes the loop.** A
      plan used to end its life as text in a note. Now any note in **🗒️ Your
      Notes** has **🌳 Put this in the tree**: its sessions become real steps you
      tick off, standing in the tree beside the built-in lessons, with real
      prerequisites available to it. **It needs no AI** — a note you typed
      yourself converts exactly the same way. The note and the lesson stay
      linked, so you can get back to either from the other.
    - **🧭 Pick this up — the path you're actually on.** Open any lesson and
      press **🧭 Pick this up**. One at a time, deliberately: you walk one path
      or you walk none. What it buys you is that the tree opens on *where you
      are* rather than on a catalogue, the pause menu says its name, and **☀
      Today offers its next step** — from the very first evening, before you've
      ticked anything. **Put it down** whenever you like; a path put down is
      waiting, not failed. Nothing is locked, nothing is scheduled, nothing nags.
    - If the AI can't manage it (no model connected, an empty reply, a dropped
      connection), it says so plainly — and 📓 Save to my Notes never needs one.
- **🖥 The Computer** — a real terminal index over everything on this machine,
  and **it needs no AI at all**. Type `help` to see the lot. The ones worth
  knowing:
    - `ls` everything on your own shelves · `find <word>` search them
    - `papers` just the papers · `analyses` the dissections you've kept
    - **`ref <term>`** — the **Reference Desk**: constants, units, formulas and
      component values, **exact and offline, with no AI at all**. `ref ohms law`,
      `ref 4k7`, `ref c`, `ref colour code`, `ref db`. It holds only things with
      one right answer — a local model has no database and cannot tell what it
      half-remembers from what it is inventing, so these are the values it is
      least reliable about. The work residents are handed the matching entries
      automatically when you use one of these terms, with instructions to use
      them rather than their own recollection.
    - `ds` your **datasheets**, listed by part number — and **`ds <part>`
      opens one straight away**, which is the only thing anyone ever wants
      from a datasheet
    - `owned` the books you own **on paper**, which have no text here and
      aren't supposed to
    - `unread` what you brought in and never opened · `shelf` · `stats`
    - `open <number>` after any listing, to read one
    - `ask <question>` is the only command that needs a connection — it hands
      you to the resident for the things code can't answer.
- **The Request Board** — where a book you *want* but can't fetch in-game
  is tracked until it's brought in by hand (a real browser limit, kept
  honest — see the Caravan, §6).

The HUD's due-badge and the **Upcoming** view read one spine: planner
due-dates, course steps, and calendar events together — one honest picture
of the day, not three.

---

## 6. The Workshop — Sebastian, the calendar, and the working desks

- **Sebastian's Calendar** (the red-banded desk pad by his desk, or **📅
  Sebastian's Calendar** in the menu's *Your day*) — opens on today; the month grid is
  one press back. At its top sits **one plain fact** about today, computed
  the moment you open it, never on a timer: a 🎯 block that ended with no
  answer yet (with an **Answer it** press that brings Kept it / Partly / Not
  today on screen), today's task with no time set, or how much of the day is
  timed and the longest free stretch. It never grades the day: no "well
  done", no "something may have to give". Passed dates and unplanted sparks
  have their own places, Upcoming and Still Open. Add events with times; they fold
  into the same Upcoming spine as everything else (**＋ Add**, beside the
  day's name, takes you straight to the form). **✎ Edit** turns an entry into
  a small form in place: its name, day, start, end and note. **Remove** takes
  one off the day. Either way an **↶ Undo** waits at the top of that day
  (until you change another, or close the calendar) to put it back exactly
  as it was. If an edit had to take something off, it says so there:
  clearing the time turns the 🔔 off (a bell needs a start time), and a
  🎯 block needs a start and an end.
- **Reminders — the butler taps your shoulder.** Tick 🔔 on any timed
  event (schedules Sebastian drafts for you come with the bell already on)
  and, at that hour, a small card appears by the pocket phone — a two-note
  chime, his own words, a ✕ to thank him. Never a popup, never blocks
  anything, fires only for bells *you* set, and only while the Pavilion is
  open, unless you let them reach you outside it (desktop app: *What
  Sebastian has done* → *How he reaches you*, see above). Any bell turns off
  in the day view (🔕).
- **Talking to Sebastian** is the faster way to plan: describe the day,
  and his drafted schedule gets a **send this plan to today** button —
  timed lines become calendar events, the rest land as to-dos. The page is a
  **bullet journal**: jot a **•** task, an **○** event, or a **—** note in the
  day's log (tasks tick off when done), with the freeform paper below for longer
  writing.
- **Migration — nothing falls through the cracks.** Open the Writing Desk on a
  new day and any **unfinished tasks from earlier** appear at the top of the log:
  **→ today** pulls one forward, **✕** lets it go, or **→ Carry all to today**
  moves them in one tap. This is the Bullet Journal method's core ritual — you
  decide each day what still matters, so a task is never quietly lost to a past
  page. (Events and notes stay on their own day; only tasks migrate.)
- **The Archive Desk** — your own writing: documents you keep, personal by
  default, submittable to review if you ever mean to shelve one.
- **The Research Desk** — freeform projects: notes, an AI assistant that
  helps turn an idea into concrete next steps, and chapter/paper
  summarizing for text you paste in (kept private, always).
- **The Science & Research Hall** (a button on the Research Desk) — a place
  that *tests* things rather than researches them. Bring a claim — an
  everyday science headline, or, if you like, something meditation or the
  scriptures put forward — and the **Investigator** (the café Steward wearing
  a scientist's hat) weighs it against the actual evidence and reaches one of
  four honest verdicts, including the honest *"beyond what science can
  currently say."* It tests things; it never sets out to prove them. Questions
  of *meaning* it sends up to the Mountain Monk. A few worked examples are
  already on the shelf to show the tone — and you can **open your own
  investigation** too. The method is written on the wall: no one here is the
  gatekeeper of truth, so every claim is open to challenge — but the price of a
  seat at the table is *evidence*, not volume. The form makes that real: to
  file a finding you must state your sources and *what would change your mind.*
  There's also a **Dissect a paper** box: paste a paper you disagree with and
  the Investigator gives it a real critical appraisal — steelmanning it first,
  then probing the method and the leaps — which you can turn into a kept
  investigation of your own. And **self-experiments**: pick a practice and one
  honest thing to measure (1–5), log it day by day, then have the Investigator
  read your own data back to you — including all the ways a study of one can
  fool you. Nothing runs when you're not there; a day only counts when you log
  it.
  And **🔧 the Bench**, for things you are *making* rather than claims you are
  weighing — a circuit, a print, a repair. Every step goes down in two halves:
  **what you expect, saved before you try it**, and what actually happened,
  after. You can't go back and improve the guess; that's the point of the room.
  When a few steps have piled up, the Investigator will read the log with you —
  he's looking for the pattern across steps you're too close to see, like the
  same wrong assumption showing up three times.
- **🔬 The Lab** (the Workshop, up the narrow staircase twice — it used to be
  the Maker's Bench) — the one place your research material is gathered instead
  of scattered: your builds, your datasheets, the books you own on paper, your
  investigations and experiments. It holds nothing itself; every number is read
  live from wherever the thing actually lives, and every button walks you there.
  If you have a prediction still waiting on a result, this is where it nags you
  — the only thing this room ever nags about, because it's the only half that
  goes stale.
- **The Caravan Desk** — where texts from outside enter (Protocol 1 lives
  here): drag-and-drop intake for **`.epub` and `.txt`** files (an EPUB —
  the format most free-book sites give you — is unpacked right in the game,
  no conversion), paste-in of Caravan tool output, a live SuttaCentral
  search, and the review queue where *you* stand behind what you shelve.
- **The Records Hall** (one floor up) — your own history, newest first:
  books you finished, things you built at the Bench, claims you
  investigated, experiments you ran, work you published, **and every day
  you finished on the Today's Tasks board** — beside the Pavilion's own
  milestones. **Every line is a door**; clicking one takes you to where the
  real thing lives. It keeps no copies of anything, and if it cannot tell
  *when* something happened it leaves it out rather than guessing a date.

  A finished day shows the day you *took* it, not the day it was closed
  out, and says what it was a slice of — *"part of Learning electronics"*.
  **A day you took and did not finish is not listed here**, and that is
  deliberate: the board shows you both halves because you need to see both,
  but a history of your own work that fills up with the days you fell short
  is a guilt inventory, not a record. Two steps out of four is a real day on
  the board and no line in this room.
- **🗒️ Your Notes** (pause menu) — the one home for notes. Every note you've
  taken *anywhere* (book notes, chat notes, desk notes, research, grant
  documents) is gathered here, with folders and tags and a scoped "have
  Sebastian look over this folder" review. It's also a real **workspace**, not
  just a viewer:
    - **Search across all of them at once** — the search box matches the words
      you typed, and in the desktop app it also matches by *meaning*: searching
      `walking` finds a note that says `walked`. When it adds notes that way it
      says so — *"+2 found by meaning as well as spelling"* — so you are never
      wondering why something appeared. In a browser tab you get the plain
      word match, which is the same search minus that extra help.
    - **＋ New note** starts a fresh note right here (the same note also appears
      in the Writing Desk's My Notes drawer — one store, two doors).
    - **🔒 Seal a note.** Open any note and look under **Residents**. Every note
      starts **🔎 Askable**, which means exactly two things: a resident *can*
      read it when you press the 🔎 button in a conversation, and it is *never*
      read otherwise — not as background, not to seem clever. Press **🔒 Seal
      this note** and it becomes unreadable full stop: not by searching, not
      when you ask, and not even if you put it in your backpack. Sealed notes
      wear a 🔒 badge wherever they appear, so you can always tell at a glance.
      Sealing has nothing to do with publishing — a sealed note is still yours,
      still in the same place, and still goes nowhere off this machine.
    - Open one of your own notes and **✏ Open to edit / link a book** to edit its
      title and body inline.
    - **🔗 Link a book you're carrying** to a note, down to a **page** or a
      **chapter** — then **▸ Open the book** jumps straight there. (Carry a book
      first with 🎒 Take with you in the Reader.) Reading and note-taking stop
      being separate rooms.
    - Each note can also keep its own **bullet-journal log** (a **•** task,
      **○** event, **—** note), turning it into a living *collection* for a
      topic, not just text.
- **📓 The Log** (pause menu, or the 💡 button while walking) — a bullet-journal
  quick-capture for *anything* on your mind, tagged by kind (💡 idea · • to-do ·
  — note · ✦ to learn/try). The one place everything lands first: get it out
  fast, digest it later. The foundation of the self-learning journal system
  (`plans/SELF-LEARNING-JOURNAL-PLAN.md`).
- **🧭 Paths** (pause menu) — for the things you mean to pursue but don't want on
  a calendar. A **path** is an idea or intention kept as a card you *pick up and
  continue* — no due date, no guilt. Each keeps a running log of the steps you've
  taken, so returning to it shows exactly where you left off; a path left resting
  is *waiting*, not failing. Start one directly, or in **The Log** press
  **🧭 Walk this** to turn a captured idea into a path. Mark it **walked** when
  you've gone as far as you meant to.
- **🎓 The Academy** (pause menu) — a patient AI **Tutor** who will teach you a
  subject, quiz you, review your work, or help a teacher plan a lesson. Tell it
  the topic and your level and it begins; on a Learning Tree lesson, **🎓 Study
  with the Tutor** grounds it in that lesson. Runs on your own local model.

---

## 7. Making the residents talk — the one real setup step

Everything above works with zero setup. The residents' actual
conversations run on an AI that lives **on your computer** — free, private,
and yours; that's the point, and it's the one piece with real steps:

1. Install [Ollama](https://ollama.com) and pull a model that fits your
   machine — the tiered picking guide is in [`PROTOCOLS.md`](PROTOCOLS.md)
   Protocol 2 (and inside the game: ⚙ Manage AI connections → 📏 *Which
   model fits my machine?*). When in doubt: `ollama pull llama3.2`.
2. **In the desktop app, that's it.** (A browser needs one extra
   `OLLAMA_ORIGINS` step — Protocol 2 has it.)
3. The title screen reports what it found; **⚙ Manage AI connections**
   manages everything.

**In the panel, press “Check for Ollama” first.** It looks on your own machine
and tells you plainly what it found — whether Ollama is running and which
models you have. If something is missing it gives you the line to copy. And
press **Check this computer** beside it: it reads the machine you are actually
on and names the model that fits, rather than asking you to know your own RAM.

*(This paragraph used to add "and which one the Mountain Monk will claim — he
always takes the largest". He stopped doing that on 2026-08-07: every resident
runs on the one model you pick, so you no longer need a big one on his
account.)*

### If your computer can't run a model itself

Most laptops can't, and that's the ordinary case — not a failure. Ollama also
offers **hosted** models, and they reach the Pavilion through the *same* local
Ollama, so **you never paste an API key into this app**:

```
ollama signin                      # a free account at ollama.com
ollama pull gpt-oss:20b-cloud      # instant — there are no weights to download
```

Then in **⚙ Manage AI connections**, open the connection's **Model** list and
pick it from the **☁ run on Ollama's servers** group. It's fast — noticeably
faster than a local model on a strong machine.

**What changes when you do, said plainly.** What you say to a resident leaves
your computer and is answered on Ollama's servers. Your library, your notes,
your day and your whole save never do. So a hosted model is **offered but never
chosen for you**: the Pavilion only ever auto-picks a 🏠 local one, and the
title screen and every chat header stop saying "local" the moment you pick a
hosted one. Swap back to 🏠 at any time.

**Including the Mountain Monk, and that is deliberate.** This paragraph used to
promise he would *only* ever use a local model. That was written as a guard and
never existed as one — there is no per-resident routing anywhere in the app.
Rather than build it, the steward decided the other way on 2026-08-10: *"the
monk can be cloud if there computer cant run local ai, alot of people have
laptops — just let the user know."* **Guidance you can reach beats a principle
that locks you out of the room.** What carries it instead is labelling, on
every conversation rather than buried in a settings page. If you would rather
his conversations never left this computer, keep a 🏠 local model selected —
that is your call to make, not ours.

**One thing worth knowing before you go looking for a cloud key: a
subscription is not an API key.** Paying for Claude or ChatGPT in their own
apps does not give you one — an API key is a separate, pay-per-use developer
credential. If you do have one, the ☁ presets are there under *"I already have
an API key"*; if you do not, Ollama above is the free way in, and it is the way
this Pavilion is meant to be used. A ☁ connection sends your conversation to
that company's servers, the same as using their app would.

Ollama also lists some **hosted** models tagged `:cloud`. The panel separates
those from your local ones and says so, because "nothing leaves this machine"
is only true of the local ones.

The **🧠 Local AI** panel (pause menu) shows what's actually loaded, its
memory footprint, and a "today's session" count of asks and timings.

---

## 8. Your data — where everything lives

- **📊 Your Data** (pause menu) — what's actually in your save: real size,
  counts, and pruning for old planner days.
- **⬇ Export save / ⬆ Import save** — your whole Pavilion as one `.json`
  file: carry it between machines, back it up, own it. In the desktop app,
  export opens a real save-location dialog.
- **Desktop-shelved personal books** store their full text as plain files
  in the app's own data folder — and the save export carries them:
  exporting inlines each book's text into the save file, and importing on
  a desktop writes them back out as files. One `.json` really is your
  whole Pavilion, Your Shelf included.
- **⚠ Reset all progress** does exactly what it says, confirms first, and
  cannot be undone.
- The Café's shared boards need a hosted Commons connection and say so
  politely when there isn't one — the beta build is deliberately
  local-only.

**The desktop app carries its own database. You install nothing.** This
changed on 2026-08-04; if you read an older version of this page saying a
database was an optional Docker upgrade, that is no longer true.

The title screen tells you which one you are on, and there are **four**
things it can say:

> ● **Built-in database** — your shelves, chapters and notes are indexed.
> Nothing to install; Docker is only needed to keep the book text outside the app.

> ● **Postgres in Docker** — your shelves, chapters and notes are indexed,
> and the container holds the book text beside it.

> ○ **Running in a browser tab** — this is a SEPARATE Pavilion. Your books, notes and days
> here are its own: a tab cannot reach the desktop app's database, its book files, or
> Docker, and each address (localhost:5173, :4173, the app) keeps its own save.
> If your library looks empty here, it is not lost — open the desktop app.

> ○ **The database did not open.** Everything still works and nothing is lost;
> search and sorting are the parts that need it.

The first is what almost everyone gets. The second is for someone who already
runs Docker and wants the book text kept outside the app. The fourth is rare —
a disk with no room, or a data folder that will not load — and the Pavilion
keeps working without it.

**The third is the one worth understanding, and this page got it wrong until
2026-08-10.** It used to be quoted here as *"everything works, but nothing is
indexed"* — which named a *search* limitation for what is actually an
**absence**. A browser tab is not a smaller Pavilion; it is a **different one**.
It has no bridge to the desktop app, so no database, no book files and no
Docker — a library of hundreds of books shows as an empty shelf. And browser
storage is **per address**, so `localhost:5173`, `localhost:4173` and the app
are three separate saves that cannot see each other.

*"I can't find my books"* is almost always this, and nothing is lost. Open the
desktop app.

**What the database is for.** It holds what the Pavilion knows *about* your
books — their cards, their shelves, their chapters — and your notes. That
buys four things a plain save file cannot do:

- search **every note you have ever written**, at once, and by *meaning* as
  well as spelling: searching `walking` finds a note that says `walked`;
- see everything you wrote about one book, grouped by its real chapters;
- sort a big shelf twenty at a time and pick up where you left off;
- chapter marks you correct by hand, that stay corrected.

Residents can also *look things up* rather than being handed a list — so
"no, that is not on these shelves" becomes something Quill can check instead
of guess.

**Your save is still the thing that matters.** The database is an index over
your work, not a second copy of it that you have to keep safe. Everything
still lives in your save, exporting still carries all of it, and if the
database ever fails to open the Pavilion says so plainly and keeps working
without it. Nothing you have moves anywhere without you.

---

## 9. When something's off — the short list

**New here?** The title screen's **🧭 New here? Start here** has a **Walk me
through it** button — five short stages, and the first ends with a book you
chose, a note you wrote, and it in your bag. It is re-openable from the pause
menu (**🧭 A walk through the Pavilion**), nothing is locked behind it, and a
stage you have already done shows as finished with the evidence rather than
asking you to do it again. A room you open from one of its buttons brings you
back: close it (✕ or Esc) and you are on the walk again, at the stage you
left, with *↩ Back on the walk, where you left it*. ✕ on the walk itself is
the open world, as always.

**Before this table: open ⚙ Manage AI connections and read the top card.** It
says which of these you are actually in, in a sentence, rather than making you
guess. That is the whole reason it is there — see below.

| Symptom | Almost always |
| --- | --- |
| **"Nothing is switched on to try"** | You have connections listed but none **enabled**. Press **Enable** on one. Nothing was contacted at all, so nothing anywhere logged a failure — this one is invisible from the outside, which is why the panel now says it out loud |
| **"Nothing answered at …"** | Ollama isn't running — check the system tray / `ollama serve` — or it is on a different port than the one shown. In a *browser*, also the `OLLAMA_ORIGINS` step (the desktop app doesn't need it) |
| **"answered, but reports no models"** | Either no model is installed (`ollama pull llama3.2`) **or** Ollama's model folder is pointing somewhere wrong. From inside the Pavilion those look identical, so check both — the second one is easy to do by accident and leaves your models on disk but invisible |
| **"only hosted models installed"** | The models you have all run on someone else's servers. None is ever picked for you, because that would send your conversation off this device without you choosing it. Pick one deliberately in the model list, or `ollama pull llama3.2` for a local one |
| A reply takes minutes or comes back blank | A "thinking" model — watch it stream, or pull a plain one (`llama3.2`) for everyday residents |
| A resident answers slowly in general | Model too big for the machine — drop one tier (Protocol 2's table) |
| "Read the full text" says it can't load | A personal book shelved in the desktop app is being opened somewhere its file isn't — read it in the desktop app |
| Windows warns about an unknown publisher | Expected — the installer is unsigned on purpose (a paid certificate, not a safety problem) |
| A panel seems stuck | Esc. Worst case, ← Return to title screen and walk back in — the save is already written |

---

## 10. The Inheritance Hall — planting something for whoever comes next

Down a lane at the southwest corner of **the Works** there's a walled court with
no roof and no door — bare sand, a stone wall, and an open sky. Walk in and it
is **empty**. That isn't a room waiting to be finished; it's the point.
Everything that will ever stand in that court was put there by you, or handed
to you by another person.

**The Record Stone** at the top has the Diamond Sutra's closing verse cut into
it — the one that lists a star among the things that don't last. It's also
where you see everything in the ground, the seeds in your pouch, and the
**gifts left at the gate**.

**Gifts left at the gate.** Three come bundled with the Pavilion, and none of
them are planted for you — they're *offered*, so your first act here can be
receiving something instead of staring at sand. **The First Turning** (five
Buddhist texts off the shelves, starting with the first discourse he ever
gave), **The Four Truths and the Eight Folds** (a seed holding his first
teaching, quoted verbatim from the CC0 translation shelved in the Library),
and **something buried**, which will not come up until you've read that
first discourse.

**To plant something:** face any bare patch of sand and press **E**. Three
things can go in the ground:

- **📖 A book on a stone** — a collection you curated off your own shelves,
  with a word about why *these* ones.
- **🌱 A seed** — your own notes, put in the ground. It grows on **real
  calendar days**: a seed, then a sprout, then a bud, and on the third day it
  blooms and opens. Nothing can hurry it. Once bloomed it carries **seeds of
  its own** — gather them, and each one can be planted again, anywhere,
  carrying the same gift onward.
- **⚔ A sword in a stone** — a course, set behind a **trial**: a question you
  write, and the answer that draws it. Whoever can answer it gets the course
  on their Course Board. Leave the trial blank and it stands loose for anyone.

**Burying something.** Any planting can be put under the sand with a
**requirement** on it: until it's met, it shows only as a marker with a corner
breaking the surface, and its contents can't be read. The conditions are all
things a person actually *does* — read a particular book, wait a number of
real days, plant something of their own first, bring their own books into the
Library. A buried thing always says plainly what it's waiting for; it's a
condition, not a riddle, and nothing is ever unlocked by paying or scoring.

**If you have a local AI running**, the plant form has **✨ Have your local AI
draft this**. It reads your own shelves and notes and suggests a title, a
message, which books belong together, or a course with a trial. It never
plants anything — the draft lands in the form for you to change. Everything
here works without it.

**Giving it to an actual person.** Any planting can be written out as a
**bequest file** — one `.json` you hand over however you like. There's no
server and no account in this; a bequest travels the way a book does, because
someone carried it. On the other end they press "plant a bequest someone gave
you," and it comes up in their own garden, attributed to you, with your
message still on it.

**What travels and what doesn't.** Press **👁 What would leave?** before you
write the file and it tells you exactly, line by line. Your notes are yours
and always travel. A book only travels *as a book* if its license permits it
— public domain, Creative Commons, the Pavilion's own Commons. Anything else
goes as a **card**: title, author, license, and where to get it. That isn't
timidity; it's the same test every book passes at the Library door, applied
to giving instead of shelving.

**The Alexandria Stone.** A broken column stands in the sand at the west of the
court. It tells what actually happened to the library at Alexandria — which is
not the story most people know. There was no single night and no single fire:
there was damage, then a century of withdrawn funding, then scholars leaving,
then nobody copying the scrolls forward, because copying is slow and there was
always next year. It was *let go*. What killed it was simply that there was only
ever one of it.

That's the argument this whole court is built on, and the stone counts your own
Pavilion back to you: how many texts you hold, and how many exist anywhere other
than this machine. It doesn't promise permanence — this can still be forgotten,
and sand is the honest name for that. What it says is that no single fire can
end it again, because there is no single building to burn: only copies, in
hands, given away faster than they can be lost.

**Nothing here is scored.** There are no points for planting and no penalty
for an empty garden. The reward is the thing itself — a real collection, real
notes, a real course — and the fact that someone else can hold it.

- **Can this book be shared, or is it yours alone?** In the add-a-text form
  there's **⚖ Can this be shared, or is it personal?**. It reads the text itself
  and tells you what it found — a Project Gutenberg notice, a Creative Commons
  line, an "All rights reserved" page, a publication date — and recommends
  either "may be shared" or "keep it personal," showing every reason.
  **It is not a legal opinion**, and it says so: copyright differs by country
  and only you can decide. It defaults to *keep it personal* whenever the
  evidence isn't clear, which costs you nothing, because a personal copy never
  needs a licence at all. If you have a local AI it also reads the opening for
  a publication year, an author, and any licence line — it gathers evidence,
  it never gives the verdict.

- **Fixing the library itself — the Steward's Index.** At the Caravan Desk,
  **🗂 The Steward's Index** lists every book in the building, yours and the
  shipped ones. Open any one to correct its title, author, licence, source or
  summary, move it to a different shelf, or pull it off the shelves entirely.
  Only the *card* changes — the book's text is never touched. Books that shipped
  with the Pavilion live inside the app, so your corrections are kept as a layer
  over them: they take effect at once, they're yours, and **↺ Back to what
  shipped** undoes any of them. **⤓ Export my corrections** writes them out as a
  file.

**Write your own lessons.** The Learning Tree (🛠, in The Study) ships with a
few, and **✎ Write a lesson** adds yours beside them — a title, what it's for,
the steps one per line, and, if you like, **prerequisites**: tick a lesson that
comes first and yours shows *comes after* it. Nothing is ever withheld — anyone
can open and read it — but its tick waits until the one before is done. That's a real
progression — a 101 that leads to a 201 — which is the thing you need if you're
teaching someone else and not just yourself. The Tutor studies your lessons
exactly as it studies the built-in ones.

**There's always a book to build on.** The Pavilion ships with a shelf, so the
set-text list is never empty on a fresh install — and it's split honestly:
**📖 full text** (steps can link into a chapter or page) and **📄 summary only**
(the lesson can still be *about* the book, but a step won't link). Pick a
summary-only one and it says so on the lesson rather than leaving you with a
button that does nothing. Drop in your own `.txt` or `.epub` and it joins the
first group.

**Name a set text, and the steps become doors.** Pick a book in the authoring
form and any step that mentions a chapter or a page opens it — and you write
that **however you normally would**: *"Read chapters 3–4 and annotate"*,
*"Discuss pp. 12-18 in pairs"*. There's no syntax to learn; it's read, not
parsed. A step that names nothing gets no door, deliberately: a lesson that
cites the wrong pages is a class that goes wrong on Monday, so where it isn't
sure it says nothing at all. And if you cite a chapter the book doesn't
have — chapter 40 of a book with 26 — it tells you, on the lesson, while
there's still time to fix it.

**And the AI reads the book before it helps.** With a set text chosen,
**✨ Draft it** works *from that book* — it's given the real chapter list and
told plainly that those are the only chapters that exist, so the readings it
writes into the steps are real ones and become working doors. Picking a book is
enough on its own; you don't have to describe it as well. None of this is
required — you can write every word by hand, and the whole Learning Tree works
with no AI connected at all.

**Take the lesson out of the Pavilion.** On any lesson: **⤓ Save as Markdown**
for something to paste anywhere, or **⤓ Save as a web page** for one
self-contained `.html` file — styles inside it, nothing fetched, prints
properly, and you can drop it straight onto any host. It's a handout you own.
Nothing is uploaded, and there is no account: the website, if you make one, is
entirely yours.

**Hand one to a colleague.** **🤝 Publish it** makes a packet file. When
someone opens that in their own Pavilion it lands in **their Learning Tree as
a real lesson** — steps intact, ready to walk or rewrite — not as a wall of
text they have to retype. Prerequisites travel by name and are matched to
whatever lessons they already have; anything they don't have is simply
dropped, so nothing arrives locked.

---

## 11. What's yours, what's shared — and where sharing happens

Three words, used the same way on every screen in the Pavilion:

- **👤 Yours** — private to this machine, in your save. Nothing sends it
  anywhere, ever, unless you personally do.
- **🤝 Shared by you** — you wrote it out as a packet and gave it away. Your
  original stays yours.
- **🏛 Commons** — written by someone else, or shipped with the Pavilion. It
  carries an author and a license, the same way every text on a Library shelf
  does.

**The rule underneath all three: nothing moves by itself.** There is no sync, no
upload, no background anything — and no server for there to be one to. Something
becomes shared because you deliberately wrote a file and handed it to a person.

**Where to look for each.** Every panel that holds content now says which it is,
right in its heading — Your Notes, the Course Board, the Archive and Research
Desks, the Science & Research Hall, Paths, the Inheritance Hall. The ones most
worth sharing (notes, lesson plans, papers) also carry a **🤝 share one** button
that takes you straight to the table.

**The Commons Table (the Café)** is the shared side, in four tabs:

- **🏛 The commons** — papers, lesson plans and courses people wrote and handed
  on. Three come with the Pavilion. Taking one drops a copy where that kind of
  thing already lives for you: a paper into the Science Hall, a lesson into Your
  Notes, a course onto the Course Board. Your copy is yours — editing it never
  touches the original, and the original stays on the table for the next person.
- **🤝 Shared by you** — what you've published, and where you write out the file
  to hand over.
- **📤 Publish something** — your own papers, courses and notes. Publishing
  copies the work into a packet with your name on it. **Your original never
  leaves your private store.**
    - **It asks you why, once.** Before anything is published you get one small
      screen: *why is this worth passing on?* One line is plenty, it travels
      with the packet, and it is **the first thing the next person reads** —
      including if they take a copy, where it lands in the note itself. A packet
      with a reason on it is worth more than a file.
    - **The box is optional and the step is not.** Publish with it empty and
      nothing is lost. You are asked because handing something to another person
      is worth a second of thought, not because we want the text.
    - **If a model drafted it, the packet says so**, and keeps saying so after
      it reaches someone else. Once a packet is a file, nothing else records it.
- **👤 What stays private** — the plain list.

**The full accounting** — every store in your save, and one honest sentence on
whether it can ever leave this machine — is in **Your Data** in the pause menu.
It's generated from a real table, and the test suite fails the build if a new
kind of data is ever added without a line explaining itself.

**The Commons Table and the Inheritance Hall are different on purpose.** A
**bequest** (the Hall) is a gift left for a person to find, sometimes buried
behind a condition. A **packet** (the table) is work published for anyone to
use. Same mechanics — a file, no account, no server — different intent.

---

## The residents notice things

Nobody in the Pavilion used to say anything unless spoken to. Now they leave
you a note when they notice something while you are working — and it arrives on
**the phone**, the little card in the bottom-right corner you already know from
pocketed conversations. A gold dot, a name, and *tap to read*.

- **It is one-way, like a pager.** You cannot reply in the thread. Every message
  carries **↩ Talk to them**, which opens the real conversation.
- **Sparse, and enforced.** One note per thing, ever — pin the same course twice
  and nobody says it twice. And **one resident can only have one note waiting**,
  so a quiet fortnight never comes back as a stack.
- **Nothing needs an AI.** These are written, not generated. They work with
  nothing installed.
- **Nothing is asking you for anything.** No count against you, no red, nothing
  overdue. Ignore any of it with no consequence at all.
- **Nothing is sent anywhere**, and a live conversation always wins the card —
  a note can wait.

**Who says what.** *Sebastian* keeps your day: he notices a new course and
offers to hold one small thing on the board for you. *Quill* keeps the Library:
he tells you which of a course's texts are not on your shelf, and says plainly
that fetching them is your part, not his.

And *the Mountain Monk* is the one allowed to be a menace about it:

> *"You have been at this the better part of three hours. Five minutes of actual
> ground under your feet would serve the work better than another hour of
> forcing it. The chair will still be here. So will I."*

He will tell you to eat something. He is being entirely serious, and it is his
actual job — he is the one who keeps an eye on whether the practice is still
doing you any good. He is never unkind about it, and he never counts anything.

**Today's tasks now say which kind they are** — 🎓 *learning* or 🌿 *personal* —
so a course's homework and the rest of your life read apart on the same board
without becoming two boards. Nothing about a tag makes anything repeat: tomorrow
still starts empty, and yesterday's work is one press away when you want it.

---

## When something goes wrong

**✍ Tell them what happened**, in the pause menu. Four questions, and the most
useful of them is the first: *what did you expect to happen that didn't?* It
writes a note you copy or save — **nothing is sent from here, ever** — with a
few lines of context about the build so the note is worth reading. No name, no
files, no library contents.

Then there are two places to put it, both optional and both outside the
Pavilion: the
[**discussions page**](https://github.com/zaxaustin/sandpiviliongame/discussions),
which is the better one because someone else has probably hit the same thing,
or **email**. Paste the note in yourself; neither link carries it for you.

*"No" is a genuinely useful answer to "would you open it again tomorrow", and
it is fine to give it.*

---

*The deeper layers, when you want them: [`PROTOCOLS.md`](PROTOCOLS.md) for
growing your own Pavilion, [`LEARNING-PATH.md`](LEARNING-PATH.md) for
learning how any of this actually works, built around this very project —
and the shelved book "How to Complete Your Own Pavilion" (the Library's
Practice shelf) for the in-world telling.*
