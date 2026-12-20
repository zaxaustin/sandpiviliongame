/* ================================================================
   [THE BUTLER BAR] — Sebastian, at a word. plans/SEBASTIAN-AT-A-WORD.md,
   slice 1 (ROADMAP step 4), built 2026-12-19.

   Press ` (backtick) anywhere, or the 🎩 button. Type what you want.

     empty      → today's plan, four lines at most, the rest named
     typing     → a live line saying what he understood (Right View);
                  more than one reading → all of them, you choose
     Enter      → today: read in place · open: goes (your Enter is the press)
                  note / todo / remind: a card [Do it] [Always do this kind]
                  [Cancel], unless you already said "always" for that kind
                  ask: his chat, with your words as yours

   WORKS WITH NO MODEL AT ALL. data/intents.js understands the five commands
   deterministically; a model is reached only for `ask`.

   EVERY WRITE GOES THROUGH A SYSTEM COMMAND (systems/today, systems/records),
   and each returns its own undo, which goes into his LEDGER (data.butlerLog).
   "What Sebastian has done" lists it, newest first, each with [Undo]. An undo
   is recorded as an entry of its own — the history is never rewritten. If you
   changed the thing by hand since, Undo shows both versions and asks.

   PERMISSIONS ARE NARROW: one kind each (remind / note / todo), all off until
   you say "always", one press to stop. Opening a room is a move, so it is
   never a permission — it is always your Enter. Publishing and deleting are
   not things the bar can do at all.

   IT FLOATS OVER WHATEVER IS OPEN and never changes state.ui, so the panel
   underneath is exactly as you left it when the bar closes (Right
   Concentration). Same seam as ui/daily-tasks.js: initButlerBar() is filled
   once by overlays.js, and nothing imports backwards.
   ================================================================ */

import { state, data, persist, todayKey, logActivity } from '../entities.js';
import { esc } from './dom.js';
import * as Today from '../systems/today/index.js';
import * as Records from '../systems/records/index.js';
import { parseIntent, cleanPermissions } from '../data/intents.js';
import { PLACES } from '../data/places.js';
import { scheduleMirror } from '../systems/growth/index.js';
import { watchSection, setWatchNotify, setWatchQuiet, checkInHTML, driftNow } from './watch.js';

let deps = {};
/** deps: { talkTo, sendCurrentChatMessage, blip, sceneName, calendarDay, afterWrite, aiActive } — filled by overlays.js.
    calendarDay(): the day the calendar is showing, or null. afterWrite(): redraw what is open. */
export function initButlerBar(d) { deps = d || {}; }
/* true only when we KNOW there is no model (an unwired dep keeps the old path) */
const noModel = () => typeof deps.aiActive === 'function' && !deps.aiActive();

export const LEDGER_CAP = 200;
const KIND_WORD = { remind: 'reminders', note: 'notes', todo: 'to-dos', event: 'calendar entries', reschedule: 'moves on the calendar' };
const ui = { open: false, readings: [], sel: 0, card: null, view: 'main', result: null, conflict: null, checkIn: null };
const $ = (id) => document.getElementById(id);

/* ---- permissions --------------------------------------------------------- */
function perms() {
  data.settings.sebPermissions = cleanPermissions(data.settings.sebPermissions);
  return data.settings.sebPermissions;
}
function grant(kind) { const p = perms(); if (kind in p) { p[kind] = true; persist(); } }
export function revokeButlerPermission(kind) {
  const p = perms(); if (kind in p) { p[kind] = false; persist(); }
  logActivity('Sebastian will ask again before adding ' + (KIND_WORD[kind] || kind) + '.');
  render();
}

/* ---- the ledger ------------------------------------------------------------ */
function record(entry) {
  data.butlerLog.unshift({ id: 'b' + Date.now() + Math.random().toString(36).slice(2, 5), ts: Date.now(), ...entry });
  if (data.butlerLog.length > LEDGER_CAP) data.butlerLog.length = LEDGER_CAP;
  persist();
}
const REVERT = { today: (r, o) => Today.revert(r, o), records: (r, o) => Records.revert(r, o) };

export function butlerUndo(id, force) {
  const e = data.butlerLog.find(x => x.id === id);
  if (!e || !e.revert || e.undone) return;
  const r = REVERT[e.revert.system] ? REVERT[e.revert.system](e.revert, { force: !!force }) : { ok: false, why: 'unknown system' };
  if (r.conflict) { ui.conflict = { id, now: r.now, then: r.then }; render(); return; }
  ui.conflict = null;
  if (!r.ok) { ui.result = { bad: true, text: 'Could not undo that (' + (r.why || 'unknown') + '). Nothing was changed.' }; render(); return; }
  e.undone = Date.now();
  record({ kind: 'undo', words: '', summary: 'Undid: ' + e.summary, undoOf: e.id });
  logActivity('Undid what Sebastian did: ' + e.summary);
  if (deps.afterWrite) deps.afterWrite();
  refreshNowStrip(true);
  ui.result = { text: 'Undone. ' + (r.already ? '(It was already gone.)' : '') };
  render();
}
/* How he reaches you (slice C1): each a press, each redrawn at once. */
export function butlerSetNotify(on) { setWatchNotify(on); render(); }
export function butlerQuiet(on) { setWatchQuiet(on); render(); }
/** The desktop clock answered (supported or not): redraw if the bar is open. */
export function butlerRefresh() { if (ui.open) render(); }
export function butlerKeepMine() { ui.conflict = null; ui.result = { text: 'Kept your version. Nothing was undone.' }; render(); }

/* ---- doing it ---------------------------------------------------------------- */
function where() {
  return state.ui ? ('the ' + state.ui + ' panel') : ((deps.sceneName && deps.sceneName()) || 'the grounds');
}
function execute(r, words) {
  let res;
  if (r.kind === 'remind') res = Today.addReminder({ date: r.date, start: r.start, title: r.title });
  else if (r.kind === 'todo') res = Today.addTask(r.text, { source: 'Sebastian', date: r.date });
  else if (r.kind === 'event') res = Today.addEvent({ date: r.date, start: r.start, end: r.end, title: r.title, remind: !!(r.remind && r.start), watch: !!r.watch });
  /* 🎯 (slice C2b): never grantable, so these always came through a card */
  else if (r.kind === 'watch') res = Today.setWatch(r.id, true);
  else if (r.kind === 'unwatch') res = Today.setWatch(r.id, false);
  else if (r.kind === 'reschedule') res = Today.moveEvent(r.id, { date: r.date, start: r.start, end: r.end });
  else if (r.kind === 'note') {
    const t = new Date();
    const stamp = r.friction ? '\n\n— friction, noted in ' + where() + ' at ' + todayKey() + ' '
      + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') : '';
    /* your words, typed by you: the note is yours (rule 9) */
    res = Records.addNote({ title: r.title, body: r.body + stamp, by: Records.byLine('you'), tags: r.tags });
  } else return;
  if (!res || !res.ok) {   // Right Speech: "Done" only after the write succeeded
    ui.result = { bad: true, text: 'That did not go through (' + ((res && res.why) || 'unknown') + '). Nothing was written.' };
    render(); return;
  }
  record({ kind: r.kind, words, summary: r.summary, revert: res.revert });
  logActivity('Sebastian, at your word: ' + r.summary);
  if (deps.blip) deps.blip(784, .06);
  ui.card = null;
  ui.result = { text: 'Done — ' + r.summary, undo: data.butlerLog[0].id };
  $('butlerInput').value = ''; ui.readings = [];
  if (deps.afterWrite) deps.afterWrite();
  refreshNowStrip(true);
  render();
}

export function butlerChoose(i, how) {
  const r = ui.readings[i];
  if (!r) return;
  const words = $('butlerInput').value.trim();
  ui.sel = i; ui.result = null;
  if (r.kind === 'today') { ui.result = { today: true }; $('butlerInput').value = ''; ui.readings = []; render(); return; }
  if (r.kind === 'now' || r.kind === 'free') { ui.result = { [r.kind]: true, date: r.date }; $('butlerInput').value = ''; ui.readings = []; render(); return; }
  if (r.kind === 'week') { ui.result = { week: true, scope: r.scope }; $('butlerInput').value = ''; ui.readings = []; render(); return; }
  if (r.kind === 'open') {
    closeButlerBar();
    const door = window[r.door];
    if (typeof door === 'function') { door(); logActivity('Sebastian opened ' + r.label + ' at your word.'); }
    return;
  }
  if (r.kind === 'ask') {
    /* NO MODEL: NEVER OPEN A DOOR ONTO A FAILURE (S6, 2026-12-21). The scout
       typed a phrase the bar did not know, with no AI connected; the bar
       opened Sebastian's full chat, which sent it and said the connection
       flickered. Now the bar says so itself, shows what it CAN do with no
       model, and offers the one press that would change the answer. */
    if (noModel()) { ui.result = { noModel: r.text }; $('butlerInput').value = ''; ui.readings = []; render(); return; }
    closeButlerBar();
    if (deps.talkTo) {
      deps.talkTo('sebastian');
      setTimeout(() => {
        const box = $('chatInput');
        if (box) { box.value = r.text; if (deps.sendCurrentChatMessage) deps.sendCurrentChatMessage(); }
      }, 60);
    }
    return;
  }
  if (how === 'always') grant(r.kind);
  if (how === 'do' || how === 'always' || perms()[r.kind]) { execute(r, words); return; }
  ui.card = { i }; render();
}
export function butlerCancel() { ui.card = null; ui.conflict = null; render(); }

/* ---- open / close ------------------------------------------------------------ */
export function openButlerBar() {
  if (!$('butlerBar')) return;
  ui.open = true; ui.view = 'main'; ui.card = null; ui.result = null; ui.conflict = null; ui.readings = []; ui.sel = 0; ui.checkIn = null;
  $('butlerBar').classList.add('show');
  $('butlerInput').value = '';
  render();
  setTimeout(() => $('butlerInput').focus(), 0);
}
export function closeButlerBar() {
  ui.open = false;
  if ($('butlerBar')) $('butlerBar').classList.remove('show');
  if (document.activeElement === $('butlerInput')) $('butlerInput').blur();
}
export function isButlerBarOpen() { return ui.open; }

/* ---- 🎯 a check-in, hosted here (slice C2) -------------------------------------
   The question and its answers are ui/watch.js's; the bar only shows them —
   when you click a check-in notification, or after an Undo while it is open. */
export function butlerShowCheckIn(id, point) {
  if (!ui.open) openButlerBar();
  ui.view = 'main'; ui.card = null; ui.result = null; ui.conflict = null; ui.readings = [];
  ui.checkIn = { id, point };
  render();
}
/** Say an answer in the bar, if the bar is where it was asked. */
export function butlerSay(text, opts) {
  if (!ui.open || !ui.checkIn) return false;
  ui.checkIn = null;
  ui.result = { text, answerUndo: !!(opts && opts.undo) };
  render();
  return true;
}
export function butlerShowingCheckIn() { return ui.open && !!(ui.checkIn || (ui.result && ui.result.answerUndo)); }
/* "Change the plan", pressed: the bar opens with the block named, so the new
   time is a few words away ("move Writing to 2pm"). Nothing is written until
   you press Do it, as with anything typed here. */
export function butlerChangePlan(title) {
  openButlerBar();
  $('butlerInput').value = 'move ' + title + ' to ';
  butlerInputChanged();
  setTimeout(() => { const i = $('butlerInput'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 0);
}
export function butlerShowLedger(on) { ui.view = on ? 'ledger' : 'main'; ui.card = null; ui.result = null; render(); }

export function butlerInputChanged() {
  const t = $('butlerInput').value;
  ui.readings = parseIntent(t, { places: PLACES, events: Today.upcomingEvents(),
    defaultDate: (deps.calendarDay && deps.calendarDay()) || null }).readings;
  ui.sel = 0; ui.card = null; ui.result = null; ui.conflict = null;
  render();
}
/* THE EXAMPLES ARE THE MANUAL. Found by the morning walk (2026-12-20): the
   only teaching was a placeholder, cut off mid-word, that never mentioned the
   calendar. Pressing one fills the box and shows the preview; it writes
   nothing — the card still comes first, exactly as if you had typed it. */
export const TRY = ['block 2-4pm for writing', 'call mum at 4 for an hour', 'push lunch back 30 minutes',
  "what's next", 'when am I free', "how's my week", 'remind me at 5 to stretch', 'todo: buy milk', 'fix: what got in my way'];
export function butlerTry(i) {
  const t = TRY[i]; if (t == null) return;
  $('butlerInput').value = t; $('butlerInput').focus(); butlerInputChanged();
}
export function butlerKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ui.card || ui.conflict) butlerCancel(); else closeButlerBar(); return; }
  if (e.key === 'ArrowDown' && ui.readings.length) { e.preventDefault(); ui.sel = (ui.sel + 1) % ui.readings.length; render(); return; }
  if (e.key === 'ArrowUp' && ui.readings.length) { e.preventDefault(); ui.sel = (ui.sel - 1 + ui.readings.length) % ui.readings.length; render(); return; }
  if (e.key === 'Enter') {
    e.preventDefault(); e.stopPropagation();
    if (ui.card) { butlerChoose(ui.card.i, 'do'); return; }
    if (ui.readings.length) butlerChoose(ui.sel);
  }
}

/* ---- drawing ----------------------------------------------------------------- */
function todayBlock() {
  const p = Today.plan({ cap: 4 });
  const lines = p.lines.map(l => `<div class="bbLine">${l.kind === 'event' ? '🕑' : '☐'} ${esc(l.text)}</div>`).join('');
  const more = p.more ? `<div class="bbMore">…and ${p.more} more on today's calendar and list</div>` : '';
  const head = p.intention ? `<div class="bbLine"><b>Today:</b> ${esc(p.intention)}</div>` : '';
  const empty = !p.lines.length && !p.intention
    ? `<div class="bbLine bbQuiet">Nothing on today yet. Try “remind me at 4 to stretch” or “todo: buy milk”.</div>` : '';
  return head + lines + more + empty;
}
/* What you are on now, and what is next — the staying-on-topic line. */
export function nowLine() {
  const n = Today.now();
  const mins = (x) => x >= 60 ? Math.floor(x / 60) + ' h' + (x % 60 ? ' ' + (x % 60) + ' min' : '') : x + ' min';
  if (n.current) return { now: true, text: 'Now: ' + n.current.title + ' · until ' + n.endsAt
    + (n.next ? ' · then ' + n.next.title + ' ' + n.next.start : '') };
  if (n.next) return { now: false, text: 'Next: ' + n.next.title + ' ' + n.next.start + ' · in ' + mins(n.minutesToNext) };
  return null;
}
/* THE NOW STRIP (2026-12-19): one quiet line under the HUD — what you are on,
   until when, and what comes next. The steward's own problem was staying on
   topic; this answers "what was I meant to be doing?" without asking anyone.
   Passive by design (the standing rule on nudges): it never pops, chimes or
   blocks, and it is absent when nothing timed is left today. Refreshed from
   main.js's frame loop, throttled here; clicking it opens today's calendar. */
let lastStrip = 0;
export function refreshNowStrip(force) {
  const t = Date.now();
  if (!force && t - lastStrip < 15000) return;
  lastStrip = t;
  const el = $('nowStrip'); if (!el) return;
  const l = nowLine();
  if (!l) { el.classList.remove('show'); return; }
  /* 🎯 DRIFT (slice C2b): quietly, in the same line. No popup, no chime. */
  const d = l.now ? driftNow() : null;
  if (d) {
    el.innerHTML = '<span class="nsText">▶ ' + esc(d.entry.title) + ' · until ' + esc(d.entry.end)
      + ' <span class="nsAway">· you are away from ' + esc(d.label.replace(/^The /, 'the ')) + '</span></span>'
      + '<button class="btn ghost nsBack" id="nowBack" onclick="nowStripBack();event.stopPropagation()">Back to it</button>';
  } else el.textContent = (l.now ? '▶ ' : '⏭ ') + l.text;
  el.classList.toggle('drift', !!d);
  el.classList.toggle('isNow', !!l.now);
  el.classList.add('show');
}
export function nowStripGo() { if (deps.openDay) deps.openDay(todayKey()); }
/* BACK TO IT, pressed: the block's room opens. A move, so only ever on a
   press (rule 9); the strip offers, it never takes you. */
export function nowStripBack() {
  const cur = Today.now().current;
  const w = cur && Today.whereOf(cur, PLACES);
  const p = w && w.key && PLACES[w.key];
  const door = p && window[p.door];
  if (typeof door !== 'function') { refreshNowStrip(true); return; }
  closeButlerBar();
  door();
  logActivity('Back to "' + cur.title + '", at ' + p.label + ', at your press.');
  refreshNowStrip(true);
}
function nowBlock(quietIfNothing) {
  const l = nowLine();
  if (!l) return quietIfNothing ? '' : `<div class="bbLine bbQuiet">Nothing timed is left on today's calendar.</div>`;
  return `<div class="bbLine bbNow">${l.now ? '▶' : '⏭'} ${esc(l.text)}</div>`;
}
function freeBlock(date) {
  const slots = Today.freeSlots({ date });
  const day = date === todayKey() ? 'today' : date;
  if (!slots.length) return `<div class="bbLine">Nothing free between 08:00 and 22:00 ${esc(day)}.</div>`;
  return `<div class="bbLine"><b>Free ${esc(day)}:</b> ${slots.slice(0, 6).map(s => esc(s.start + '–' + s.end)).join(' · ')}${slots.length > 6 ? ` · and ${slots.length - 6} more` : ''}</div>
    <div class="bbMore">Say “block 2-4pm for …” to claim one.</div>`;
}
/* "How's my week?" — the schedule mirror (B3) read aloud, with NO model.
   Names and days, never a rate; rested blocks are not mentioned as misses;
   an unanswered block is "no answer yet". The judging is all in
   data/schedule-mirror.js, held by test/systems/schedule-mirror.mjs; this
   only says it, and ends on the door to the whole of it. */
const ANSWER_WORDS = { kept: 'Kept', partly: 'Partly', not: 'Not today', unanswered: 'No answer yet' };
function weekBlock(scope) {
  let m;
  try { m = scheduleMirror(data, { now: new Date() }); }
  catch (e) { return `<div class="bbLine bad">I could not read the week: ${esc(e && e.message || e)}. Worth reporting.</div>`; }
  const only = scope === 'today' ? (r) => r.date === m.today : () => true;
  const lines = [];
  for (const k of ['kept', 'partly', 'not', 'unanswered']) {
    const items = m.answers[k].items.filter(only);
    if (!items.length) continue;
    const more = scope === 'today' ? 0 : m.answers[k].more;
    lines.push(`<div class="bbLine"><b>🎯 ${ANSWER_WORDS[k]}:</b> ${items.map(r => esc(r.title) + (scope === 'today' ? '' : ' <span class="bbQuiet">(' + esc(r.day.split(' ')[0]) + ')</span>')).join(', ')}${more ? ` · and ${more} more` : ''}</div>`);
  }
  const days = m.days.filter(d => (scope === 'today' ? d.isToday : true) && (d.tended.length || d.rested.length));
  for (const d of days.slice(0, 3)) {
    lines.push(`<div class="bbLine">${esc(scope === 'today' ? 'Today' : d.day)}: ${d.tended.length ? 'tended ' + esc(d.tended.join(', ')) : ''}${d.tended.length && d.rested.length ? ' · ' : ''}${d.rested.length ? 'rested ' + esc(d.rested.join(', ')) : ''}</div>`);
  }
  if (scope !== 'today') {
    for (const t of m.toward.slice(0, 3)) lines.push(`<div class="bbLine">Toward <b>${esc(t.subject)}</b>: ${esc(t.hours)} on the calendar</div>`);
    if (m.toward.length && m.other) lines.push(`<div class="bbLine bbQuiet">Other things: ${esc(m.other)}</div>`);
  }
  for (const o of m.observations.slice(0, 2)) lines.push(`<div class="bbLine">${esc(o.text)}</div>`);
  const head = scope === 'today' ? 'Today, as your calendar and your answers have it' : 'This week, ' + esc(m.from) + ' – ' + esc(m.to) + ', as your calendar and your answers have it';
  return `<div class="bbHead2">${head}</div>`
    + (lines.length ? lines.join('') : '<div class="bbLine bbQuiet">Nothing on the calendar to read yet, and no blocks you asked me to keep you on.</div>')
    + `<div class="bbMore">No score, and resting counts as a choice. <button class="btn ghost bbSmall" id="bbWeekRoom" onclick="closeButlerBar();openTrackRecord()">📜 The whole of it</button></div>`;
}
/* What the bar says to a phrase it does not know, with no model (S6). The
   examples are the bar's own TRY list, so they are things it really does. */
function noModelBlock(text) {
  return `<div class="bbResult" id="bbNoModel">“${esc(text)}” needs an AI to answer in words, and none is connected, so I will not open a conversation that cannot answer you.</div>`
    + `<div class="bbTry"><span class="bbQuiet">With no AI at all I can:</span> ${TRY.map((t, i) => `<button class="bbEx" onclick="butlerTry(${i})">${esc(t)}</button>`).join(' ')}</div>`
    + `<div class="bbMore"><button class="btn ghost bbSmall" id="bbConnect" onclick="closeButlerBar();openConnections()">🔌 Connect an AI</button> <span class="bbQuiet">for questions in your own words</span></div>`;
}
function ledgerView() {
  const p = perms();
  const granted = Object.keys(p).filter(k => p[k]);
  const permLine = granted.length
    ? granted.map(k => `<div class="bbLine">✓ May add ${KIND_WORD[k]} without asking · <button class="btn ghost bbSmall" onclick="revokeButlerPermission('${k}')">Ask me first</button></div>`).join('')
    : `<div class="bbLine bbQuiet">He asks before every reminder, note and to-do. (Say “always” on a card to change that, one kind at a time.)</div>`;
  const SHOW = 30;
  const items = data.butlerLog.slice(0, SHOW).map(e => {
    const when = new Date(e.ts); const hm = String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0');
    const btn = e.revert && !e.undone ? `<button class="btn ghost bbSmall" onclick="butlerUndo('${e.id}')">Undo</button>`
      : e.undone ? '<span class="bbQuiet">undone</span>' : '';
    return `<div class="bbLedgerRow"><span class="bbQuiet">${hm}</span> ${esc(e.summary || '')} ${e.words ? `<span class="bbQuiet">— you said “${esc(e.words)}”</span>` : ''} ${btn}</div>`;
  }).join('');
  const rest = data.butlerLog.length > SHOW ? `<div class="bbMore">…and ${data.butlerLog.length - SHOW} older (the last ${LEDGER_CAP} are kept)</div>` : '';
  return `<div class="bbHead">What Sebastian has done <button class="btn ghost bbSmall" onclick="butlerShowLedger(false)">← back</button></div>
    ${permLine}${watchSection()}<div class="bbHead2">What he did</div>${items || '<div class="bbLine bbQuiet">Nothing yet.</div>'}${rest}`;
}
function render() {
  const out = $('butlerOut'); if (!out) return;
  if (ui.view === 'ledger') { out.innerHTML = ledgerView() + conflictView(); return; }
  let html = '';
  if (ui.checkIn) {
    const e = (data.calendar || []).find(x => x && x.id === ui.checkIn.id);
    html += e ? `<div class="bbCard" id="bbCheckIn">${checkInHTML(e, ui.checkIn.point, 'bbCi')}</div>`
              : `<div class="bbResult">That block is no longer on your calendar.</div>`;
  }
  if (ui.conflict) html += conflictView();
  else if (ui.card) {
    const r = ui.readings[ui.card.i];
    html += `<div class="bbCard"><div class="bbLine">${esc(r.summary)}</div>
      <div class="bbBtns"><button class="btn" id="bbDo" onclick="butlerChoose(${ui.card.i},'do')">Do it ⏎</button>
      ${r.kind in perms() ? `<button class="btn ghost" id="bbAlways" onclick="butlerChoose(${ui.card.i},'always')">Always do this for ${KIND_WORD[r.kind]}</button>` : ''}
      <button class="btn ghost" onclick="butlerCancel()">Cancel</button></div></div>`;
  } else if (ui.readings.length) {
    /* an "ask" with no model says what Enter will actually do: not a chat */
    const said = (r) => r.kind === 'ask' && noModel() ? 'That needs an AI to answer in words, and none is connected. Enter: what I can do without one' : r.summary;
    html += ui.readings.map((r, i) => `<div class="bbReading${i === ui.sel ? ' sel' : ''}" onclick="butlerChoose(${i})">${i === ui.sel ? '▸' : '&nbsp;'} ${esc(said(r))}</div>`).join('');
    if (ui.readings.length > 1) html += `<div class="bbMore">More than one way to read that — ↑ ↓ to choose, Enter to take it.</div>`;
  }
  if (ui.result) {
    if (ui.result.today) html += todayBlock();
    else if (ui.result.now) html += nowBlock();
    else if (ui.result.free) html += freeBlock(ui.result.date);
    else if (ui.result.week) html += weekBlock(ui.result.scope);
    else if (ui.result.noModel != null) html += noModelBlock(ui.result.noModel);
    else html += `<div class="bbResult${ui.result.bad ? ' bad' : ''}">${esc(ui.result.text)}${ui.result.undo ? ` <button class="btn ghost bbSmall" id="bbUndoLast" onclick="butlerUndo('${ui.result.undo}')">Undo</button>` : ''}${ui.result.answerUndo ? ` <button class="btn ghost bbSmall" id="bbCiUndo" onclick="watchUndoAnswer()">Undo</button>` : ''}</div>`;
  }
  if (!ui.readings.length && !ui.card && !ui.conflict && !(ui.result && (ui.result.today || ui.result.now || ui.result.free || ui.result.week || ui.result.noModel != null))) {
    html += nowBlock(true) + todayBlock();
    if (!ui.result) html += `<div class="bbTry"><span class="bbQuiet">Try:</span> ${TRY.map((t, i) => `<button class="bbEx" onclick="butlerTry(${i})">${esc(t)}</button>`).join(' ')}</div>`;
  }
  html += `<div class="bbFoot"><button class="btn ghost bbSmall" onclick="butlerShowLedger(true)">What Sebastian has done (${data.butlerLog.filter(e => e.revert && !e.undone).length})</button> <span class="bbQuiet">Esc closes · works with no AI at all</span></div>`;
  out.innerHTML = html;
}
function conflictView() {
  if (!ui.conflict) return '';
  const show = (x) => esc(x.title || x.text || '') + (x.start ? ' · ' + esc(x.start) : '') + (x.body ? ' — ' + esc(String(x.body).slice(0, 80)) : '') + (x.done ? ' (done)' : '');
  return `<div class="bbCard"><div class="bbLine"><b>You changed this since Sebastian made it.</b></div>
    <div class="bbLine bbQuiet">He made: ${show(ui.conflict.then)}</div>
    <div class="bbLine">Now: ${show(ui.conflict.now)}</div>
    <div class="bbBtns"><button class="btn ghost" id="bbKeep" onclick="butlerKeepMine()">Keep it</button>
    <button class="btn ghost" id="bbForce" onclick="butlerUndo('${ui.conflict.id}',true)">Remove it anyway</button></div></div>`;
}
