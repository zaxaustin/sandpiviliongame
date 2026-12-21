/* ================================================================
   test/systems/reading-shelves.mjs — To read · Reading · Read (slice L2,
   plans/THE-LIBRARY-STANDARD.md). src/game/data/reading-shelves.js, through
   the Library's front door. Plain node, run by npm test.

   Each rule is its own block, and each was broken on purpose before this
   file was trusted (the 2026-12-21 dev log):
     1 Read is YOUR press, nothing else: the last page is not "read"
     2 Reading is a page turned, or a note of YOUR OWN — never the model's
     3 everything else is To read; nothing is stored, nothing is written
     4 the line is a fact: no number to beat, no judging word
   The slugs are real books from library-sources/ (rule 1).
   ================================================================ */
import { readingShelf, readingCounts, readingLine, READING_SHELVES, READING_KEYS, initLibraryCommands, setRead, revert }
  from '../../src/game/systems/library/index.js';

let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error('✗ reading shelves: ' + msg); } };

const KALAMAS = 'personal-with-the-kalamas-of-kesamutta';
const SIGALAKA = 'personal-advice-to-sigalaka';
const TAO = 'personal-the-tao-teh-king';
const save = () => ({
  read: {}, readingPos: {}, bookNotes: {},
});

/* 1 · Read is your press */
{
  const d = save();
  d.readingPos[KALAMAS] = 41;                       // deep in, last page even
  ok(readingShelf(KALAMAS, d) === 'reading', 'reaching a late page is Reading, not Read: only you say a book is finished');
  d.read[KALAMAS] = '2026-12-21';
  ok(readingShelf(KALAMAS, d) === 'read', '"Mark as read" makes it Read');
  ok(readingLine(KALAMAS, d) === '✅ Read on 2026-12-21', 'and the line says when, from the press');
  d.readingPos[SIGALAKA] = 0; d.read[SIGALAKA] = '2026-11-02';
  ok(readingShelf(SIGALAKA, d) === 'read', 'a book marked read on page 1 is Read: abandoning early may be read enough, and that is your call');
}

/* 2 · Reading is a page turned, or your own note */
{
  const d = save();
  d.readingPos[TAO] = 3;
  ok(readingShelf(TAO, d) === 'reading' && readingLine(TAO, d) === '📖 Reading · page 4', 'a page turned is Reading, and the line names the page you are on (1-based)');
  d.readingPos[TAO] = 0;
  ok(readingShelf(TAO, d) === 'to-read', 'opened and left on page 1, with nothing written, is still To read');
  d.bookNotes[TAO] = [{ text: 'The model summarised this', by: { who: 'ai' } }];
  ok(readingShelf(TAO, d) === 'to-read', 'a note the MODEL wrote does not make it Reading (rule 9, guard B)');
  d.bookNotes[TAO].push({ text: 'The valley spirit never dies', by: { who: 'you' } });
  ok(readingShelf(TAO, d) === 'reading' && readingLine(TAO, d) === '📖 Reading', 'a note of your own does, and with no page kept the line names none');
}

/* 3 · everything else is To read, and nothing is written */
{
  const d = save();
  const before = JSON.stringify(d);
  ok(readingShelf(KALAMAS, d) === 'to-read' && readingLine(KALAMAS, d) === '📚 To read', 'on the shelf, untouched: To read');
  ok(readingShelf(KALAMAS, {}) === 'to-read' && readingShelf('', d) === 'to-read', 'an old save with no fields, or no slug, is To read, never a throw');
  d.readingPos[TAO] = 2; d.read[SIGALAKA] = '2026-12-01';
  const c = readingCounts([KALAMAS, TAO, SIGALAKA], d);
  ok(c['to-read'] === 1 && c.reading === 1 && c.read === 1, 'counts sort each book onto exactly one shelf');
  const snap = JSON.stringify(d);
  readingCounts([KALAMAS, TAO, SIGALAKA, 'personal-not-on-any-shelf'], d);
  for (const s of [KALAMAS, TAO, SIGALAKA, 'personal-not-on-any-shelf']) { readingShelf(s, d); readingLine(s, d); }
  ok(JSON.stringify(d) === snap && before !== snap, 'pure: reading the shelves writes nothing to the save it is handed');
  ok(READING_KEYS.join() === 'to-read,reading,read' && READING_SHELVES.every(s => s.icon && s.label && s.why),
     'three shelves, in Open Library\'s order, each with a reason');
}

/* 4 · a fact, never a verdict */
{
  const d = save(); d.readingPos[TAO] = 9; d.read[KALAMAS] = '2026-12-21';
  const said = [READING_SHELVES.map(s => s.label + ' ' + s.why).join(' '), readingLine(TAO, d), readingLine(KALAMAS, d), readingLine(SIGALAKA, d)].join(' ');
  ok(!/%|goal|challenge|behind|should|only \d|streak|score|well done/i.test(said), 'no percentage, goal, challenge, streak or judging word anywhere it speaks: ' + said);
}

/* 5 · setRead: the Library's command for ✅ Mark as read, undoable */
{
  const d = { read: {} }; let writes = 0;
  initLibraryCommands({ getData: () => d, persist: () => { writes++; }, todayKey: () => '2026-12-21' });
  const on = setRead(KALAMAS, true);
  ok(on.ok && d.read[KALAMAS] === '2026-12-21' && writes === 1 && on.revert, 'setRead marks it read on today, saves once, returns its undo');
  ok(setRead(KALAMAS, true).already && writes === 1, 'marking it twice writes nothing and says so');
  const off = setRead(KALAMAS, false);
  ok(off.ok && !(KALAMAS in d.read) && readingShelf(KALAMAS, d) === 'to-read', 'the same press takes it back: off Read, the field gone');
  ok(revert(off.revert).ok && d.read[KALAMAS] === '2026-12-21', 'undoing the un-mark puts the very same day back');
  d.read[KALAMAS] = '2027-01-05';
  ok(revert(on.revert).conflict && d.read[KALAMAS] === '2027-01-05', 'an undo after a later change is a conflict, said, not guessed');
  ok(!setRead('', true).ok, 'no book, no write');
}

if (failures) { console.error(`✗ reading shelves: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ reading shelves: ${checks} checks — Read is your press, Reading is a page or your own note, the model's note counts for nothing, no score`);
