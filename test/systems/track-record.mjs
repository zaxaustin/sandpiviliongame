/* ================================================================
   test/systems/track-record.mjs — YOUR TRACK RECORD (slice B1, S2a).
   plans/CREDIT-AND-COMMONS-FRAMEWORK.md Part 2½. Plain node, run by npm test.

   CLAUDE.md rule 1: the player's books and real courses, not a tidy seed.
   The book is test/live/_books.mjs's Walden, arriving the way a real import
   does; three of the courses are the real files in courses/, through the
   real parseCourse → courseFromLesson road.

   THE FIVE CORNER-CUTTING RULES, each its own numbered block, each broken
   on purpose (test/sabotage/track-record.mjs):
     1 read is not understood   2 ticked is not finished
     3 the model's words are the model's   4 a correction is a credit
     5 no rate, no speed, no score
   ================================================================ */
import { readFileSync } from 'node:fs';
import { trackRecord, courseEvidence, levelOf, levelAfter, isYourCourse, CAP, CORRECTING_OUTCOMES }
  from '../../src/game/systems/growth/index.js';
import { moduleEvidence, moduleChecklist, parseCourse, courseFromLesson }
  from '../../src/game/systems/learning/index.js';
import { inlineBook, A_BOOK } from '../live/_books.mjs';
import { readSource, stripCommentsKeepLines, freshSaveFrom } from '../_source.mjs';

let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error('✗ track record: ' + msg); } };
const C = o => JSON.parse(JSON.stringify(o));
const ME = 'user 1';

/* ---- the real courses, through the real road ---- */
const fromFile = (f, id) => {
  const r = parseCourse(readFileSync(new URL('../../courses/' + f + '.course.md', import.meta.url), 'utf8'));
  if (!r.ok) throw new Error('courses/' + f + ' no longer parses: ' + r.problems.join('; '));
  return courseFromLesson(r.lesson, { id, today: '2026-12-01' });
};
const fromText = (text, id) => {
  const r = parseCourse(text, { user: ME });
  if (!r.ok) throw new Error('fixture course does not parse: ' + r.problems.join('; '));
  return courseFromLesson(r.lesson, { id, today: '2026-12-01' });
};
/* A course YOU wrote, with a module that names the book on your shelf. */
const WALDEN_COURSE = `---
title: "Walden, slowly"
track: "Nature writing"
level: 101
---
# How to walk this course

One book, read with a pen in hand.

## Module 1 — Where I lived

**Reading:** Walden
**Why this text:** He says plainly what he went to the woods for.

**Practice:** Write one page on where you live, and what you live for.

## Module 2 — Reading

**Practice:** Read for an hour with the phone in another room.
`;
const DRAFTED = `---
title: "Electronics in a weekend"
track: "Electronics"
level: 101
drafted-with: llama3.1:8b
---
## Module 1 — Ohm

**Practice:** Measure three resistors.
`;

const walden = () => { const c = fromText(WALDEN_COURSE, 501); c.steps[0].bookSlug = A_BOOK; return c; };
const BOOKS = [inlineBook()];               // Walden, slug personal-walden, shelf "Non-fiction"
const youNote = (text, ts) => ({ ts, text, by: { who: 'you', user: ME } });
const aiNote = (text, ts) => ({ ts, text: '✨ Summary (AI)\n' + text, by: { who: 'ai', user: ME, model: 'llama3.1:8b' } });
const oldAiNote = (text, ts) => ({ ts, text: '✨ ' + text });   // the old shape: no `by`, the prefix only
const base = () => ({ courses: [], read: {}, readingPos: {}, bookNotes: {}, courseWork: {}, notes: [],
  hall: { investigations: [], experiments: [], dissections: [], builds: [] }, settings: {}, personalLibrary: BOOKS });
const rec = (save, o = {}) => trackRecord(save, { user: ME, ...o });
const subj = (r, label) => r.subjects.find(s => s.label === label);

/* ---- 0 · the shape of nothing ---- */
{
  for (const [name, v] of [['null', null], ['undefined', undefined], ['an empty object', {}], ['a fresh save', base()]]) {
    let r = null, err = null;
    try { r = rec(v); } catch (e) { err = e; }
    ok(!err, `${name}: does not throw (${err && err.message})`);
    ok(r && Array.isArray(r.subjects) && r.subjects.length === 0, `${name}: no subjects — nothing is invented for an empty Pavilion`);
    ok(r && r.direction === '' && r.unknown.length === 0 && r.corrected.length === 0, `${name}: no direction, nothing unknown, nothing corrected`);
  }
  const ent = readSource(new URL('../../src/game/entities.js', import.meta.url));
  const fresh = freshSaveFrom(ent);
  ok(rec(fresh).subjects.length === 0, 'freshData() as declared gives an empty record');
}

/* ---- 1 · READ IS NOT UNDERSTOOD ---- */
{
  const s = base();
  s.courses = [walden()];
  s.read[A_BOOK] = '2026-12-02';
  let r = rec(s);
  let sub = subj(r, 'Nature writing');
  ok(sub && sub.read.some(b => b.book === A_BOOK), 'a book marked read, with no note of yours, is "read"');
  ok(sub && !sub.understood.some(b => b.book === A_BOOK), 'RULE 1: a book you only READ is not "understood"');
  ok(sub && !sub.toRead.some(t => t.title === 'Walden'), 'a book you read is not also "to read" — it shows once, as read');

  s.bookNotes[A_BOOK] = [youNote('He went to front only the essential facts.', '2026-12-03'),
                         youNote('Deliberately is the word doing the work.', '2026-12-24')];
  r = rec(s); sub = subj(r, 'Nature writing');
  const u = sub && sub.understood.find(b => b.book === A_BOOK);
  ok(u && u.notes === 2, 'two notes in your own words: understood, with the count of them on THAT book');
  ok(u && u.first === '2026-12-03' && u.last === '2026-12-24', 'the first and last note dates are given, so "over three weeks" can be said (slow is shown)');
  ok(sub && !sub.read.some(b => b.book === A_BOOK), 'once understood, it is no longer listed as only read');

  /* A page reached is reading too — the checklist's own rule. */
  const p = base(); p.courses = [walden()]; p.readingPos[A_BOOK] = 14;
  ok(subj(rec(p), 'Nature writing').read.some(b => b.book === A_BOOK), 'a page reached counts as read (the checklist\'s rule), not understood');
}

/* ---- 2 · TICKED IS NOT FINISHED ---- */
{
  const s = base();
  const c = walden();
  c.steps.forEach(st => { st.done = true; });           // every box ticked, nothing done
  s.courses = [c];
  let r = rec(s); let sub = subj(r, 'Nature writing');
  ok(sub && sub.finished.length === 0, 'RULE 2: every module TICKED and no evidence → nothing finished');
  ok(sub && sub.next && /first/.test(sub.next.reason) && sub.next.level === 101, 'and the next step is to walk the 101 first, not a 201');
  ok(!courseEvidence(s, c, { haveBook: () => true }).walked, 'courseEvidence: ticked is not walked');
  /* B4: the next honest step is one press from today — and what it would take
     is the first module the EVIDENCE does not meet, never the first unticked. */
  ok(sub && sub.next.take && sub.next.take.ref === '501:0',
     'B4: "take it into today" names the first module its evidence does not meet (ticked boxes do not hide it): ' + JSON.stringify(sub && sub.next.take));

  /* Now the evidence: read it, a note of yours, an attempt on each module. */
  s.read[A_BOOK] = '2026-12-02';
  s.bookNotes[A_BOOK] = [youNote('What he lived for.', '2026-12-03')];
  s.courseWork[501] = { 0: [{ at: '2026-12-03', text: 'A page.' }], 1: [{ at: '2026-12-04', text: 'An hour.' }] };
  r = rec(s); sub = subj(r, 'Nature writing');
  ok(sub && sub.finished.length === 2, 'with the evidence, both modules are finished');
  ok(sub && sub.next && sub.next.level === 201 && /walked "Walden, slowly" \(101\)/.test(sub.next.reason),
     'and the next honest level is one past what you can show: 201, with the reason named');
  ok(sub && !sub.next.take, 'B4: a walked course offers no module to take — the next step is a course of the next level, and its door is enough');

  /* Evidence without the tick still counts; the tick is not the measure. */
  c.steps.forEach(st => { st.done = false; });
  ok(subj(rec(s), 'Nature writing').finished.length === 2, 'the evidence finishes a module whether or not you ticked it');

  /* A module nothing can count is the person's word, and the record SAYS so. */
  const tm = fromFile('theoretical-minimum', 601);
  const t = base(); t.courses = [tm];
  tm.steps.forEach(st => { st.done = true; });
  r = rec(t);
  ok(r.unknown.some(x => x.includes(tm.title) && /nothing the Pavilion can count/.test(x)),
     'a real course with a module nothing can count says so in `unknown` (rule 6), never silently');
  ok(!courseEvidence(t, tm, {}).walked, 'the Theoretical Minimum, ticked, with no attempts kept, is not walked');
}

/* ---- 3 · THE MODEL'S WORDS ARE THE MODEL'S ---- */
{
  const s = base();
  s.courses = [walden()];
  s.read[A_BOOK] = '2026-12-02';
  s.bookNotes[A_BOOK] = [aiNote('Thoreau lived simply.', '2026-12-03'), oldAiNote('A chapter summary.', '2026-12-04')];
  let r = rec(s); let sub = subj(r, 'Nature writing');
  ok(sub && !sub.understood.some(b => b.book === A_BOOK), 'RULE 3: a book with only the MODEL\'S notes is not understood');
  ok(sub && sub.read.some(b => b.book === A_BOOK), '…it is still read, because you read it');
  ok(r.modelWork.some(m => /2 notes the model wrote in Walden/.test(m.what)), 'the model\'s notes are shown, credited to the model — the old ✨ shape included');

  /* THE BUG THIS SLICE FOUND: the Board's checklist counted the model's notes. */
  const ev = moduleEvidence(s, s.courses[0], 0, { haveBook: true });
  ok(ev.bookNotes === 0, `moduleEvidence counts 0 of the model's notes as yours (got ${ev.bookNotes})`);
  const notesRow = moduleChecklist(s.courses[0].steps[0], ev).rows.find(x => x.key === 'notes');
  ok(notesRow && notesRow.done === false, '"Write notes as you read" does NOT tick on a note the model wrote');
  ok(ev.modelNotes === 2 && /the model wrote 2, which are not counted/.test(notesRow.how),
     'and the row names the model\'s notes instead of a bare "none yet": ' + (notesRow && notesRow.how));

  /* A course a model drafted is the model's, never "made". */
  const d = base(); d.courses = [fromText(DRAFTED, 701)];
  r = rec(d);
  ok(!r.subjects.some(x => x.made.length), 'a course DRAFTED by a model is not on any "made" list');
  ok(r.modelWork.some(m => /Electronics in a weekend/.test(m.what) && /llama3\.1:8b/.test(m.what)), '…it is listed as the model\'s, naming the model');
  /* Two guards stand here (the `continue` in trackRecord and isYourCourse), and
     the sabotage run showed breaking either ALONE changed nothing visible. So
     each gets its own check: a drafted course WITH evidence in it, and the
     predicate on a drafted course under your own name. */
  const dd = base(); const dc = fromText(DRAFTED, 702);
  dd.courses = [dc]; dd.courseWork[702] = { 0: [{ at: '2026-12-02', text: 'measured three' }] };
  ok(rec(dd).subjects.length === 0, 'a drafted course, even walked, adds no subject of yours — only the model\'s line');
  ok(dc.by && dc.by.who === 'ai' && dc.by.user === ME && !isYourCourse(dc, ME),
     'isYourCourse: a drafted course is never yours, even when it carries your name');

  /* A course the Pavilion shipped, or someone else wrote, is not yours to claim. */
  const rl = fromFile('right-livelihood', 801);
  ok(!isYourCourse(rl, ME), 'a course written by "Sand Pavilion" is not yours');
  ok(isYourCourse({ id: 1, title: 'Tidy the shed', steps: [] }, ME), 'a course with no `by` (createCourse) is yours');
  ok(isYourCourse(walden(), ME) && !isYourCourse(walden(), 'someone else'), 'a course is yours only by YOUR name');
  const st = base(); st.courses = [rl];
  ok(!rec(st).subjects.some(x => x.made.length), 'a starter course on your board is walked, not made');

  /* Notes in the log, the model's included. */
  const n = base();
  n.notes = [{ id: 'n1', title: 'On deliberate living', body: 'Something I worked out on the walk home.', created: '2026-12-05' },
             { id: 'n2', title: 'Lesson plan', body: '✨ Drafted by your local AI.', created: '2026-12-05' },
             { id: 'n3', title: 'By a model', body: 'Plain words, but stamped.', created: '2026-12-05', by: { who: 'ai' } }];
  r = rec(n);
  ok(r.elsewhere.some(e => e.title === 'On deliberate living') && !r.elsewhere.some(e => /Lesson plan|By a model/.test(e.title)),
     'your own log notes are made; the model\'s are not');
  ok(r.modelWork.filter(m => /Lesson plan|By a model/.test(m.what)).length === 2, '…and the model\'s are shown as the model\'s');
  ok(r.unknown.some(x => /name no book/.test(x)), 'it says log notes cannot show you understood a book, rather than guessing which');
  /* Found by looking at the morning walk: Sebastian's `fix:` note showed up as
     a thing you MADE. It is feedback for the Pavilion, not your work. */
  const f = base();
  f.notes = [{ id: 'f1', title: 'Friction', body: 'I could not find the calendar in the menu', created: '2026-12-20', tags: ['friction'] }];
  const rf = rec(f);
  ok(!rf.elsewhere.length && !rf.unknown.length, 'a friction note (fix: …) is not "made", and raises no sentence about log notes');
}

/* ---- 4 · A CORRECTION IS A CREDIT ---- */
{
  const s = base();
  s.hall.builds = [{ id: 'b1', name: 'Universal remote', goal: 'one remote', created: '2026-12-01', entries: [
    { id: 'e1', stage: 'IR LED at 5V', predicted: 'it will light at full range', opened: '2026-12-02',
      outcome: 'failed', closed: '2026-12-03', next: 'add a transistor driver' },
    { id: 'e2', stage: 'decode', predicted: 'the NEC protocol', opened: '2026-12-04', outcome: 'as-predicted', closed: '2026-12-04' },
    { id: 'e3', stage: 'range', predicted: 'ten metres', opened: '2026-12-05', outcome: 'surprised', closed: '2026-12-06' },
    { id: 'e4', stage: 'open', predicted: 'will it fit', opened: '2026-12-07', outcome: null, closed: null },
  ] }];
  const r = rec(s);
  ok(r.corrected.length === 2, `RULE 4: the two steps reality corrected are credits (got ${r.corrected.length})`);
  ok(r.corrected[0].when === '2026-12-06' && /ten metres/.test(r.corrected[0].what), 'newest correction first');
  ok(r.corrected.some(c => /you predicted "it will light at full range", and it did not work\. Next: add a transistor driver/.test(c.what)),
     'a correction says what you predicted, what happened, and what you changed');
  ok(!r.corrected.some(c => /NEC|will it fit/.test(c.what)), 'a guess that held, or a step still open, is not a correction');
  ok(r.elsewhere.some(e => e.kind === 'build' && e.title === 'Universal remote'), 'the build itself is something you made');
  /* The words are the Bench's own outcomes, or the record names one that no longer exists. */
  const ov = readSource(new URL('../../src/game/ui/overlays.js', import.meta.url));
  const table = /const OUTCOMES = \{([\s\S]*?)\n\};/.exec(ov);
  ok(!!table, 'the Bench\'s OUTCOMES table is found in overlays.js (the scrape reads something)');
  for (const k of Object.keys(CORRECTING_OUTCOMES)) {
    ok(table && new RegExp("'" + k + "'\\s*:").test(table[1]), `CORRECTING_OUTCOMES.${k} is still a Bench outcome`);
  }
  /* A rewritten note is NOT passed off as a correction: it is said. */
  const w = base(); w.courses = [walden()];
  w.bookNotes[A_BOOK] = [{ ...youNote('second thought', '2026-12-09'),
    versions: [{ text: 'first thought', tag: 'original', ts: '2026-12-08' }, { text: 'second thought', tag: 'edit', ts: '2026-12-09' }] }];
  const rw = rec(w);
  ok(rw.corrected.length === 0 && rw.unknown.some(x => /cannot say whether it fixed a typo/.test(x)),
     'a rewritten note is not counted as a correction, and the record says why');
}

/* ---- 5 · NO RATE, NO SPEED, NO SCORE ---- */
{
  const s = base();
  s.courses = [walden(), fromFile('junior-electrical-engineer', 502), fromFile('right-livelihood', 503)];
  s.read[A_BOOK] = '2026-12-02';
  s.bookNotes[A_BOOK] = [youNote('one', '2026-12-03')];
  s.courseWork[501] = { 0: [{ at: '2026-12-03' }], 1: [{ at: '2026-12-04' }] };
  s.hall.investigations = [{ id: 'i1', track: 'Modern science', question: 'Does IR bounce off a ceiling?', mine: true }];
  s.hall.builds = [{ id: 'b', name: 'Remote', entries: [{ predicted: 'x', outcome: 'failed', closed: '2026-12-03' }] }];
  s.settings.direction = '  A butler for everyone, built to last.  ';
  const r = rec(s);
  const BAD = /score|points?|rate|per_?day|per_?week|streak|xp|total|percent|rank|grade|average|speed|pace/i;
  const ALLOWED_NUMBERS = new Set(['notes', 'level', 'arg']);
  const bad = [];
  const walk = (v, path, inMore) => {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, path + '[' + i + ']', inMore));
    if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (BAD.test(k)) bad.push(path + '.' + k + ' is named like a judgement');
        walk(x, path + '.' + k, inMore || k === 'more');
      }
      return;
    }
    if (typeof v === 'number' && !inMore && !ALLOWED_NUMBERS.has(path.split('.').pop())) bad.push(path + ' is a number (' + v + ')');
  };
  walk(r, 'record', false);
  ok(bad.length === 0, 'RULE 5: no key is a rate/score/total and no number stands alone: ' + bad.slice(0, 4).join('; '));
  ok(r.direction === 'A butler for everyone, built to last.', 'the direction is the visitor\'s sentence, trimmed, and nothing else');
  ok(levelOf({ level: 201 }) === 201 && levelOf({ level: '301' }) === 301 && levelOf({ level: 'advanced' }) === null && levelOf({}) === null,
     'levelOf reads a course level only when it is one');
  ok(levelAfter(101) === 201 && levelAfter(201) === 301 && levelAfter(150) === 201, 'levelAfter is one level past');
  /* A course level the record cannot read is said, not guessed. */
  const odd = base(); odd.courses = [{ id: 9, title: 'Odd one', level: 'advanced', steps: [{ body: '**Practice:** something' }] }];
  ok(/names no level, so I don't know/.test(rec(odd).subjects[0].next.reason), 'a course with no readable level: "I don\'t know what comes after it"');
}

/* ---- SUBJECTS ARE NEVER MERGED ---- */
{
  const s = base();
  const shelfTwin = { ...inlineBook('personal-nature', 'A Nature Book'), tradition: 'Nature writing' };
  s.personalLibrary = [...BOOKS, shelfTwin];
  s.courses = [walden(), fromFile('junior-electrical-engineer', 502), { id: 77, title: 'Tidy the shed', steps: [{ body: '**Practice:** sort the tools' }] }];
  s.bookNotes['personal-nature'] = [youNote('A shelf note.', '2026-12-05')];
  s.hall.investigations = [{ id: 'i1', track: 'Nature writing', question: 'Is a pond a lake?', mine: true },
                           { id: 'i2', track: 'Nature writing', question: 'Not mine', mine: false }];
  const r = rec(s);
  const labels = r.subjects.map(x => x.from + ':' + x.label);
  ok(labels.includes('course:Nature writing') && labels.includes('course:Electrical Engineering / Practical Physics'),
     'two course tracks are two subjects: ' + labels.join(' | '));
  ok(labels.includes('course:Tidy the shed'), 'a course with no track stands on its own line, under its own title — never guessed into another');
  ok(labels.includes('shelf:Nature writing') && labels.includes('hall:Nature writing'),
     'a shelf and a Hall track that share a course track\'s name are still three subjects (from is part of the key)');
  ok(new Set(r.subjects.map(x => x.key)).size === r.subjects.length, 'every subject key is unique');
  const courseSub = r.subjects.find(x => x.key === 'course:nature writing');
  ok(courseSub && !courseSub.understood.some(b => b.book === 'personal-nature'),
     'the shelf book\'s note did not leak into the course subject of the same name');
  const shelfSub = r.subjects.find(x => x.key === 'shelf:nature writing');
  ok(shelfSub && shelfSub.understood.some(b => b.book === 'personal-nature'), 'a book no course reads belongs to the shelf YOU put it on');
  const hallSub = r.subjects.find(x => x.key === 'hall:nature writing');
  ok(hallSub && hallSub.made.length === 1, 'only your own investigations are made (mine:true)');
  ok(r.subjects.map(x => x.from).join(',') === [...r.subjects.map(x => x.from)].sort((a, b) => ({ course: 0, hall: 1, shelf: 2 })[a] - ({ course: 0, hall: 1, shelf: 2 })[b]).join(','),
     'subjects come in a FIXED order — courses, the Hall, shelves — never by how much is in them');
}

/* ---- TO READ, and BOOKS OFF THE SHELF ---- */
{
  const s = base();
  const c = walden(); s.courses = [c];
  let sub = subj(rec(s), 'Nature writing');
  ok(sub.toRead.length === 1 && sub.toRead[0].state === 'unread' && sub.toRead[0].link.fn === 'openReader',
     'a module\'s book, on the shelf and unopened, is "unread" and opens in the Reader');
  c.steps[0].bookSlug = '';
  sub = subj(rec(s), 'Nature writing');
  ok(sub.toRead[0].state === 'unshelved' && sub.toRead[0].link.fn === 'openCourse',
     'a reading not matched to a book on your shelf is "unshelved", and opens the course where you can match it');
  const o = base(); o.bookNotes['personal-gone'] = [youNote('kept after the book left', '2026-12-01')];
  const ro = rec(o);
  ok(ro.subjects.length === 0 && ro.unknown.some(x => /no longer on your shelf/.test(x)),
     'notes on a book that left the shelf: not listed (no door), and SAID');
  /* The shelf is the Library's to say: a book handed in through opts.books counts. */
  const h = base(); h.personalLibrary = []; h.read['db-book'] = true;
  ok(rec(h).subjects.length === 0 && rec(h, { books: [{ slug: 'db-book', title: 'From the database', tradition: 'Science' }] })
       .subjects.some(x => x.key === 'shelf:science'), 'opts.books (Store.allDocs()) is what the shelf is, not only the save');
}

/* ---- CAPPED, AND THE REMAINDER NAMED ---- */
{
  const s = base();
  s.notes = Array.from({ length: CAP + 3 }, (_, i) => ({ id: 'n' + i, title: 'A real note ' + i, body: 'Long enough to be something made.', created: '2026-12-01' }));
  const r = rec(s);
  ok(r.elsewhere.length === CAP && r.more.elsewhere === 3, `elsewhere stops at ${CAP} and names the 3 it left out`);
  const t = base();
  t.personalLibrary = Array.from({ length: CAP + 2 }, (_, i) => ({ ...inlineBook('personal-b' + i, 'Book ' + i), tradition: 'Poetry' }));
  t.personalLibrary.forEach(b => { t.read[b.slug] = true; });
  const p = rec(t).subjects[0];
  ok(p.read.length === CAP && p.more.read === 2, 'a subject\'s list stops at CAP and names its remainder');
}

/* ---- EVERY LINE IS A DOOR, and every door is real ---- */
{
  const s = base();
  s.courses = [walden(), fromFile('right-livelihood', 503), fromText(DRAFTED, 701)];
  s.read[A_BOOK] = true; s.bookNotes[A_BOOK] = [youNote('n', '2026-12-01'), aiNote('m', '2026-12-01')];
  s.notes = [{ id: 'x', title: 'A note', body: 'Long enough to be a thing made.', created: '2026-12-01' }];
  s.hall.builds = [{ id: 'b', name: 'Remote', entries: [{ predicted: 'p', outcome: 'failed', closed: '2026-12-02' }] }];
  s.hall.investigations = [{ id: 'i', track: 'Physics', question: 'q?', mine: true }];
  const r = rec(s);
  const items = [...r.corrected, ...r.elsewhere, ...r.modelWork,
    ...r.subjects.flatMap(x => [...x.made, ...x.understood, ...x.read, ...x.finished, ...x.toRead, ...(x.next ? [x.next] : [])])];
  ok(items.length >= 8, `the door check walks real items (${items.length})`);
  ok(items.every(i => i.link && typeof i.link.fn === 'string'), 'every line carries a door — none is a dead end');
  const ov = stripCommentsKeepLines(readSource(new URL('../../src/game/ui/overlays.js', import.meta.url)));
  const win = new Set(ov.slice(ov.lastIndexOf('Object.assign(window')).match(/[A-Za-z_$][\w$]*/g) || []);
  const src = readSource(new URL('../../src/game/data/track-record.js', import.meta.url));
  const fns = new Set([...src.matchAll(/fn: '([A-Za-z_$][\w$]*)'/g)].map(m => m[1]));
  ok(fns.size >= 5, `found ${fns.size} door functions in track-record.js — the scrape reads something`);
  for (const f of fns) ok(win.has(f), `the door ${f}() is a window export, or the line is a button that does nothing`);
  for (const i of items) ok(fns.has(i.link.fn), `an item opens ${i.link.fn}(), which the source scrape did not see`);
}

/* ---- DERIVED, NEVER STORED; PURE; ONE GATHERER ---- */
{
  const ent = readSource(new URL('../../src/game/entities.js', import.meta.url));
  const fresh = freshSaveFrom(ent);
  const keys = Object.keys(fresh);
  ok(keys.length > 20, `freshData() read (${keys.length} fields) — the scrape reads something`);
  /* Anchored: the first version matched `waypoints` ("points") and failed on a
     save that was right — a guard that cries wolf gets deleted. */
  ok(!keys.some(k => /^(track_?record|scores?|points|xp|credib\w*|level|rank)$/i.test(k)),
     'freshData() has no track record, score or points field — it is derived on every open, never stored');
  const src = stripCommentsKeepLines(readSource(new URL('../../src/game/data/track-record.js', import.meta.url)));
  const imports = [...src.matchAll(/^import .* from '([^']+)'/gm)].map(m => m[1]);
  ok(imports.length === 4 && imports.every(i => /^\.\/(note-versions|course-format|module-evidence|friction)\.js$/.test(i)),
     'track-record.js imports only pure data modules: ' + imports.join(', '));
  ok(!/\b(?:d|data|s|sub)\.(?:courses|notes|bookNotes|read|readingPos|hall|settings|courseWork)\b[^;\n=]*=(?!=)/.test(src.replace(/(?:===|!==|=>|<=|>=)/g, '')),
     'track-record.js writes nothing to the save');
  ok(!/\bdocument\b|\bwindow\b|localStorage/.test(src), 'track-record.js touches no DOM and no storage');
  const me = stripCommentsKeepLines(readSource(new URL('../../src/game/data/module-evidence.js', import.meta.url)));
  ok(/!isAiNote\(n\)/.test(me), 'module-evidence.js counts only notes where !isAiNote(n)');
  const cb = stripCommentsKeepLines(readSource(new URL('../../src/game/ui/course-board.js', import.meta.url)));
  ok(/moduleChecklist\(s, moduleEvidence\(data, c, i,/.test(cb), 'checklistFor() takes its evidence from moduleEvidence() — one gatherer for the Board, the desk and the record');
  ok(!/data\.bookNotes\[slug\]\s*\|\|\s*\[\]\)\.length/.test(cb), 'the old count of ALL notes on a book (the model\'s included) is gone from course-board.js');
  ok(/moduleChecklist\(s, moduleEvidence\(/.test(src), 'trackRecord judges modules through the same moduleEvidence()');
}

if (failures) { console.error(`✗ track record: ${failures} of ${checks} checks failed`); process.exit(1); }
console.log(`✓ track record: ${checks} checks — read≠understood, ticked≠finished, the model's words are the model's, a correction is a credit, no score; every line a door`);
