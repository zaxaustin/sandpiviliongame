/* The Library showing the bricks you laid (L5, 2026-12-21).
   "let life be the progression … one brick at a time."
   Pure: data/library-growth.js through the Library's front door. */
import { shelfCase, libraryBadgesDue, yourOwnBooks, ownShelfFilled, SHELF_CASE_SLOTS, OWN_SHELF_BOOKS }
  from '../../src/game/systems/library/index.js';
import { BADGES } from '../../src/game/data/badges.js';

let failures = 0, checks = 0;
function ok(cond, msg){ checks++; if (!cond){ failures++; console.error('  FAIL ' + msg); } }

const book = (slug, tradition = 'Personal') => ({ slug, title: slug, tradition, personal: true });
const many = n => Array.from({ length: n }, (_, i) => book('b' + i));

/* 1 · one spine is one book you brought in */
{
  ok(shelfCase({}).empty && shelfCase({}).spines.length === 0 && shelfCase({}).stack === 0,
     'an empty save is an empty case, nothing painted on it');
  ok(shelfCase({ personalLibrary: many(1) }).spines.length === 1, 'one book, one spine');
  ok(shelfCase({ personalLibrary: many(7) }).spines.length === 7, 'seven books, seven spines');
  const full = shelfCase({ personalLibrary: many(SHELF_CASE_SLOTS) });
  ok(full.spines.length === SHELF_CASE_SLOTS && full.stack === 0, 'a full case has no stack yet');
  ok(shelfCase({ personalLibrary: many(SHELF_CASE_SLOTS + 1) }).stack === 1, 'one more and a book lies on top');
  ok(shelfCase({ personalLibrary: many(415) }).stack === 3, 'the steward\'s 415 books: a case and a stack, nothing broken');
}

/* 2 · the demo shelf is not your brick */
{
  const d = { personalLibrary: [book('demo-tesla'), book('demo-walden')] };
  ok(yourOwnBooks(d).length === 0 && shelfCase(d).empty, 'five books from one "See a demo shelf" press are not yours');
  ok(!libraryBadgesDue(d).includes('own-book'), 'and they earn no "A Book You Chose"');
}

/* 3 · ✅ shows on the spine, and it is the same book */
{
  const d = { personalLibrary: [book('walden'), book('emma')], read: { emma: '2026-12-21' } };
  const s = shelfCase(d).spines;
  ok(!s[0].read && s[1].read, 'the book you marked read wears the band, the other does not');
  ok(JSON.stringify(shelfCase(d)) === JSON.stringify(shelfCase(d)), 'the same library draws the same case every time');
}

/* 4 · the badges, once each */
{
  ok(libraryBadgesDue({ personalLibrary: many(1) }).includes('own-book'), 'your first book is due "A Book You Chose"');
  ok(!libraryBadgesDue({ personalLibrary: many(1), badges: { 'own-book': 'x' } }).includes('own-book'), 'held once, never due again');
  const two = { myShelves: ['Electronics'], personalLibrary: [book('a', 'Electronics'), book('b', 'Electronics'), book('c')] };
  ok(!ownShelfFilled(two), `two books on a shelf you named is not yet a shelf (it takes ${OWN_SHELF_BOOKS})`);
  const three = { myShelves: ['Electronics'], personalLibrary: [book('a', 'Electronics'), book('b', 'Electronics'), book('c', 'Electronics')] };
  ok(ownShelfFilled(three) && libraryBadgesDue(three).includes('own-shelf'), 'three on a shelf you named is "A Shelf of Your Own"');
  const notYours = { myShelves: [], personalLibrary: [book('a', 'Daoism'), book('b', 'Daoism'), book('c', 'Daoism')] };
  ok(!ownShelfFilled(notYours), 'three on a Library tradition is not a shelf you named');
  for (const id of ['own-book', 'own-shelf', 'first-finished']){
    ok(BADGES.some(b => b.id === id), `'${id}' is declared in BADGES`);
  }
}

/* 5 · pure, and no numbers for a person */
{
  const d = { personalLibrary: many(20), read: { b1: 'x' }, badges: {} };
  const before = JSON.stringify(d);
  shelfCase(d); libraryBadgesDue(d); ownShelfFilled(d);
  ok(JSON.stringify(d) === before, 'reading the library writes nothing into it');
  ok(!('count' in shelfCase(d)) && !('total' in shelfCase(d)), 'the case carries no count to show anyone');
}

if (failures){ console.error(`✗ library growth: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ library growth: ${checks} checks — one spine is one book you chose, the demo is not yours, ✅ shows, badges once each, nothing stored`);
