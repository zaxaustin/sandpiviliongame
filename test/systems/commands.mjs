/* ================================================================
   test/systems/commands.mjs — Today and Records commands, on a fake store.

   The property under test is the steward's: "the undo must be real".
     1. every write returns a revert record;
     2. revert restores the save EXACTLY (byte-compared, not "looks right");
     3. if the entry was changed by hand since, revert changes nothing and
        says so (a conflict), never overwriting the later work;
     4. a refused write writes nothing.
   Plain node, no DOM, ~50 ms. Run by `npm test`.
   ================================================================ */
import * as Today from '../../src/game/systems/today/index.js';
import * as Records from '../../src/game/systems/records/index.js';

let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error('✗ commands: ' + msg); } };

function freshStore() {
  const data = { planner: {}, calendar: [], notes: [{ id: 'old', title: 'Mine', body: 'kept', created: '2026-12-01', updated: '2026-12-01' }] };
  let saves = 0;
  /* getters, as overlays.js must pass them (it wires the commands while
     entities.js is mid-load, when `data` is still undefined in the bundle) */
  const deps = { getData: () => data, persist: () => { saves++; }, todayKey: () => '2026-12-19',
    defaultBlocks: () => ['Morning Sit', 'Study'] };
  Today.initTodayCommands(deps);
  Records.initRecordsCommands(deps);
  return { data, saves: () => saves };
}
const json = (x) => JSON.stringify(x);

/* ---- 1–2 · each write, then its revert, restores the save exactly ---- */
{
  const s = freshStore();
  const before = json(s.data);
  const a = Today.addReminder({ date: '2026-12-19', start: '16:00', title: 'stretch' });
  const b = Today.addTask('buy milk', { source: 'Sebastian' });
  const c = Records.addNote({ title: 'idea', body: 'a tree that grows from notes', by: { who: 'you', user: 'user 1' } });
  ok(a.ok && b.ok && c.ok, 'three writes succeed');
  ok(a.revert && b.revert && c.revert, 'every write returns a revert record');
  ok(s.data.calendar[0].remind === true && s.data.calendar[0].start === '16:00', 'the reminder is belled at its time');
  ok(s.data.planner['2026-12-19'].sparks[0].text === 'buy milk', 'the task is the top spark of today');
  ok(s.data.planner['2026-12-19'].blocks.length === 2, 'a new day gets the default blocks');
  ok(s.data.notes[0].by.who === 'you', 'the note says who wrote it');
  ok(s.data.notes[1].id === 'old', 'the existing note is untouched, below the new one');
  ok(Records.revert(c.revert).ok && Today.revert(b.revert).ok && Today.revert(a.revert).ok, 'three reverts succeed');
  /* the planner day the task created stays (an empty day is harmless, and other
     things may have been put on it meanwhile); everything else is exact */
  const after = JSON.parse(json(s.data)); delete after.planner['2026-12-19'];
  ok(json(after) === before, 'revert restores the save exactly (apart from the empty day)');
  ok(Today.revert(a.revert).already === true, 'reverting twice is harmless, and says so');
}

/* ---- 3 · a hand edit since → conflict, nothing overwritten ---- */
{
  const s = freshStore();
  const n = Records.addNote({ title: 'draft', body: 'v1' });
  s.data.notes[0].body = 'v2, written by hand later';
  const r = Records.revert(n.revert);
  ok(r.conflict === true && r.ok === false, 'an edited note gives a conflict');
  ok((r.now || {}).body === 'v2, written by hand later' && (r.then || {}).body === 'v1', 'the conflict shows both versions');
  ok(s.data.notes[0].body === 'v2, written by hand later', 'the later work is not overwritten');

  const t = Today.addTask('call the bank');
  s.data.planner['2026-12-19'].sparks[0].done = true;
  ok(Today.revert(t.revert).conflict === true, 'a ticked task gives a conflict, not a silent delete');

  const e = Today.addReminder({ date: '2026-12-19', start: '09:00', title: 'stand-up' });
  s.data.calendar.find(x => x.id === e.id).start = '09:30';
  ok(Today.revert(e.revert).conflict === true, 'a moved reminder gives a conflict');
}

/* ---- 4 · a refused write writes nothing ---- */
{
  const s = freshStore();
  const before = json(s.data);
  ok(Today.addReminder({ date: '2026-12-19', title: 'no time' }).why === 'reminder-needs-time', 'a reminder without a time is refused');
  ok(Today.addEvent({ date: '2026-12-19', title: '' }).why === 'no-title', 'an untitled entry is refused');
  ok(Today.addEvent({ date: 'tomorrow', title: 'x' }).why === 'no-date', 'a non-date is refused');
  ok(Today.addEvent({ date: '2026-12-19', start: '25:00', title: 'x' }).why === 'bad-time', 'a non-time is refused');
  ok(Today.addEvent({ date: '2026-12-19', start: '10:00', end: '09:00', title: 'x' }).why === 'end-before-start', 'end before start is refused');
  ok(Today.addTask('   ').why === 'no-text', 'an empty task is refused');
  ok(json(s.data) === before && s.saves() === 0, 'refusals write nothing and save nothing');
}

/* ---- ids never collide, batch saves once, plan() is capped and names the rest ---- */
{
  const s = freshStore();
  const ids = Today.batch(() => Array.from({ length: 6 }, (_, i) =>
    Today.addEvent({ date: '2026-12-19', start: '1' + i + ':00', title: 'e' + i }).id));
  ok(new Set(ids).size === 6, 'six entries in one millisecond get six ids');
  ok(s.saves() === 1, `a batch saves once (saved ${s.saves()} times)`);
  Today.addTask('t1'); Today.addTask('t2');
  const p = Today.plan({ cap: 4 });
  ok(p.lines.length === 4 && p.more === 4, `plan() shows 4 and names 4 more (got ${p.lines.length} + ${p.more})`);
  ok(p.lines[0].text.startsWith('10:00 e0') && p.lines[0].text.endsWith(''), 'events come first, in time order');
  ok(Today.plan({ date: '2027-01-01' }).lines.length === 0, 'an empty day reads as empty');
}

/* ---- the positive loop: friction notes → one markdown file ---- */
{
  const notes = [
    { id: 'a', title: 'The reader lost my page', body: 'The reader lost my page\n\n— friction, noted in the reader panel at 2026-12-19 09:12', created: '2026-12-19', updated: '2026-12-19', tags: ['friction'] },
    { id: 'b', title: 'Groceries', body: 'eggs', created: '2026-12-18', updated: '2026-12-18' },
    { id: 'c', title: 'Calendar add did nothing', body: 'Calendar add did nothing', created: '2026-12-17', updated: '2026-12-18', tags: ['friction'] },
  ];
  const md = Records.frictionMarkdown(notes, '2026-12-19');
  ok(Records.frictionNotes(notes).length === 2, 'only notes tagged friction are friction');
  ok(/^# Friction from daily use — exported 2026-12-19/.test(md), 'the file says what it is and when');
  ok(md.includes('## The reader lost my page') && md.includes('## Calendar add did nothing'), 'every friction note is a heading');
  ok(!md.includes('Groceries') && !md.includes('eggs'), 'an ordinary note never leaves in the friction file');
  ok(md.includes('noted in the reader panel at 2026-12-19 09:12'), 'where and when it happened go with it');
  ok(md.indexOf('reader lost') < md.indexOf('Calendar add'), 'newest first, as the notes are kept');
  ok(md.includes('edited 2026-12-18'), 'an edited note says so');
  ok(!/## The reader lost my page\n\n\*2026-12-19\*\n\nThe reader lost my page/.test(md), 'the title is not repeated as the first line of the body');
  ok(/Nothing yet/.test(Records.frictionMarkdown([], '2026-12-19')), 'an empty export says how to start, rather than being blank');
}

if (failures) { console.error(`✗ commands: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ commands: ${checks} checks — every write returns its undo, undo is exact, a hand edit is a conflict`);
