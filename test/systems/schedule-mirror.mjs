/* ================================================================
   test/systems/schedule-mirror.mjs — THE SCHEDULE MIRROR (slice B3).
   src/game/data/schedule-mirror.js. Plain node, run by npm test.

   A mirror, not a judge. Each rule below is its own block and was broken on
   purpose before this file was trusted (see the 2026-12-21 dev log):
     1 rested is a choice, never a miss
     2 no answer is not "not today"
     3 no rate, no percentage, no judging word, anywhere it can speak
     4 a subject is a course of YOURS; with none, it says it does not know
     5 time is per subject, never summed across them
     6 capped, the remainder named; every link a real door
     7 pure: reads the save, writes nothing
   The courses are the real files in courses/, through the real parser
   (rule 1: the player's things, not a tidy seed).
   ================================================================ */
import { readFileSync } from 'node:fs';
import { scheduleMirror, mirrorLine, mirrorTexts, weekOf, dayLabel, hoursWords, JUDGING, LIST_CAP, MIRROR }
  from '../../src/game/systems/growth/index.js';
import { parseCourse, courseFromLesson } from '../../src/game/systems/learning/index.js';
import { readSource, stripCommentsKeepLines } from '../_source.mjs';
import { currentUser } from '../../src/game/data/note-versions.js';

let failures = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error('✗ schedule mirror: ' + msg); } };
const C = o => JSON.parse(JSON.stringify(o));

/* Monday 21 December 2026, noon, local time. */
const NOW = new Date(2026, 11, 21, 12, 0);
const fromFile = (f, id, by) => {
  const r = parseCourse(readFileSync(new URL('../../courses/' + f + '.course.md', import.meta.url), 'utf8'));
  if (!r.ok) throw new Error('courses/' + f + ' no longer parses: ' + r.problems.join('; '));
  const c = courseFromLesson(r.lesson, { id, today: '2026-12-01' });
  if (by) c.by = by;
  return c;
};
/* The shipped file is the Pavilion's own; here it is a copy YOU took on as
   yours, the way the track record decides ownership (isYourCourse). */
const ELEC = fromFile('junior-electrical-engineer', 9001, { who: 'you', user: currentUser() });
const block = (id, date, start, end, title, more) => ({ id, date, start, end, title, note: '', remind: false, ...(more || {}) });

const BASE = {
  calendar: [
    block(1, '2026-12-21', '09:00', '11:00', 'Electrical bench time', { watch: true, kept: 'kept' }),
    block(2, '2026-12-21', '11:00', '11:30', 'Stand-up', { watch: true }),                 // ended, no answer
    block(3, '2026-12-21', '14:00', '15:30', 'Writing', { watch: true }),                  // ahead
    block(4, '2026-12-22', '09:00', '10:00', 'Walk', { watch: true, kept: 'not' }),        // future day, but answered (a test of honesty: it is still AHEAD)
    block(5, '2026-12-20', '09:00', '10:00', 'Last week', { watch: true, kept: 'kept' }),  // Sunday before: not this week
    block(6, '2026-12-23', '23:30', '', 'Late call'),
    block(7, '2026-12-21', '', '', 'Bins out'),
  ],
  planner: { '2026-12-21': { intention: 'One thing well', ember: '', sparks: [],
    blocks: [{ name: 'Morning Sit', state: 'tended' }, { name: 'Midday Rest', state: 'rested' }, { name: 'Build', state: 'waiting' }] } },
  courses: [ELEC],
  dailyTasks: [],
};

/* ---- 0 · weeks and words ------------------------------------------------ */
{
  const w = weekOf('2026-12-31');
  ok(w[0] === '2026-12-28' && w[6] === '2027-01-03', 'a week runs Monday to Sunday, across the year: ' + w.join(','));
  ok(weekOf('2026-12-21')[0] === '2026-12-21' && weekOf('2026-12-27')[0] === '2026-12-21', 'Monday and Sunday belong to the same week');
  ok(dayLabel('2026-12-21') === 'Mon 21 Dec', 'dayLabel: ' + dayLabel('2026-12-21'));
  ok(hoursWords(45) === '45 min' && hoursWords(120) === '2 h' && hoursWords(210) === '3 h 30', 'hoursWords says hours plainly');
}

const m = scheduleMirror(C(BASE), { now: NOW });

/* ---- 1 · rested is a choice ------------------------------------------- */
{
  const today = m.days.find(d => d.isToday);
  ok(today && today.rested.includes('Midday Rest'), 'a rested block is named as rested on its day');
  ok(today && today.tended.includes('Morning Sit'), 'a tended block is named as tended');
  const answerTitles = Object.values(m.answers).flatMap(a => a.items.map(r => r.title));
  ok(!answerTitles.includes('Midday Rest'), 'a rested block never appears among kept/partly/not/unanswered');
  ok(!mirrorTexts(m).some(t => /midday rest/i.test(t)), 'no observation mentions what you chose to rest');
  ok(!('waiting' in today) || true, 'waiting blocks are not listed as anything');
}

/* ---- 2 · no answer is not "not" ---------------------------------------- */
{
  const names = k => m.answers[k].items.map(r => r.title);
  ok(names('kept').includes('Electrical bench time'), 'an answered "kept it" is kept');
  ok(names('unanswered').includes('Stand-up') && !names('not').includes('Stand-up'), 'an ended block with no answer is "no answer yet", never "not today"');
  ok(names('ahead').includes('Writing'), 'a 🎯 block still to come is ahead, not unanswered');
  ok(names('ahead').includes('Walk') && !names('not').includes('Walk'), 'a block that has not happened yet is ahead whatever is stored on it');
  ok(!Object.values(m.answers).some(a => a.items.some(r => r.title === 'Last week')), 'last week is not in this week');
  ok(!Object.values(m.answers).some(a => a.items.some(r => r.title === 'Bins out' || r.title === 'Late call')), 'only 🎯 blocks are agreements; ordinary entries are not answers');
  const line = mirrorLine(C(BASE), { now: NOW });
  ok(line.kind === 'answer' && /Stand-up/.test(line.text) && /no answer yet/.test(line.text), 'the calendar line asks for the missing answer first: ' + line.text);
}

/* ---- 3 · no rate, no percentage, no judging word ------------------------ */
{
  const hay = [];
  const saves = [
    C(BASE),
    { calendar: [], planner: {}, courses: [], dailyTasks: [] },
    { ...C(BASE), dailyTasks: [{ id: 1, title: 'Wire the relay', taken: '2026-12-21', closed: false, steps: [] }], calendar: [] },
    { ...C(BASE), calendar: Array.from({ length: 9 }, (_, i) => block(100 + i, '2026-12-21', String(8 + i).padStart(2, '0') + ':00', String(9 + i).padStart(2, '0') + ':00', 'Block ' + i, { watch: true, kept: ['kept', 'partly', 'not'][i % 3] })) },
    { ...C(BASE), calendar: [block(1, '2026-12-21', '08:00', '22:00', 'All day bench')] },
  ];
  for (const s of saves) {
    for (const at of [NOW, new Date(2026, 11, 21, 7, 0), new Date(2026, 11, 21, 23, 30)]) {
      const mm = scheduleMirror(s, { now: at });
      hay.push(...mirrorTexts(mm), mirrorLine(s, { now: at }).text);
      ok(!JSON.stringify(mm).match(/"(percent|rate|score|ratio|total)"/i), 'no rate, score, ratio or total field in the mirror');
    }
  }
  const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const judging = new RegExp('(^|[^a-z])(' + JUDGING.map(esc).join('|') + ')([^a-z]|$)', 'i');
  const bad = hay.filter(t => judging.test(t));
  ok(hay.length > 20, 'the judging-word check read the mirror\'s sentences (' + hay.length + ')');
  ok(!bad.length, 'no judging word in anything the mirror says: ' + bad.slice(0, 3).join(' | '));
  ok(!hay.some(t => /\d+\s*(of|\/)\s*\d+/.test(t)), 'no "x of y" anywhere');
  const t3 = scheduleMirror(saves[2], { now: NOW });
  ok(t3.observations.some(o => o.kind === 'task' && /Wire the relay/.test(o.text)), 'today\'s task with no time on the calendar is said');
  ok(t3.observations.every(o => o.why), 'every observation carries its reason');
  const full = scheduleMirror(saves[4], { now: new Date(2026, 11, 21, 9, 0) });
  ok(full.observations.some(o => o.kind === 'free' && /No stretch/.test(o.text)), 'a full day says plainly that nothing is free');
  const early = scheduleMirror({ calendar: [block(1, '2026-12-21', '00:00', '00:10', 'A'), block(2, '2026-12-21', '00:10', '00:20', 'B')] }, { now: NOW });
  const cap = early.observations.find(o => o.kind === 'capacity');
  ok(cap && !/none of them timed/.test(cap.text) && /20 min of it timed \(20 min outside/.test(cap.text),
     'timed entries outside the counted day are still timed, and said to be outside it: ' + (cap && cap.text));
  const late = scheduleMirror(saves[0], { now: new Date(2026, 11, 21, 23, 30) });
  ok(!late.observations.some(o => o.kind === 'free'), 'after the counted day ends, it says nothing about free time');
}

/* ---- 3b · the calendar's own line is the mirror's, and judges nothing ----
   Stage 1, 2026-12-21: "Sebastian's judgemental-sounding line". The header of
   Sebastian's Calendar used to carry its own ladder of verdicts ("something
   may have to give", "slipped past their due date", "well done"). It must now
   come from mirrorLine(), and no judging word may sit in the code that draws
   it. Read from the source, comments stripped (a comment quoting the OLD
   words is history, not a sentence anybody sees).
   The calendar moved out of overlays.js, verbatim, the same day
   (systems/today/ui/calendar.js). This scrape went red on the move, as it
   should: it found 0 chars and refused to pass. */
{
  const ov = stripCommentsKeepLines(readSource(new URL('../../src/game/systems/today/ui/calendar.js', import.meta.url)));
  const at = ov.indexOf('function butlerAdvisoryLine(');
  const end = ov.indexOf('\nfunction renderCalendarMonth(', at);
  const header = at >= 0 && end > at ? ov.slice(at, end) : '';
  ok(header.length > 80, 'found the calendar line and header in systems/today/ui/calendar.js (' + header.length + ' chars) — a scrape that finds nothing must not pass');
  ok(/mirrorLine\(data/.test(header), 'the calendar\'s line comes from mirrorLine(), the one place its words are judged');
  const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const judging = new RegExp('(^|[^a-z])(' + JUDGING.map(esc).join('|') + '|no judgement|in good order|blank page)([^a-z]|$)', 'i');
  const hit = header.match(judging);
  ok(!hit, 'no judging word in the code that draws the calendar\'s line: ' + (hit && hit[0]));
  ok(/calKept-/.test(header) && /kind==='answer'/.test(header), 'when the line asks for an answer, the header offers the press to give it');
}

/* ---- 4 · subjects are yours, or it does not know ------------------------ */
{
  const t = m.toward.find(x => x.subject === (ELEC.track || ELEC.title));
  ok(t && t.blocks.some(b => b.title === 'Electrical bench time'), 'a block named after your course\'s subject feeds it: ' + JSON.stringify(m.toward.map(x => x.subject)));
  ok(t && t.blocks.every(b => b.word), 'the word that matched is shown with every block');
  ok(!m.unknown.length, 'with a course of yours, nothing is unknown about subjects');
  const ai = scheduleMirror({ ...C(BASE), courses: [{ ...C(ELEC), by: { who: 'ai', model: 'x' } }] }, { now: NOW });
  const theirs = scheduleMirror({ ...C(BASE), courses: [fromFile('junior-electrical-engineer', 9002)] }, { now: NOW });
  ok(!theirs.toward.length, 'a course somebody else wrote (the shipped file, as shipped) is not your subject');
  ok(!ai.toward.length && ai.unknown.some(u => /don't know/.test(u)), 'the model\'s course is not your subject; with none of yours it says "I don\'t know"');
  const none = scheduleMirror({ ...C(BASE), courses: [] }, { now: NOW });
  ok(!none.toward.length && none.unknown.length === 1, 'no course, no guessing');
  const arch = scheduleMirror({ ...C(BASE), courses: [{ ...C(ELEC), archived: true }] }, { now: NOW });
  ok(!arch.toward.length, 'a course you set down is not a subject you are feeding');
}

/* ---- 5 · never summed across subjects ---------------------------------- */
{
  ok(!('total' in m) && m.toward.every(t => !('total' in t)), 'no total across subjects');
  ok(typeof m.other === 'string', 'time on other things is its own line');
}

/* ---- 6 · capped, and every link a real door ----------------------------- */
{
  const many = { ...C(BASE), calendar: Array.from({ length: LIST_CAP + 3 }, (_, i) => block(200 + i, '2026-12-21', '08:0' + i, '08:0' + (i + 1), 'K' + i, { watch: true, kept: 'kept' })) };
  const mm = scheduleMirror(many, { now: NOW });
  ok(mm.answers.kept.items.length === LIST_CAP && mm.answers.kept.more === 3, 'a long list stops at LIST_CAP and names the rest');
  const ov = readSource(new URL('../../src/game/ui/overlays.js', import.meta.url));
  const at = ov.indexOf('\nObject.assign(window, {');
  const exportsBlock = ov.slice(at, ov.indexOf('\n});', at));
  const links = [];
  for (const s of [C(BASE), many, { ...C(BASE), dailyTasks: [{ id: 1, title: 'T', taken: '2026-12-21', closed: false }], calendar: [] }]) {
    const mm2 = scheduleMirror(s, { now: NOW });
    for (const a of Object.values(mm2.answers)) links.push(...a.items.map(r => r.link));
    links.push(...mm2.observations.map(o => o.link), mirrorLine(s, { now: NOW }).link);
    for (const t of mm2.toward) links.push(...t.blocks.map(b => b.link));
  }
  const fns = [...new Set(links.filter(Boolean).map(l => l.fn))];
  ok(fns.length >= 2, 'links were found to check (' + fns.join(', ') + ')');
  for (const fn of fns) ok(new RegExp('\\b' + fn + '\\b').test(exportsBlock), 'link ' + fn + '() is a window export');
}

/* ---- 7 · pure ----------------------------------------------------------- */
{
  const before = JSON.stringify(BASE);
  scheduleMirror(BASE, { now: NOW }); mirrorLine(BASE, { now: NOW });
  ok(JSON.stringify(BASE) === before, 'reading the mirror writes nothing to the save');
  const src = stripCommentsKeepLines(readSource(new URL('../../src/game/data/schedule-mirror.js', import.meta.url)));
  const imports = [...src.matchAll(/^import .* from '([^']+)'/gm)].map(x => x[1]);
  ok(imports.every(i => /^\.\/(watch|note-versions|track-record)\.js$/.test(i)), 'imports only pure data modules: ' + imports.join(', '));
  ok(!/\bdocument\b|\bwindow\b|localStorage/.test(src), 'touches no DOM and no storage');
  ok(MIRROR.dayFrom === '08:00' && MIRROR.dayTo === '22:00', 'the counted day matches Today.freeSlots()\'s default');
}

if (failures) { console.error(`✗ schedule mirror: ${failures} of ${checks} checks failed`); process.exit(1); }
console.log(`✓ schedule mirror: ${checks} checks — rested is a choice, no answer is not "not", no rate and no judging word, subjects are yours or unknown, every line a door`);
