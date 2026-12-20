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

/* ---- moving an entry, and its undo ---- */
{
  const s = freshStore();
  const a = Today.addEvent({ date: '2026-12-19', start: '14:00', end: '15:00', title: 'Writing', remind: true });
  s.data.calendar[0].reminded = 123;                       // it already rang once
  const before = json(s.data.calendar[0]);
  const mv = Today.moveEvent(a.id, { start: '16:00' });
  const e = s.data.calendar[0];
  ok(mv.ok && e.start === '16:00' && e.end === '17:00', `moving the start keeps the length (got ${e.start}–${e.end})`);
  ok(!('reminded' in e), 'a moved reminder may ring again');
  ok(Today.moveEvent(a.id, { date: '2026-12-20' }).ok && e.date === '2026-12-20' && e.start === '16:00', 'moving only the day keeps the time');
  const third = Today.moveEvent(a.id, { start: '09:00', end: '08:00' });
  ok(third.why === 'end-before-start' && e.start === '16:00', 'a move that ends before it starts is refused, and changes nothing');
  ok(Today.moveEvent(999, { start: '10:00' }).why === 'no-such-entry', 'moving nothing says so');
  /* undo the second move, then the first: back exactly as it was */
  const second = Today.moveEvent(a.id, { start: '18:00' });
  ok(Today.revert(second.revert).ok && s.data.calendar[0].start === '16:00' && s.data.calendar[0].end === '17:00', 'undoing a move puts it back');
  const m2 = s.data.calendar[0];
  m2.title = 'Writing, renamed by hand';
  const r = Today.revert(mv.revert);
  ok(r.conflict === true, 'undoing a move after a hand edit is a conflict');
  const s2 = freshStore();
  const b2 = Today.addEvent({ date: '2026-12-19', start: '14:00', end: '15:00', title: 'Read', remind: true });
  s2.data.calendar[0].reminded = 5;
  const snap0 = json(s2.data.calendar[0]);
  const mv2 = Today.moveEvent(b2.id, { start: '16:30' });
  ok(Today.revert(mv2.revert).ok && json(s2.data.calendar[0]) === snap0, 'undoing a move restores the entry EXACTLY, reminded and all');
  ok(before.length > 0, 'fixture sane');
}

/* ---- now / next / free: staying on topic, read-only ---- */
{
  const s = freshStore();
  Today.addEvent({ date: '2026-12-19', start: '09:00', end: '10:30', title: 'Deep work' });
  Today.addEvent({ date: '2026-12-19', start: '11:00', title: 'Call' });              // no end: half an hour
  Today.addEvent({ date: '2026-12-19', start: '14:00', end: '16:00', title: 'Writing' });
  Today.addEvent({ date: '2026-12-20', start: '10:00', end: '11:00', title: 'Tomorrow thing' });
  const before = json(s.data);
  const at = (h, m) => new Date(2026, 11, 19, h, m);
  let n = Today.now({ at: at(9, 45) });
  ok(n.current && n.current.title === 'Deep work' && n.untilEnd === 45 && n.endsAt === '10:30', 'at 09:45: on Deep work, 45 min left');
  ok(n.next && n.next.title === 'Call' && n.minutesToNext === 75, 'and Call is next, in 75 min');
  n = Today.now({ at: at(11, 20) });
  ok(n.current && n.current.title === 'Call' && n.endsAt === '11:30', 'an entry with no end lasts half an hour');
  n = Today.now({ at: at(12, 0) });
  ok(!n.current && n.next.title === 'Writing', 'between entries: nothing now, Writing next');
  n = Today.now({ at: at(17, 0) });
  ok(!n.current && !n.next, 'after the last entry: nothing, and nothing from tomorrow');
  const free = Today.freeSlots({ at: at(8, 2) });
  ok(JSON.stringify(free) === JSON.stringify([
    { start: '08:05', end: '09:00' }, { start: '10:30', end: '11:00' }, { start: '11:30', end: '14:00' }, { start: '16:00', end: '22:00' }]),
    'free today runs from now (rounded to 5 min) between entries: ' + JSON.stringify(free));
  ok(Today.freeSlots({ date: '2026-12-20' }).length === 2, 'another day is measured from 08:00');
  ok(json(s.data) === before, 'the queries write nothing');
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

/* ---- markReminded (slice C1): the bell's bookkeeping, through Today, with its undo ---- */
{
  const s = freshStore();
  const a = Today.addReminder({ date: '2026-12-19', start: '16:00', title: 'stretch' });
  const before = json(s.data);
  const m = Today.markReminded(a.id, 1234);
  ok(m.ok && s.data.calendar[0].reminded === 1234 && m.revert, 'markReminded marks the entry rung and returns its undo');
  const again = Today.markReminded(a.id, 9999);
  ok(again.ok && again.already && s.data.calendar[0].reminded === 1234, 'a second ring changes nothing: the first time stands');
  ok(Today.revert(m.revert).ok && json(s.data) === before, 'undo puts the entry back exactly as it was (it may ring again)');
  ok(!Today.markReminded(424242).ok, 'an entry that is not there is refused, not invented');
  const mv = Today.moveEvent(a.id, { start: '17:00' });
  ok(mv.ok && !('reminded' in s.data.calendar[0]), 'a moved reminder may ring again (moveEvent clears it)');
}

/* ---- 🎯 keep me on it (slice C2): the agreement, the asking, the answer ---- */
{
  const s = freshStore();
  const blk = Today.addEvent({ date: '2026-12-19', start: '09:00', end: '11:00', title: 'Writing' });
  const dot = Today.addEvent({ date: '2026-12-19', start: '12:00', title: 'Call' });
  const before = json(s.data);
  ok(!Today.setWatch(dot.id, true).ok && Today.setWatch(dot.id, true).why === 'watch-needs-start-and-end',
     'a time with no end cannot be kept-on, and says why');
  const w = Today.setWatch(blk.id, true);
  ok(w.ok && s.data.calendar[0].watch === true && w.revert, 'setWatch marks a block 🎯 and returns its undo');
  ok(Today.setWatch(blk.id, true).already, 'marking it twice is a no-op, said');
  const r1 = Today.markRung(blk.id, ['start'], 111);
  ok(r1.ok && s.data.calendar[0].rung.start === 111, 'markRung records that a point was asked');
  ok(Today.markRung(blk.id, 'start', 222).already && s.data.calendar[0].rung.start === 111, 'a point is asked once; a second mark changes nothing');
  ok(!Today.recordCheckIn(blk.id, { point: 'mid', answer: 'kept' }).ok, 'an answer the point does not take is refused (mid cannot be "kept")');
  ok(!Today.recordCheckIn(blk.id, { point: 'later', answer: 'on' }).ok, 'a point that does not exist is refused');
  ok(json(s.data.calendar[0]).indexOf('checkins') < 0, 'a refused answer writes nothing');
  const a1 = Today.recordCheckIn(blk.id, { point: 'mid', answer: 'back', at: 333 });
  ok(a1.ok && s.data.calendar[0].checkins.length === 1 && !('kept' in s.data.calendar[0]), 'a mid answer is kept in the history and sets no "kept"');
  const a2 = Today.recordCheckIn(blk.id, { point: 'end', answer: 'partly', at: 444 });
  ok(a2.ok && s.data.calendar[0].kept === 'partly' && s.data.calendar[0].checkins.length === 2, 'the end answer is the fact the week will read: kept = partly');
  ok(Today.revert(a2.revert).ok && !('kept' in s.data.calendar[0]) && s.data.calendar[0].checkins.length === 1, 'undo puts the answer back exactly as it was');
  ok(Today.revert(a1.revert).ok && Today.revert(r1.revert).ok && Today.revert(w.revert).ok && json(s.data) === before,
     'undoing all of it, in order, restores the save byte for byte');
  /* a moved 🎯 block is asked afresh; what you answered stays */
  Today.setWatch(blk.id, true); Today.markRung(blk.id, ['start', 'mid'], 5);
  Today.recordCheckIn(blk.id, { point: 'mid', answer: 'on', at: 6 });
  Today.moveEvent(blk.id, { start: '14:00' });
  ok(!('rung' in s.data.calendar[0]) && s.data.calendar[0].checkins.length === 1 && s.data.calendar[0].end === '16:00',
     'moveEvent clears the asking (rung) but keeps the answers, and keeps the length');
  /* a hand edit after an answer is a conflict, never overwritten */
  const a3 = Today.recordCheckIn(blk.id, { point: 'end', answer: 'kept', at: 7 });
  s.data.calendar[0].title = 'Writing (renamed)';
  const c = Today.revert(a3.revert);
  ok(c.conflict && s.data.calendar[0].kept === 'kept', 'undoing an answer after a hand edit is a conflict, said, and changes nothing');
  /* the bar's agenda draws the day view's rule: 🎯 where he checks in, and no
     🔔 beside it (its start IS the bell); a plain bell keeps its 🔔 */
  s.data.calendar[0].remind = true;
  const rem = Today.addEvent({ date: '2026-12-19', start: '18:00', title: 'Bins out', remind: true });
  const lines = Today.plan({ date: '2026-12-19', cap: 9 }).lines.map(l => l.text);
  ok(lines.some(t => /Writing \(renamed\) 🎯$/.test(t)) && !lines.some(t => /Writing.*🔔/.test(t)) && lines.some(t => /Bins out 🔔$/.test(t)),
     'plan(): a 🎯 block shows 🎯 and not 🔔; a plain bell keeps its 🔔 — ' + JSON.stringify(lines));
  void rem;
}

/* ---- 📍 where, and 🎯 said with the entry (slice C2b) ---- */
{
  const s = freshStore();
  const before = json(s.data);
  const a = Today.addEvent({ date: '2026-12-19', start: '09:00', end: '11:00', title: 'Writing', remind: true, watch: true });
  ok(a.ok && s.data.calendar[0].watch === true, 'addEvent can carry 🎯 ("block 9-11 for writing and keep me on it")');
  ok(Today.revert(a.revert).ok && json(s.data) === before, 'ONE undo takes the whole entry back, 🎯 and all');
  const bad = Today.addEvent({ date: '2026-12-19', start: '09:00', title: 'Writing', watch: true });
  ok(!bad.ok && bad.why === 'watch-needs-start-and-end' && json(s.data) === before, 'an entry with no end and 🎯 is refused whole, and writes nothing');
  const b = Today.addEvent({ date: '2026-12-19', start: '09:00', end: '11:00', title: 'Writing' });
  const w1 = Today.setWhere(b.id, 'lab');
  ok(w1.ok && s.data.calendar[0].where === 'lab' && w1.revert, 'setWhere keeps your choice of room, with its undo');
  ok(Today.setWhere(b.id, 'lab').already, 'the same room twice is a no-op, said');
  const w2 = Today.setWhere(b.id, '');
  ok(w2.ok && s.data.calendar[0].where === '', '"anywhere" is kept as an empty string, not a missing field');
  const w3 = Today.setWhere(b.id, null);
  ok(w3.ok && !('where' in s.data.calendar[0]), 'null goes back to the guess: the field is gone');
  ok(!Today.setWhere(b.id, 'Lab; drop').ok, 'a room key that is not a key is refused');
  ok(Today.revert(w3.revert).ok && s.data.calendar[0].where === '' && Today.revert(w2.revert).ok && s.data.calendar[0].where === 'lab'
     && Today.revert(w1.revert).ok && !('where' in s.data.calendar[0]), 'undoing each, in order, walks it back exactly');
  Today.setWhere(b.id, 'planner');
  Today.moveEvent(b.id, { start: '14:00' });
  ok(s.data.calendar[0].where === 'planner', 'a moved block keeps its room (the time changed, not the work)');
}

/* ---- Remove and 🔔, from the calendar's day view (P1, 2026-12-21) ---- */
{
  const s = freshStore();
  const a = Today.addEvent({ date: '2026-12-21', start: '09:00', title: 'First' });
  const b = Today.addEvent({ date: '2026-12-21', start: '10:00', end: '10:30', title: 'Dentist', remind: true });
  const c = Today.addEvent({ date: '2026-12-22', title: 'Third' });
  Today.markReminded(b.id, 123);
  const before = json(s.data);
  const r = Today.removeEvent(b.id);
  ok(r.ok && s.data.calendar.length === 2 && !s.data.calendar.some(e => e.id === b.id) && r.revert, 'removeEvent takes exactly that entry off, and returns its undo');
  ok(!Today.removeEvent(999).ok && Today.removeEvent(999).why === 'no-such-entry', 'removing what is not there is refused, said');
  ok(Today.revert(r.revert).ok && json(s.data) === before, 'undo puts it back EXACTLY, in its old place, bell and "rang" and all');
  ok(Today.revert(r.revert).already && s.data.calendar.length === 3, 'undoing twice does not make two of it');
  const last = Today.removeEvent(c.id);
  Today.removeEvent(a.id);
  ok(Today.revert(last.revert).ok && s.data.calendar[s.data.calendar.length - 1].id === c.id, 'an old index past the end of a shorter list goes on the end, not into a hole');

  const s2 = freshStore();
  const t = Today.addEvent({ date: '2026-12-21', start: '09:00', title: 'Call' });
  const u = Today.addEvent({ date: '2026-12-21', title: 'Untimed' });
  const on = Today.setRemind(t.id, true);
  ok(on.ok && s2.data.calendar[0].remind === true && on.revert, 'setRemind rings the bell on a timed entry, with its undo');
  ok(Today.setRemind(t.id, true).already, 'the bell on twice is a no-op, said');
  ok(!Today.setRemind(u.id, true).ok && Today.setRemind(u.id, true).why === 'reminder-needs-time' && !s2.data.calendar[1].remind, 'an entry with no time cannot carry a bell: refused, nothing written');
  Today.markReminded(t.id, 456);
  const off = Today.setRemind(t.id, false);
  ok(off.ok && s2.data.calendar[0].remind === false && !('reminded' in s2.data.calendar[0]), 'turning it off forgets that it rang, so belling it again can ring');
  ok(Today.revert(off.revert).ok && s2.data.calendar[0].remind === true && s2.data.calendar[0].reminded === 456, 'undo puts the bell AND "rang" back as they were (setRemind is in RESTORES)');
  void s; void u;
}

/* ---- ✎ Edit, from the calendar's day view (2026-12-21) ---- */
{
  const s = freshStore();
  const a = Today.addEvent({ date: '2026-12-21', start: '14:00', end: '15:00', title: 'Writnig', note: 'ch 2', remind: true });
  Today.markReminded(a.id, 789);
  const before = json(s.data);
  const t = Today.editEvent(a.id, { title: 'Writing' });
  const cur = () => s.data.calendar[0];   // revert REPLACES the object, so never hold it
  ok(t.ok && cur().title === 'Writing' && cur().reminded === 789 && cur().start === '14:00', 'a title fix changes the title and nothing else (a bell that rang stays rung)');
  ok(Today.revert(t.revert).ok && json(s.data) === before, 'undo puts the old title back exactly (editEvent is in RESTORES)');
  const w = Today.editEvent(a.id, { end: '16:00', note: '' });
  ok(w.ok && cur().end === '16:00' && cur().note === '' && !('reminded' in cur()) && cur().remind === true && !w.dropped.length, 'a longer block: the end moves, the note clears, the bell stays on and may ring again');
  ok(Today.editEvent(a.id, { end: '16:00' }).already, 'an edit that changes nothing is a no-op, said');
  ok(Today.editEvent(a.id, { title: '  ' }).why === 'no-title' && cur().title === 'Writnig', 'an empty title is refused, nothing written');
  ok(Today.editEvent(a.id, { start: '17:00' }).why === 'end-before-start' && cur().start === '14:00', 'an end before the start is refused, nothing written');
  ok(Today.editEvent(a.id, { start: '9am' }).why === 'bad-time', 'a time that is not HH:MM is refused');
  ok(Today.editEvent(999, { title: 'x' }).why === 'no-such-entry', 'editing nothing says so');
  Today.setWatch(a.id, true);
  const beforeClear = json(s.data);
  const c = Today.editEvent(a.id, { start: '', end: '' });
  ok(c.ok && !cur().start && cur().remind === false && !('watch' in cur()) && c.dropped.includes('bell') && c.dropped.includes('watch'),
     'clearing the time takes the 🔔 and the 🎯 off, and SAYS so in dropped (never silently)');
  ok(Today.revert(c.revert).ok && json(s.data) === beforeClear, 'and undo puts the time, the bell and the 🎯 back');
  const d = Today.editEvent(a.id, { date: '2026-12-22' });
  ok(d.ok && cur().date === '2026-12-22' && cur().start === '14:00', 'moving it to another day keeps the time');
  cur().title = 'changed by hand since';
  ok(Today.revert(d.revert).conflict, 'undo after a later change is a conflict, said, not guessed');
}

if (failures) { console.error(`✗ commands: ${failures} of ${checks} failed`); process.exit(1); }
console.log(`✓ commands: ${checks} checks — every write returns its undo, undo is exact, a hand edit is a conflict`);
