/* ================================================================
   [SHARE A SHELF] — how a book may travel from one Pavilion to
   another (L6, plans/THE-LIBRARY-STANDARD.md). Built 2026-12-21.

   The steward, answering decisions B and C the same day:

     "Shared shelf can be anything as long as it's declared ahead of
      time. Be like warning this is in copyright. Safe, and if it is
      copyright safe then it should be more publicly available than
      something that can be just shared privately. My idea is to make
      sure we cover our ass liability wise but also as freely as
      possible that people share knowledge. … let that take be
      knowledge and let us work hard to give more of that out to the
      world."

   So EVERY BOOK TRAVELS ONE OF THREE WAYS, and the way is decided by
   evidence (data/copyright.js's triage, never a model) and by a press:

     🌍 free      Open licence or public domain. The text goes, and the
                  person who receives it may pass it on again. These are
                  the books that may later go somewhere public (the pool,
                  a website), which additionally needs mayEnterCommons:
                  freely licensed AND freely gathered.
     🤝 declared  In copyright, or not established. The text goes ONLY
                  hand to hand, to someone you chose, and ONLY after you
                  have read and pressed the declaration. The declaration
                  travels in the file and the person receiving it reads it
                  before anything is added. It stays declared on every
                  re-share: nobody downstream can launder it into "free".
     📋 list      Title, author, and where to get it. Always allowed,
                  carries no text, and is what a declared book becomes if
                  you do not declare.

   WHAT THE DECLARATION IS, AND IS NOT. It is the sharer saying, in
   writing, before the fact, what they are handing over and that it is
   theirs to answer for. It is how the Pavilion stays a tool a person
   uses rather than a publisher: nothing in copyright is ever hosted,
   listed publicly, or sent anywhere without a person's own press. It is
   NOT a licence and does not make an unlicensed copy lawful; that is
   said plainly in the panel, because a reassurance that is not true is
   worse than none (CLAUDE.md rule 6).

   Pure: imports only other pure data modules. Hashing is the caller's
   (crypto.subtle is async and browser-shaped); this file takes the
   hashes it is given and builds the manifest.
   ================================================================ */
import { triage, VERDICTS } from './copyright.js';

export const SHARE_BUNDLE_VERSION = 1;

export const PASS_ON = Object.freeze({
  free:     Object.freeze({ key:'free',     icon:'🌍', label:'Free to pass on',
    why:'Open licence or public domain, by the evidence in the text. Whoever receives it may pass it on again.' }),
  declared: Object.freeze({ key:'declared', icon:'🤝', label:'Hand to hand, declared',
    why:'In copyright, or its status is not established. Its text goes only to the person you hand this to, and only after you declare it.' }),
  list:     Object.freeze({ key:'list',     icon:'📋', label:'On the list only',
    why:'The title, the author and where to get it. No text travels.' }),
});

/* The words a sharer presses. Plain, first person, and true. */
export const DECLARATION = 'I am handing these books to someone I chose, not publishing them. '
  + 'Some are in copyright or their status is not established. I have the right to share them, '
  + 'or I accept that sharing them is my responsibility.';

/* What the panel says about the declaration, so nobody mistakes it for a licence. */
export const DECLARATION_LIMIT = 'A declaration is not a licence: it records who chose to share what. '
  + 'It does not make a copy lawful where the law says otherwise.';

/* A book's copyright verdict: the one recorded on it if there is one (a
   triage someone already pressed, or what a bundle said when it arrived),
   otherwise the evidence in its text. Unknown is never upgraded. */
export function verdictOf(book, text = ''){
  const said = book && book.sharing;
  if (said && VERDICTS[said]) return said;
  return triage({ text: text || '', license: (book && book.license) || '', source: (book && book.source_url) || '' }).id;
}

/* How each book will travel. `texts` is slug → text for the books whose
   text could be read here; a book with no readable text can only go on
   the list, and says why. `declare` is whether the sharer has pressed it. */
export function planShelfShare(books, { texts = {}, declare = false } = {}){
  const rows = (books || []).map(b => {
    const text = texts[b.slug] || '';
    const verdict = verdictOf(b, text);
    const free = verdict === 'open' || verdict === 'pd';
    let passOn, note = '';
    if (!text){ passOn = 'list'; note = 'its text could not be read here, so it goes as a title and where to get it'; }
    else if (free) passOn = 'free';
    else if (declare) passOn = 'declared';
    else { passOn = 'list'; note = 'not declared, so only its title and where to get it go'; }
    return { slug: b.slug, title: b.title || b.slug, verdict, passOn, note,
             wantsDeclaration: !!text && !free };
  });
  const count = k => rows.filter(r => r.passOn === k).length;
  return { rows, free: count('free'), declared: count('declared'), list: count('list'),
           needsDeclaration: rows.some(r => r.wantsDeclaration) };
}

/* The file. Refuses a declared book with no declaration: the one way this
   could go wrong silently is a text travelling that nobody answered for. */
export function buildShelfBundle({ title = '', by = '', message = '', made = '', books = [], plan, texts = {}, hashes = {}, declared = false } = {}){
  if (!plan || !Array.isArray(plan.rows)) return { ok:false, why:'nothing planned' };
  if (plan.declared && !declared) return { ok:false, why:'declare' };
  const bySlug = new Map(books.map(b => [b.slug, b]));
  const out = [];
  for (const r of plan.rows){
    const b = bySlug.get(r.slug) || {};
    const e = { slug: r.slug, title: r.title, attribution: b.attribution || '', license: b.license || '',
                source_url: b.source_url || '', tradition: b.tradition || '', sharing: r.verdict, passOn: r.passOn };
    if (r.passOn !== 'list'){
      if (!texts[r.slug] || !hashes[r.slug]) return { ok:false, why:'missing text or hash for ' + r.slug };
      e.text = texts[r.slug]; e.sha256 = hashes[r.slug];
    }
    out.push(e);
  }
  const bundle = { sandPavilionBundle: SHARE_BUNDLE_VERSION, kind: 'shelf', title, by, made, message, books: out };
  if (plan.declared){
    bundle.audience = 'hand';
    bundle.declaration = { statement: DECLARATION, by, on: made,
                           books: plan.rows.filter(r => r.passOn === 'declared').map(r => r.slug) };
  }
  return { ok:true, bundle };
}

/* The receiving side: what a bundle says about itself, read the same way
   whoever made it. A declared book with no declaration in the file is
   treated as LIST ONLY — its text is not added. Older bundles (no passOn)
   read as before: their books are added, marked with the verdict they carry. */
export function readShelfBundle(bundle){
  const decl = bundle && bundle.declaration && bundle.declaration.statement ? bundle.declaration : null;
  const declaredSet = new Set((decl && decl.books) || []);
  const rows = ((bundle && bundle.books) || []).map(bk => {
    let passOn = bk.passOn || (bk.text ? 'free' : 'list');
    if (passOn === 'declared' && !declaredSet.has(bk.slug)) passOn = 'list';
    if (passOn === 'free' && bk.sharing && !(bk.sharing === 'open' || bk.sharing === 'pd') && bk.passOn) passOn = 'list';
    return { ...bk, passOn, addable: passOn !== 'list' && !!bk.text };
  });
  return { rows, declaration: decl,
           free: rows.filter(r => r.passOn === 'free').length,
           declared: rows.filter(r => r.passOn === 'declared').length,
           list: rows.filter(r => r.passOn === 'list').length };
}
