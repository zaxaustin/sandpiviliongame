/* Share a shelf: how a book may travel between Pavilions (L6, 2026-12-21).
   The steward: "Shared shelf can be anything as long as it's declared ahead
   of time … if it is copyright safe then it should be more publicly
   available than something that can be just shared privately."
   Pure: data/shelf-share.js through the Library's front door. Texts are the
   real shapes: a Gutenberg header, a Creative Commons line, an "All rights
   reserved" page, and a text that says nothing about itself. */
import { planShelfShare, buildShelfBundle, readShelfBundle, verdictOf, PASS_ON, DECLARATION, DECLARATION_LIMIT }
  from '../../src/game/systems/library/index.js';

let failures = 0, checks = 0;
function ok(cond, msg){ checks++; if (!cond){ failures++; console.error('  FAIL ' + msg); } }

const GUTENBERG = 'The Project Gutenberg eBook of Walden. This eBook is for the use of anyone anywhere in the United States and most other parts of the world at no cost. Published 1854.\n\n' + 'When I wrote the following pages... '.repeat(40);
const CC = 'Lessons in Electric Circuits. This book is licensed under the Creative Commons Attribution License.\n\n' + 'Electricity... '.repeat(40);
const CLOSED = 'Copyright © 2019 A Living Author. All rights reserved. No part of this publication may be reproduced.\n\n' + 'Chapter one... '.repeat(40);
const SILENT = 'Some notes I typed up about amplifiers.\n\n' + 'An amplifier... '.repeat(40);
const books = [
  { slug: 'walden', title: 'Walden', attribution: 'Thoreau', source_url: 'https://www.gutenberg.org/ebooks/205' },
  { slug: 'lessons', title: 'Lessons in Electric Circuits', attribution: 'Kuphaldt' },
  { slug: 'modern', title: 'A Modern Book', attribution: 'A Living Author', source_url: 'https://example.com/buy' },
  { slug: 'notes', title: 'Amplifier notes' },
  { slug: 'pool', title: 'In the pool', source_url: 'https://example.org/pool' },   // no readable text here
];
const texts = { walden: GUTENBERG, lessons: CC, modern: CLOSED, notes: SILENT };
const hashes = { walden: 'h1', lessons: 'h2', modern: 'h3', notes: 'h4' };
const row = (plan, slug) => plan.rows.find(r => r.slug === slug);

/* 1 · the evidence decides, never a guess */
{
  ok(verdictOf(books[0], GUTENBERG) === 'pd', 'a Gutenberg header reads as public domain');
  ok(verdictOf(books[1], CC) === 'open', 'a Creative Commons line reads as open');
  ok(verdictOf(books[2], CLOSED) === 'copyright', '"All rights reserved", 2019, reads as in copyright');
  ok(verdictOf(books[3], SILENT) === 'unknown', 'a text that says nothing about itself is not established, never assumed free');
  ok(verdictOf({ ...books[3], sharing: 'copyright' }, GUTENBERG) === 'copyright', 'a verdict already recorded on the book (how it arrived) is kept, not re-guessed upward');
}

/* 2 · without a declaration: free books carry text, the rest go as a list */
{
  const p = planShelfShare(books, { texts });
  ok(row(p, 'walden').passOn === 'free' && row(p, 'lessons').passOn === 'free', '🌍 the public-domain and open books are free to pass on');
  ok(row(p, 'modern').passOn === 'list' && row(p, 'notes').passOn === 'list', '📋 undeclared, the in-copyright and unknown books go as titles only');
  ok(row(p, 'pool').passOn === 'list' && /could not be read/.test(row(p, 'pool').note), 'a book whose text is not here goes on the list, and SAYS why');
  ok(p.needsDeclaration && p.declared === 0, 'the plan says a declaration would let two more travel');
  const b = buildShelfBundle({ title: 'Electronics', by: 'Z', made: '2026-12-21', books, plan: p, texts, hashes });
  ok(b.ok && !b.bundle.declaration && !b.bundle.audience, 'nothing declared, so the file carries no declaration');
  const m = b.bundle.books.find(x => x.slug === 'modern');
  ok(m && !('text' in m) && m.source_url === 'https://example.com/buy', 'the in-copyright book is in the file as a title and where to get it, with NO text');
  ok(b.bundle.books.find(x => x.slug === 'walden').text === GUTENBERG, 'the public-domain text is in the file');
}

/* 3 · declared: the text goes hand to hand, and the declaration goes with it */
{
  const p = planShelfShare(books, { texts, declare: true });
  ok(row(p, 'modern').passOn === 'declared' && row(p, 'notes').passOn === 'declared', '🤝 declared, the in-copyright and unknown books carry their text');
  ok(row(p, 'walden').passOn === 'free', 'a free book stays free; declaring does not demote it');
  ok(!buildShelfBundle({ books, plan: p, texts, hashes, declared: false }).ok, 'a declared plan with no declaration pressed REFUSES to build');
  const b = buildShelfBundle({ title: 'Electronics', by: 'Z', made: '2026-12-21', books, plan: p, texts, hashes, declared: true });
  ok(b.ok && b.bundle.audience === 'hand', 'the file says it is for a person, hand to hand');
  ok(b.bundle.declaration.statement === DECLARATION && b.bundle.declaration.by === 'Z' && b.bundle.declaration.on === '2026-12-21', 'the declaration is in the file: the words, who, and when');
  ok(JSON.stringify(b.bundle.declaration.books.sort()) === JSON.stringify(['modern', 'notes']), 'and it names exactly the books it covers');
  ok(b.bundle.books.every(x => x.sharing), 'every book carries its verdict, so it can be re-shared honestly years later');
}

/* 4 · the receiving side cannot be talked into "free" */
{
  const p = planShelfShare(books, { texts, declare: true });
  const good = buildShelfBundle({ by: 'Z', made: 'd', books, plan: p, texts, hashes, declared: true }).bundle;
  const r = readShelfBundle(good);
  ok(r.declaration && r.declared === 2 && r.free === 2, 'a declared file reads back: two free, two declared');
  ok(r.rows.find(x => x.slug === 'modern').addable, 'a declared book with its declaration may be added');
  const stripped = { ...good, declaration: undefined };
  ok(!readShelfBundle(stripped).rows.find(x => x.slug === 'modern').addable, 'a declared book with the declaration CUT OUT arrives as a list entry, its text not added');
  const laundered = { ...good, books: good.books.map(x => x.slug === 'modern' ? { ...x, passOn: 'free' } : x) };
  ok(!readShelfBundle(laundered).rows.find(x => x.slug === 'modern').addable, 'an in-copyright book relabelled "free" is not taken as free');
  const old = { sandPavilionBundle: 1, books: [{ slug: 'o', title: 'Old', text: 'x', sharing: 'pd' }] };
  ok(readShelfBundle(old).rows[0].addable, 'a bundle from before today (no passOn) still opens as it did');
}

/* 5 · re-sharing a book that came to you declared keeps it declared */
{
  const received = { slug: 'modern', title: 'A Modern Book', sharing: 'copyright', received: { from: 'Z', passOn: 'declared' } };
  const p = planShelfShare([received], { texts: { modern: CLOSED } });
  ok(row(p, 'modern').passOn === 'list' && p.needsDeclaration, 'handed on again, it needs YOUR declaration too, or it goes as a title');
}

/* 6 · the words are honest about what a declaration is */
{
  ok(/not a licence/i.test(DECLARATION_LIMIT) && /lawful/.test(DECLARATION_LIMIT), 'the panel says a declaration is not a licence');
  ok(Object.keys(PASS_ON).join() === 'free,declared,list', 'three ways a book travels, no more');
  const before = JSON.stringify(books);
  planShelfShare(books, { texts, declare: true }); readShelfBundle({ books });
  ok(JSON.stringify(books) === before, 'planning a share writes nothing into the books');
}

if (failures){ console.error(`✗ shelf share: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ shelf share: ${checks} checks — the evidence decides, free travels, declared goes hand to hand with its words, a stripped or relabelled file is not trusted`);
