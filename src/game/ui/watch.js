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
   ================================================================ */
import { data, persist, todayKey, logActivity } from '../entities.js';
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
export function dismissButlerPing(){ document.getElementById('butlerPing').classList.remove('show'); }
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
  const e = (data.calendar || []).find(x => x && m && x.id === m.entryId);
  if (!e || e.reminded) return;                      // already rung (the sweep got there, or a repeat)
  Today.markReminded(e.id, Date.now());
  logActivity('Sebastian reminded you: "' + e.title + '" (' + e.start + ')' + (m.os ? ', as a Windows notification.' : '.'));
  showPing(e, !m.os);
  pushWatchSchedule();
}
/* You clicked the notification: a press. The Pavilion is already in front
   (the main process did that); open Sebastian's bar on the day. */
export function watchClicked() {
  dismissButlerPing();
  if (deps.openButlerBar) deps.openButlerBar();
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
/** deps: { blip, openDay, openButlerBar, onState } — filled once by overlays.js. */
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
