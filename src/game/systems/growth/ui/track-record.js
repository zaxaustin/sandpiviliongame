/* ================================================================
   [GROWTH · ROOM] 📜 YOUR TRACK RECORD — slice B2 (CREDIT-AND-COMMONS S2b).

   The steward, 2026-12-20: "a sense of accomplishing a mission with a good
   sense of quality, understanding of direction … that I am following the
   righteous path, not cutting corners."

   What this file does: RENDERS trackRecord() (data/track-record.js, B1) and
   keeps one sentence, your direction. That is all. Every judgement — what
   counts as understood, finished, corrected, yours — is made in the pure
   module and held by test/systems/track-record.mjs; a room that re-decided
   any of it would be the second gatherer module-evidence.js was written to
   end.

   THE FIRST FILE BORN UNDER systems/<name>/ui/ (ARCHITECTURE.md §2). It is
   Growth's by its path. overlays.js holds one initTrackRecord() call, the
   menu line and the window exports, and nothing else — the ui/daily-tasks.js
   seam. systems/growth/index.js must NOT re-export this file: a front door
   loads in plain node, and this touches the DOM (architecture check F).

   THREE PROMISES THE ROOM KEEPS, each checked by test/live/track-record.mjs:
     · A MIRROR, NOT A JUDGE. No score, no rate, no "x of y", no red. The
       quest says what is NEXT, never how far along you are — the Mission
       Board's rule, word for word: "a tally of how far along a person is
       toward being allowed to do something is a score of them".
     · EVERY LINE IS A DOOR. Doors are kept per render in DOORS and pressed by
       index, so an argument is never quoted through HTML (openCourse compares
       ids with ===; a number that became a string would open nothing).
     · ONE WRITE, AND IT NEEDS A PRESS (CLAUDE.md rule 9): your direction,
       written by you, kept on [Keep it]. Opening the room writes nothing and
       moves nothing.
   ================================================================ */
import { state, data, persist, logActivity } from '../../../entities.js';
import { Store } from '../../../data/store.js';
import { esc } from '../../../ui/dom.js';
import { pathStep } from '../../../ui/tutorial.js';
import { trackRecord, scheduleMirror } from '../index.js';

let X = {};
export function initTrackRecord(deps) { X = deps || {}; }

/* The direction is one sentence. Long enough for a real one, short enough
   that it stays a sentence and does not become a plan. */
export const DIRECTION_MAX = 240;

/* The doors of the CURRENT render, pressed by index. Rebuilt every render, so
   a press can only ever reach a door the person can see. */
let DOORS = [];
const door = (link) => { DOORS.push(link); return DOORS.length - 1; };

/* What "Take it into today" would take, per render, pressed by index (the
   DOORS rule: never an id quoted through HTML). */
let TAKES = [];
/* The answer to the last "Take it into today", shown IN THE CARD that was
   pressed. Found by LOOKING (rule 2), 2026-12-21: said in the room's footer,
   it landed a long scroll away from the button, an answer nobody sees. */
let TAKE_MSG = null;
const take = (t) => { TAKES.push(t); return TAKES.length - 1; };

/* B4 — THE NEXT HONEST STEP REACHES TODAY. One press, and it goes down the
   road the Course Board and the Learning Desk already use (courseToTasks:
   canTake's one-task-a-day refusal, "already today's work", the evidence's
   own rows as steps). No second task system, and it does not move you: the
   sentence says where it went. */
export function trackRecordTake(n) {
  const t = TAKES[n];
  if (!t || typeof X.courseToTasks !== 'function') { say('That step could not be taken: it is not wired. Worth reporting.'); return; }
  /* The record carries "<course id>:<module>" as a string; the course's REAL
     id is found here, because courseToTasks compares with === and a number
     that became a string would find nothing. */
  const at = String(t.ref || '').lastIndexOf(':');
  const c = (data.courses || []).find(x => x && String(x.id) === String(t.ref).slice(0, at));
  const module = Number(String(t.ref).slice(at + 1));
  if (!c || !Number.isInteger(module)) { say('That course is no longer on your board, so nothing was taken.'); return; }
  const msg = X.courseToTasks(c.id, module);
  TAKE_MSG = { ref: t.ref, text: msg || 'Nothing was taken, and nothing said why. Worth reporting.' };
  renderTrackRecord();
  const el = document.querySelector('#trackRecordPanel .trTakeMsg');
  if (el) el.scrollIntoView({ block: 'center' });
  else say(TAKE_MSG.text);
}

export function trackRecordGo(n) {
  const d = DOORS[n];
  const fn = d && window[d.fn];
  if (typeof fn !== 'function') {
    /* LOUD, NEVER SILENT (rule 5): a line that does nothing is the house
       failure. tutorialGo() and dailyTaskGo() say the same thing. */
    say('That line is not wired: ' + (d ? d.fn + '()' : 'nothing') + '. Worth reporting.');
    return;
  }
  if (X.closeUI) X.closeUI();
  'arg' in d ? fn(d.arg) : fn();
}

function say(t) { const el = document.getElementById('trMsg'); if (el) el.textContent = t; }

/* What is on the shelf is the Library's to say: every book, from every home,
   not only the ones in the save. */
function shelfBooks() {
  try { return (Store.allDocs() || []).map(b => ({ slug: b.slug, title: b.title, tradition: b.tradition })); }
  catch (e) { return undefined; }     // trackRecord falls back to the save's own list
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function shortDate(k) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k || '');
  return m ? (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] : '';
}
/* "2 notes in your own words, 3 Dec 2026 to 24 Dec 2026" — the slow, steady
   line, said as dates. Never "per week": a span is a fact, a rate is a grade. */
function noteSpan(u) {
  const n = u.notes + ' note' + (u.notes === 1 ? '' : 's') + ' in your own words';
  if (!u.first) return n;
  return u.first === u.last ? n + ', on ' + shortDate(u.first) : n + ', ' + shortDate(u.first) + ' to ' + shortDate(u.last);
}

const FROM = { course: 'from your courses', hall: 'from the Hall', shelf: 'the shelf you put it on' };
const TO_READ = { unshelved: 'not on your shelf yet — the course names it', unread: 'on your shelf, not opened yet' };

function line(text, link, extra) {
  return `<div class="trLine"><button class="trDoor" onclick="trackRecordGo(${door(link)})">${esc(text)}</button>`
    + (extra ? `<span class="trWhy"> — ${esc(extra)}</span>` : '') + '</div>';
}
function list(head, items, more, render) {
  if (!items.length) return '';
  return `<div class="trHead">${esc(head)}</div>` + items.map(render).join('')
    + (more ? `<div class="trWhy">and ${more} more</div>` : '');
}

function subjectCard(s) {
  const m = s.more || {};
  return `<div class="card trSubject" style="cursor:default">
    <div class="t">${esc(s.label)} <span class="trFrom">${esc(FROM[s.from] || '')}</span></div>
    ${s.next ? `<div class="trNext"${s.next.take ? ` data-take="${esc(s.next.take.ref)}"` : ''}><b>The next honest step.</b> ${esc(s.next.reason)}
       <button class="btn ghost trBtn" onclick="trackRecordGo(${door(s.next.link)})">open</button>
       ${s.next.take ? `<button class="btn ghost trBtn" onclick="trackRecordTake(${take(s.next.take)})"
         title="${esc('“' + s.next.take.title + '”, as today\'s tasks: what its evidence still asks for, each with a door')}">📋 Take it into today</button>` : ''}
       ${s.next.take && TAKE_MSG && TAKE_MSG.ref === s.next.take.ref ? `<div class="trWhy trTakeMsg" style="margin-top:6px">${esc(TAKE_MSG.text)}</div>` : ''}</div>` : ''}
    ${list('What you made', s.made, m.made, x => line(x.title, x.link, x.kind === 'investigation' ? 'an investigation' : (x.kind === 'checklist' ? 'a checklist of your own' : 'a course you wrote')))}
    ${list('Understood — a note of yours in it', s.understood, m.understood, x => line(x.title, x.link, noteSpan(x)))}
    ${list('Read, not yet understood', s.read, m.read, x => line(x.title, x.link, 'no note of yours in it yet'))}
    ${list('Finished by its evidence', s.finished, m.finished, x => line(x.module, x.link, x.course))}
    ${list('What to read next', s.toRead, m.toRead, x => line(x.title, x.link, TO_READ[x.state] || ''))}
  </div>`;
}

function directionBlock(dir) {
  if (dir && !state.trEditDirection) {
    return `<div class="trDirection">“${esc(dir)}”
      <button class="btn ghost trBtn" onclick="trackRecordEditDirection()">change it</button></div>`;
  }
  return `<div class="meta">Where are you going? <b>One sentence, in your own words.</b> It sits at the top
      of this page, and nothing else reads it unless you ask.</div>
    <div class="row" style="margin-top:6px;gap:6px">
      <input type="text" id="trDirection" maxlength="${DIRECTION_MAX}" style="flex:1"
        value="${esc(dir || '')}" placeholder="e.g. Build a butler anyone can run at home, and learn the electronics to do it"
        onkeydown="if(event.key==='Enter'){event.preventDefault();trackRecordKeepDirection();}">
      <button class="btn" onclick="trackRecordKeepDirection()">Keep it</button>
    </div>`;
}

/* THE QUEST (THE-THREE-TIERS §2): the walk made visible, from pathStep() —
   the one accessor, so this and the Mission Board can never disagree about
   where you are. NEXT, never a count. */
function questBlock() {
  let step = null;
  try { step = pathStep(); } catch (e) { return ''; }
  if (!step) {
    return `<div class="trQuest">✓ You have made a course of your own and made it walkable by somebody
      else. Missions are open to carry.
      <button class="btn ghost trBtn" onclick="trackRecordGo(${door({ fn: 'openMissions' })})">🎯 The missions</button></div>`;
  }
  return `<div class="trQuest">${step.isGate
      ? 'You have made a course of your own. What is left is the honest part: editing it until a stranger could walk it, and saying so yourself.'
      : 'The next thing is <b>' + esc(step.text) + '</b>.'}
    <button class="btn ghost trBtn" onclick="trackRecordGo(${door({ fn: 'openTutorial' })})">🧭 The walk — see where you are</button></div>`;
}

/* THIS WEEK — the schedule mirror (B3). Rendered only; every judgement is in
   data/schedule-mirror.js. Names with their days, never a rate, and rested is
   never beside "not today". */
const WEEK_HEAD = { kept: 'Kept it', partly: 'Partly', not: 'Not today', unanswered: 'No answer yet', ahead: 'Still to come' };
function weekSection() {
  let m;
  try { m = scheduleMirror(data, { now: new Date() }); }
  catch (e) { return `<div class="meta" style="color:#d98c8c">The week could not be read: ${esc(e && e.message || e)}. Worth reporting.</div>`; }
  const agreed = ['kept', 'partly', 'not', 'unanswered', 'ahead'].map(k => {
    const a = m.answers[k];
    if (!a.items.length) return '';
    return `<div class="trHead">🎯 ${esc(WEEK_HEAD[k])}</div>` + a.items.map(r => line(r.title, r.link, r.day + ', ' + r.start + '–' + r.end)).join('')
      + (a.more ? `<div class="trWhy">and ${a.more} more</div>` : '');
  }).join('');
  const days = m.days.filter(d => d.tended.length || d.rested.length).map(d =>
    line(d.day, { fn: 'calSelectDay', arg: d.date },
      [d.tended.length ? 'tended: ' + d.tended.join(', ') : '', d.rested.length ? 'rested, by choice: ' + d.rested.join(', ') : ''].filter(Boolean).join(' · '))).join('');
  const toward = m.toward.map(t => `<div class="trHead">Toward ${esc(t.subject)}: ${esc(t.hours)}</div>`
    + t.blocks.map(b => line(b.title, b.link, b.day + ' · matched “' + b.word + '”')).join('')
    + (t.more ? `<div class="trWhy">and ${t.more} more</div>` : '')).join('')
    + (m.toward.length && m.other ? `<div class="trWhy">Other things on the calendar: ${esc(m.other)}</div>` : '');
  const obs = m.observations.map(o => line(o.text, o.link, o.why)).join('');
  const unknown = m.unknown.map(u => `<div class="trWhy" style="margin:3px 0">${esc(u)}</div>`).join('');
  const body = agreed + days + toward + obs + unknown;
  return `<div class="menuSection" style="margin-top:16px">This week, ${esc(m.from)} – ${esc(m.to)}</div>
    <div class="meta">From your calendar, the blocks you asked Sebastian to keep you on, and your own answers.
      Resting is a choice and is never counted against you.</div>
    ${body || '<div class="trWhy">Nothing on this week\'s calendar yet.</div>'}`;
}

export function renderTrackRecord() {
  const el = document.getElementById('trackRecordPanel'); if (!el) return;
  DOORS = [];
  TAKES = [];
  let r;
  try { r = trackRecord(data, { books: shelfBooks() }); }
  catch (e) {
    /* A record that cannot be read says so, in the room, rather than opening
       blank — a blank page reads as "you have done nothing". */
    el.innerHTML = `<button class="xbtn" onclick="closeUI()">Esc ✕</button><h2>📜 Your track record</h2>
      <div class="meta" style="color:#d98c8c">The record could not be read: ${esc(e && e.message || e)}. Worth reporting.</div>`;
    return;
  }
  const empty = !r.subjects.length && !r.corrected.length && !r.elsewhere.length;
  const more = r.more || {};
  el.innerHTML = `
    <button class="xbtn" onclick="closeUI()">Esc ✕</button>
    <h2>📜 Your track record</h2>
    <div class="meta trIntro">A mirror, not a judge: what your own work shows. Nothing here is a score, and nothing
      is stored — it is read fresh from what you made, every time you open it. Every line opens the thing
      that earned it.</div>

    <div class="menuSection" style="margin-top:14px">Your direction</div>
    ${directionBlock(r.direction)}

    <div class="menuSection" style="margin-top:16px">Where you are on the way</div>
    ${questBlock()}

    ${weekSection()}

    ${empty ? `<div class="card" style="cursor:default;margin-top:16px">
        <div class="t">Nothing here yet — and that is an honest start</div>
        <div class="s" style="margin-top:5px">This fills itself in from what you actually do: a book you
          bring in and write a note beside, a course you pin and walk, a guess you write down at the Bench
          before you find out.</div>
        <div class="row" style="margin-top:9px;gap:6px">
          <button class="btn ghost trBtn" onclick="trackRecordGo(${door({ fn: 'openIndex' })})">📚 The Library</button>
          <button class="btn ghost trBtn" onclick="trackRecordGo(${door({ fn: 'openCourses' })})">🌳 The Course Board</button>
          <button class="btn ghost trBtn" onclick="trackRecordGo(${door({ fn: 'openLab' })})">🔬 The Lab</button>
        </div></div>` : ''}

    ${r.subjects.length ? `<div class="menuSection" style="margin-top:16px">By subject</div>
      <div class="meta">Each subject stands on its own. Two never merge into one standing.</div>
      ${r.subjects.map(subjectCard).join('')}` : ''}

    ${r.corrected.length ? `<div class="menuSection" style="margin-top:16px">Where you were wrong, and wrote it down</div>
      <div class="meta">The highest lines in the record: a guess you wrote down before you found out, and what
        actually happened.</div>
      ${r.corrected.map(c => line(c.what, c.link, shortDate(c.when))).join('')}
      ${more.corrected ? `<div class="trWhy">and ${more.corrected} more</div>` : ''}` : ''}

    ${r.elsewhere.length ? `<div class="menuSection" style="margin-top:16px">Made, and tied to no subject yet</div>
      ${r.elsewhere.map(x => line(x.title, x.link, x.kind === 'build' ? 'a build at the Bench' : 'a note of yours')).join('')}
      ${more.elsewhere ? `<div class="trWhy">and ${more.elsewhere} more</div>` : ''}` : ''}

    ${r.modelWork.length ? `<div class="menuSection" style="margin-top:16px">The model's work</div>
      <div class="meta">Shown, and never counted as yours.</div>
      ${r.modelWork.map(x => line(x.what, x.link)).join('')}
      ${more.modelWork ? `<div class="trWhy">and ${more.modelWork} more</div>` : ''}` : ''}

    ${r.unknown.length ? `<div class="menuSection" style="margin-top:16px">What this record cannot see</div>
      ${r.unknown.map(u => `<div class="trWhy" style="margin:3px 0">${esc(u)}</div>`).join('')}` : ''}

    <div class="meta" id="trMsg" style="margin-top:12px"></div>`;
}

export function openTrackRecord() {
  state.ui = 'trackRecord';
  state.trEditDirection = false;
  TAKE_MSG = null;
  if (X.hideAllOv) X.hideAllOv();
  renderTrackRecord();
  if (X.showOv) X.showOv('trackRecordOv');
}

export function trackRecordEditDirection() {
  state.trEditDirection = true;
  renderTrackRecord();
  setTimeout(() => document.getElementById('trDirection')?.focus(), 20);
}

/* THE ONE WRITE. Pressed, never automatic; the visitor's words, kept as typed
   (trimmed, capped). An empty box clears it — and says so, rather than
   silently keeping the old sentence. */
export function trackRecordKeepDirection() {
  const box = document.getElementById('trDirection');
  const text = String((box && box.value) || '').replace(/\s+/g, ' ').trim().slice(0, DIRECTION_MAX);
  const before = typeof data.settings.direction === 'string' ? data.settings.direction : '';
  data.settings.direction = text;
  persist();
  logActivity(text ? 'Wrote your direction: "' + (text.length > 60 ? text.slice(0, 60) + '…' : text) + '".'
                   : 'Cleared your direction.');
  state.trEditDirection = false;
  renderTrackRecord();
  say(text ? (before ? 'Changed. The old one was: “' + before + '”.' : 'Kept.') : 'Cleared. The box is empty until you write one.');
}
