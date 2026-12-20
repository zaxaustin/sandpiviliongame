/* ================================================================
   [SEBASTIAN KEEPS WATCH] the renderer half of slice C1
   (plans/HANDOFF-2026-12-21.md; plans/SEBASTIAN-AT-A-WORD.md slice 3).

   Two ways a bell you set reaches you:
     · IN THE PAVILION: sweepReminders(), a clock comparison swept from the
       game loop, rings a quiet card by the pocket phone. This is how it has
       always worked, and on the web build it is the only way.
     · OUTSIDE IT (desktop app, opt-in, `settings.sebWatch.notify`): the main
       process keeps the time (electron/watch.cjs) and raises a Windows
       notification when the Pavilion is not in front of you. The game loop
       stops when the window is minimized; the main process does not.

   One decider for "when": while the desktop clock is on, the sweep does not
   ring a bell the clock will ring, so nothing rings twice. It still lets
   long-past bells pass quietly, as it always has.

   HE ASKS; HE DOESN'T WATCH (DESIGN-PRINCIPLES objective 1). What crosses to
   the main process is the bells you set, and nothing else. Off until you turn
   it on, one press quiets him for the day, and a bell never MOVES you: a
   notification that fires shows a card and writes the bookkeeping; only
   clicking it (a press) opens anything. npm test guard D holds that.

   Moved here from ui/overlays.js (the sweep and the ping) on 2026-12-20, the
   ui/daily-tasks.js seam: initWatch() is filled once by overlays.js, and
   nothing imports backwards.

   🎯 CHECK-INS (slice C2). A block you marked "keep me on it" is asked about
   at its start, halfway and end (data/watch.js decides which, and only the
   latest due one). The question is the same card; the answers are presses
   (Still on it · Back to it · Change the plan · Quiet for today, and at the
   end Kept it · Partly · Not today), kept on the entry by
   Today.recordCheckIn with an Undo. An answer is a fact about the day and
   never a grade. Asking never moves you; only "Change the plan", pressed,
   opens Sebastian's bar.
   ================================================================ */
import { data, persist, todayKey, logActivity, state } from '../entities.js';
import { PLACES, PLACE_KEYS } from '../data/places.js';
import { esc } from './dom.js';
import * as Today from '../systems/today/index.js';

let deps = {};
const blip = (f, v) => { if (deps.blip) deps.blip(f, v); };
const calSelectDay = (k) => { if (deps.openDay) deps.openDay(k); };

/* ---- the setting ------------------------------------------------------------ */
const bridge = () => (typeof window !== 'undefined' && window.desktopBridge && window.desktopBridge.watchSchedule) ? window.desktopBridge : null;
export function watchSettings() {
  data.settings.sebWatch = Today.cleanWatch(data.settings.sebWatch);
  return data.settings.sebWatch;
}
/** True when the desktop clock is the one ringing the bells. */
export function watchActive() { return !!bridge() && watchSettings().notify; }
export function watchAvailable() { return !!bridge(); }
let lastState = null;
export function watchState() { return lastState; }

/* ----- Sebastian's reminder service — the butler taps you on the shoulder.
   Fires ONLY for reminders the visitor set themselves (the 🔔 on a calendar
   event), so it's opt-in by construction; it's a clock comparison, never an
   AI call, so the no-background-polling rule stands untouched; and it's a
   small dismissible card by the pocket phone, never a popup that blocks
   anything. Swept from main.js's existing frame loop (~every 20s), one
   reminder at a time; a reminder more than an hour stale (the Pavilion
   wasn't open) is marked quietly instead of ambushing the visitor late. */
const BUTLER_PING_LINES=[
  'Begging your pardon — this stands ready:',
  'As requested, the hour has arrived:',
  'A gentle word, as you asked:',
  'The time you set is upon us:',
];
/* The card itself. `chime` is false when the bell already went out as a
   Windows notification: the card then waits for you, silently. */
function showPing(e, chime){
  const line=BUTLER_PING_LINES[Math.floor(Math.random()*BUTLER_PING_LINES.length)];
  document.getElementById('butlerPingText').innerHTML=`${esc(line)}<br><b style="color:#f5e9d4">${esc(e.title)}</b> · ${esc(e.start)}`;
  document.getElementById('butlerPing').classList.add('show');
  if(chime){ blip(880,.07); setTimeout(()=>blip(660,.09),140); } // a two-note chime, not an alarm
}
let lastReminderSweep=0;
export function sweepReminders(){
  const nowMs=Date.now();
  if(nowMs-lastReminderSweep<20000) return;
  lastReminderSweep=nowMs;
  if(document.getElementById('butlerPing').classList.contains('show')) return; // one shoulder-tap at a time
  const today=todayKey(), d=new Date();
  const nowMin=d.getHours()*60+d.getMinutes();
  const clockRings=watchActive();                         // the desktop clock rings it, in front or not
  const quiet=Today.isMuted(watchSettings(), today);       // "Quiet for today": let it pass
  for(const e of (data.calendar||[])){
    if(e && e.watch && e.date===today && Today.canWatch(e)){
      /* 🎯 a check-in: the latest due point rings, the ones it superseded are
         let go, all through data/watch.js so the clock agrees. */
      const { ring, letGo }=Today.checkInDue(e, { now:new Date() });
      if(letGo.length) Today.markRung(e.id, letGo, nowMs);
      if(!ring) continue;
      if(clockRings && !quiet) continue;                    // the clock's to ask; watchFired marks it
      Today.markRung(e.id, [ring.point], nowMs);
      if(quiet) continue;
      showCheckIn(e, ring.point, true);
      logActivity('Sebastian checked in on "'+e.title+'" ('+ring.time+').');
      return;
    }
    if(!e.remind || e.reminded || e.date!==today || !e.start) continue;
    const [sh,sm]=e.start.split(':').map(Number);
    const evMin=sh*60+(sm||0);
    if(nowMin<evMin) continue;
    const stale=nowMin-evMin>60; // the Pavilion wasn't open; let it pass quietly
    if(clockRings && !stale && !quiet) continue;            // the clock's to ring, not ours: nothing rings twice
    Today.markReminded(e.id, nowMs);
    if(stale || quiet) continue;
    showPing(e, true);
    logActivity('Sebastian reminded you: "'+e.title+'" ('+e.start+').');
    return;
  }
}
export function dismissButlerPing(){ const el=document.getElementById('butlerPing'); el.classList.remove('show'); el.classList.remove('checkIn'); }
export function butlerPingGo(){ dismissButlerPing(); calSelectDay(todayKey()); }

/* ---- the schedule, handed to the desktop clock ---------------------------------
   The WHOLE list each time; the main process replaces what it held. Sent on
   start, every 30 s, when the window loses focus or is hidden (you are about
   to be elsewhere), and at once after a switch is pressed. Only when it has
   changed. Writes nothing, opens nothing: a clock comparison over your own
   bells, the sweepReminders shape (CLAUDE.md rule 9, what this permits). */
let lastPushed = null;
export function pushWatchSchedule(force) {
  const b = bridge(); if (!b) return;
  const w = watchSettings();
  const items = (w.notify && !Today.isMuted(w, todayKey())) ? Today.dueSoon(data.calendar || [], { now: new Date() }) : [];
  const key = JSON.stringify(items);
  if (!force && key === lastPushed) return;
  lastPushed = key;
  Promise.resolve(b.watchSchedule(items)).then((r) => { lastState = r || null; if (deps.onState) deps.onState(); })
    .catch((err) => { lastState = { ok: false, error: String(err && err.message || err) }; lastPushed = null; if (deps.onState) deps.onState(); });
}

/* A bell rang in the main process. NOT A PRESS: it may show a card and write
   the bookkeeping, and it must never move you (npm test guard D). */
export function watchFired(m) {
  const point = m && Today.POINT_OF_KIND[m.kind];
  if (point) {
    const c = findEntry(m.entryId);
    if (!c || (c.rung && c.rung[point])) return;     // already asked (the sweep got there, or a repeat)
    Today.markRung(c.id, [point], Date.now());
    logActivity('Sebastian checked in on "' + c.title + '"' + (m.os ? ', as a Windows notification.' : '.'));
    showCheckIn(c, point, !m.os);
    pushWatchSchedule();
    return;
  }
  const e = (data.calendar || []).find(x => x && m && x.id === m.entryId);
  if (!e || e.reminded) return;                      // already rung (the sweep got there, or a repeat)
  Today.markReminded(e.id, Date.now());
  logActivity('Sebastian reminded you: "' + e.title + '" (' + e.start + ')' + (m.os ? ', as a Windows notification.' : '.'));
  showPing(e, !m.os);
  pushWatchSchedule();
}
/* You clicked the notification: a press. The Pavilion is already in front
   (the main process did that); open Sebastian's bar on the day. */
export function watchClicked(m) {
  dismissButlerPing();
  const point = m && Today.POINT_OF_KIND[m.kind];
  if (point && findEntry(m.entryId) && deps.showCheckInInBar) { deps.showCheckInInBar(m.entryId, point); return; }
  if (deps.openButlerBar) deps.openButlerBar();
}

/* ---- 🎯 the check-in itself (slice C2) ------------------------------------------- */
const findEntry = (id) => (data.calendar || []).find(x => x && x.id === id) || null;
const CHECKIN_LINES = {
  start: 'You asked me to keep you on this. It starts now:',
  mid: 'Halfway. Still on it?',
  end: 'The time is up. How did it go?',
};
const ANSWER_WORDS = { on: 'on it', back: 'back to it', change: 'changing the plan' };

/** The question and its answers, for the card ('ci') or the bar ('bbCi'). */
export function checkInHTML(e, point, prefix) {
  const px = prefix || 'ci';
  const b = (answer, label, id) => `<button class="btn ghost" id="${px}${id}" onclick="watchAnswer(${e.id},'${point}','${answer}');event.stopPropagation()">${label}</button>`;
  const btns = point === 'end'
    ? b('kept', 'Kept it', 'Kept') + b('partly', 'Partly', 'Partly') + b('not', 'Not today', 'Not')
    : (point === 'mid' ? b('on', 'Still on it', 'On') + b('back', 'Back to it', 'Back') : b('on', 'On it', 'On'))
      + b('change', 'Change the plan', 'Change')
      + `<button class="btn ghost" id="${px}Quiet" onclick="watchQuietFromCard();event.stopPropagation()">Quiet for today</button>`;
  return `${esc(CHECKIN_LINES[point] || '')}<br><b style="color:#f5e9d4">🎯 ${esc(e.title)}</b> · ${esc(e.start)}–${esc(e.end)}
    <div class="ciRow">${btns}</div>`;
}
function showCheckIn(e, point, chime) {
  const el = document.getElementById('butlerPing');
  document.getElementById('butlerPingText').innerHTML = checkInHTML(e, point, 'ci');
  el.classList.add('checkIn'); el.classList.add('show');
  if (chime) { blip(660, .07); setTimeout(() => blip(880, .07), 140); }
}
/* Where the answer is said: the bar if it is showing the question, the card
   otherwise. Both offer the Undo. */
function sayAnswered(text) {
  if (deps.barSay && deps.barSay(text, { undo: !!lastAnswer })) return;
  const el = document.getElementById('butlerPing');
  document.getElementById('butlerPingText').innerHTML = `<span class="ciAnswered">${esc(text)}</span>`
    + (lastAnswer ? `<div class="ciRow"><button class="btn ghost" id="ciUndo" onclick="watchUndoAnswer();event.stopPropagation()">Undo</button></div>` : '');
  el.classList.add('show');
}

let lastAnswer = null;   // { revert, id, point } — the one answer an Undo can take back
/* YOUR ANSWER: a press, kept on the entry as a fact about the day. */
export function watchAnswer(id, point, answer) {
  const e = findEntry(id);
  if (!e) { lastAnswer = null; sayAnswered('That block is no longer on your calendar. Nothing was written.'); return; }
  /* Answered from the calendar or the bar counts as asked. Marked FIRST: the
     answer's undo compares the entry with the snapshot taken as it was kept,
     so any write after it would make every Undo read as "changed since". */
  Today.markRung(id, [point], Date.now());
  const r = Today.recordCheckIn(id, { point, answer, at: Date.now() });
  if (!r.ok) { lastAnswer = null; sayAnswered('That answer could not be kept (' + r.why + '). Nothing was written.'); return; }
  lastAnswer = { revert: r.revert, id, point };
  const words = point === 'end' ? Today.KEPT_WORDS[answer] : ANSWER_WORDS[answer];
  logActivity('You told Sebastian about "' + e.title + '": ' + words + '.');
  pushWatchSchedule(true);
  if (deps.onAnswered) deps.onAnswered(e);
  if (answer === 'change') {
    /* The one answer that opens something, and it is a press: the bar, with
       the block named, so the new time is a few words away. */
    dismissButlerPing();
    if (deps.changePlan) deps.changePlan(e.title);
    return;
  }
  sayAnswered(point === 'end'
    ? 'Noted, as a fact about the day: ' + words + '.'
    : (answer === 'back' ? 'Good. Back to it, until ' + e.end + '.' : 'Good. Until ' + e.end + '.'));
}
export function watchUndoAnswer() {
  const a = lastAnswer; lastAnswer = null;
  if (!a) return;
  const r = Today.revert(a.revert);
  const e = findEntry(a.id);
  if (r.conflict) { sayAnswered('You changed that block since, so nothing was undone.'); return; }
  logActivity('Took back an answer to Sebastian' + (e ? ' about "' + e.title + '"' : '') + '.');
  pushWatchSchedule(true);
  if (deps.onAnswered && e) deps.onAnswered(e);
  if (e && deps.barSay && deps.barShowing && deps.barShowing()) { deps.showCheckInInBar(e.id, a.point); return; }
  if (e) showCheckIn(e, a.point, false); else dismissButlerPing();
}
export function watchQuietFromCard() {
  setWatchQuiet(true);
  lastAnswer = null;
  const el = document.getElementById('butlerPing');
  document.getElementById('butlerPingText').innerHTML = `<span class="ciAnswered">Quiet for the rest of today. Nothing more from me until tomorrow.</span>
    <div class="ciRow"><button class="btn ghost" id="ciQuietUndo" onclick="watchQuietUndo();event.stopPropagation()">Ring again today</button></div>`;
  el.classList.add('show');
  if (deps.barSay) deps.barSay('Quiet for the rest of today. Nothing more from me until tomorrow.', {});
}
export function watchQuietUndo() { setWatchQuiet(false); dismissButlerPing(); }

/* ---- 🎯 on the calendar's day ----------------------------------------------------- */
export function toggleEventWatch(id) {
  const e = findEntry(id); if (!e) return;
  const r = Today.setWatch(id, !e.watch);
  if (!r.ok) return;                               // the button is only drawn where it can work
  logActivity(e.watch ? 'Asked Sebastian to keep you on "' + e.title + '" (' + e.start + '–' + e.end + ').'
                      : 'Sebastian will no longer check in on "' + e.title + '".');
  pushWatchSchedule(true);
  if (deps.openDay) deps.openDay(e.date);
}
/** The 🎯 switch for an entry, or '' where it cannot apply (no end). */
export function watchDayButton(e) {
  if (!Today.canWatch(e)) return '';
  return `<button class="btn ghost" id="calWatch-${e.id}" onclick="toggleEventWatch(${e.id})">${e.watch ? '🎯 Stop checking in' : '🎯 Keep me on it'}</button>`;
}
/** What a 🎯 block will ask, what you answered, and — once it is over and
    unanswered — the three answers, right there. */
export function watchDayLine(e) {
  if (!e || !e.watch || !Today.canWatch(e)) return '';
  const pts = Today.checkInPoints(e);
  const times = pts.map(p => p.time);
  const when = times.length === 3 ? times[0] + ', ' + times[1] + ' and ' + times[2] : times.join(' and ');
  const over = pts.length && pts[pts.length - 1].at <= Date.now();
  const said = e.kept ? ` You said: <b>${esc(Today.KEPT_WORDS[e.kept] || e.kept)}</b>.` : '';
  const ask = over && !e.kept
    ? `<div class="ciRow">How did it go? ${['kept', 'partly', 'not'].map(a =>
        `<button class="btn ghost" id="calKept-${e.id}-${a}" onclick="watchAnswer(${e.id},'end','${a}')">${esc(Today.KEPT_WORDS[a][0].toUpperCase() + Today.KEPT_WORDS[a].slice(1))}</button>`).join('')}</div>` : '';
  return `<div class="s" style="margin-top:6px;color:#e8c27a">🎯 Sebastian checks in at ${esc(when)}.${said}</div>${whereLine(e)}${ask}`;
}

/* ---- 📍 where its work happens, and drift (slice C2b) ------------------------------
   Shown only on a 🎯 block: that is the only place it does anything. One
   choice changes it (a press); the guess is labelled as a guess. */
const placeName = (k) => PLACES[k].icon + ' ' + PLACES[k].label;
function whereLine(e) {
  const w = Today.whereOf(e, PLACES);
  const guess = Today.guessWhere(e.title, PLACES);
  const opt = (v, label, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(label)}</option>`;
  const opts = [
    ...(w.how === 'gone' ? [opt(w.was, 'A room that is no longer in the Pavilion (' + w.was + ')', true)] : []),
    opt('__guess', guess ? placeName(guess) + ' (my guess, from the title)' : 'No room (nothing in the title says one)', w.how === 'guess' || w.how === 'none'),
    opt('', 'Anywhere: do not mention where I am', w.how === 'anywhere'),
    ...PLACE_KEYS.filter(k => PLACES[k].ov).map(k => opt(k, placeName(k), w.how === 'set' && w.key === k)),
  ].join('');
  const says = w.key
    ? `If you are somewhere else in the Pavilion for ${Today.DRIFT_MIN} minutes during it, the line at the top says so, with Back to it.`
    : 'He will not mention where you are during it.';
  return `<div class="s" style="margin-top:4px">📍 <select id="calWhere-${e.id}" onchange="setEventWhere(${e.id},this.value)" style="width:auto;max-width:100%">${opts}</select>
    <span style="color:#9c8b74"> ${esc(says)}</span></div>`;
}
/** YOUR CHOICE of room for a 🎯 block: a place, '' for anywhere, '__guess' to
    go back to the guess from the title. */
export function setEventWhere(id, value) {
  const e = findEntry(id); if (!e) return;
  const where = value === '__guess' ? null : String(value);
  if (where && !PLACES[where]) return;                      // only what the list offered
  const r = Today.setWhere(id, where);
  if (!r.ok || r.already) return;
  const w = Today.whereOf(e, PLACES);
  logActivity(w.key ? 'Sebastian will look for you at ' + PLACES[w.key].label + ' during "' + e.title + '".'
                    : 'Sebastian will not mention where you are during "' + e.title + '".');
  away = null;
  if (deps.openDay) deps.openDay(e.date);
}

/* DRIFT, the only kind he can see: inside the Pavilion, during a 🎯 block
   that names a room, you have had another room open for DRIFT_MIN minutes.
   He reads WHICH panel is open (places.js `ov`) or which room you stand in,
   never what is in it. `away` lives in memory only: never saved, never sent,
   gone on reload. Unsure (the menu, his own calendar, his bar, a dialog, the
   title screen) holds the clock where it is rather than guessing. */
const NEUTRAL_OV = new Set(['menuOv', 'calendarOv']);   // deciding the day is not leaving it
let away = null;                                         // { id, where, since }
function hereNow(key) {
  const p = PLACES[key];
  const title = document.getElementById('title');
  if (!p || (title && title.style.display !== 'none' && getComputedStyle(title).display !== 'none')) return 'unknown';
  const bar = document.getElementById('butlerBar');
  if (bar && bar.classList.contains('show')) return 'unknown';
  const open = [...document.querySelectorAll('.overlay.open')].map(o => o.id);
  const real = open.filter(id => !NEUTRAL_OV.has(id));
  const mine = [p.ov, ...(p.alsoAt || [])].filter(Boolean);
  if (real.length) return real.some(id => mine.includes(id)) ? 'at' : 'away';
  if (open.length) return 'unknown';
  const dlg = document.getElementById('dialog');
  if (dlg && dlg.style.display === 'block') return 'unknown';
  return state.scene === p.scene ? 'at' : 'away';
}
/** { entry, key, label } when you have been away from a 🎯 block's room for
    DRIFT_MIN minutes, else null. Called by the now strip; writes nothing. */
export function driftNow() {
  if (Today.isMuted(watchSettings(), todayKey())) { away = null; return null; }
  const cur = Today.now().current;
  if (!cur || !cur.watch || !Today.canWatch(cur)) { away = null; return null; }
  const w = Today.whereOf(cur, PLACES);
  if (!w.key) { away = null; return null; }               // no room for it: nothing to drift from
  const here = hereNow(w.key);
  if (here === 'at') { away = null; return null; }
  if (here === 'unknown') return null;
  const t = Date.now();
  if (!away || away.id !== cur.id || away.where !== w.key) away = { id: cur.id, where: w.key, since: t };
  if (t - away.since < Today.DRIFT_MIN * 60000) return null;
  return { entry: cur, key: w.key, label: PLACES[w.key].label };
}

/* ---- the switches (pressed from "What Sebastian has done") ------------------ */
export function setWatchNotify(on) {
  const w = watchSettings(); w.notify = !!on; persist();
  logActivity(on ? 'Sebastian may now reach you outside the Pavilion, for the reminders you set.'
                 : 'Sebastian rings your reminders only inside the Pavilion again.');
  pushWatchSchedule(true);
}
export function setWatchQuiet(on) {
  const w = watchSettings(); w.mutedUntil = on ? todayKey() : ''; persist();
  logActivity(on ? 'Sebastian is quiet for the rest of today.' : 'Sebastian may ring your reminders again today.');
  pushWatchSchedule(true);
}

/* The section of "What Sebastian has done" that says how he reaches you.
   Every line is a switch you press; absent on the web, never degraded. */
export function watchSection() {
  if (!watchAvailable()) {
    return `<div class="bbHead2">How he reaches you</div>
      <div class="bbLine bbQuiet">Your reminders ring here while the Pavilion is open. Reaching you outside it, as a Windows notification, is the desktop app's.</div>`;
  }
  const w = watchSettings(), muted = Today.isMuted(w, todayKey());
  const st = lastState;
  const trouble = w.notify && st && (st.ok === false || st.supported === false)
    ? `<div class="bbLine bad">Windows did not accept a notification from the Pavilion${st.error ? ' (' + esc(st.error) + ')' : ''}. Check Settings → System → Notifications.</div>` : '';
  const head = `<div class="bbHead2">How he reaches you</div>`;
  if (!w.notify) {
    return head + `<div class="bbLine">🔕 Your reminders ring only while the Pavilion is in front of you.
        <button class="btn ghost bbSmall" id="bbWatchOn" onclick="butlerSetNotify(true)">Let them reach me outside the Pavilion</button></div>
      <div class="bbMore">A Windows notification, for the bells you set yourself and nothing else. He never looks at other apps, sites or your screen.</div>`;
  }
  return head + `<div class="bbLine">🔔 Your reminders reach you as Windows notifications, even with the Pavilion minimized.
        <button class="btn ghost bbSmall" id="bbWatchOff" onclick="butlerSetNotify(false)">Only inside the Pavilion</button></div>
      <div class="bbLine">${muted
        ? `🌙 Quiet for the rest of today. <button class="btn ghost bbSmall" id="bbQuietOff" onclick="butlerQuiet(false)">Ring again today</button>`
        : `<button class="btn ghost bbSmall" id="bbQuietOn" onclick="butlerQuiet(true)">Quiet for today</button>`}</div>
      ${trouble}<div class="bbMore">If Windows' Do not disturb is on, Windows holds them until it ends.</div>`;
}

/* ---- wiring ------------------------------------------------------------------ */
let wired = false;
/** deps: { blip, openDay, openButlerBar, onState, showCheckInInBar, barSay,
    barShowing, changePlan, onAnswered } — filled once by overlays.js. */
export function initWatch(d) {
  deps = d || {};
  if (wired || typeof window === 'undefined') return;
  wired = true;
  const b = bridge();
  if (!b) return;
  if (b.onWatchFired) b.onWatchFired(watchFired);
  if (b.onWatchClicked) b.onWatchClicked(watchClicked);
  /* `data` is still being built while overlays.js wires this (the two import
     each other), so the first push waits for the page to finish loading. */
  setTimeout(() => pushWatchSchedule(true), 1500);
  setInterval(() => pushWatchSchedule(), 30000);
  window.addEventListener('blur', () => pushWatchSchedule());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pushWatchSchedule(); });
}
