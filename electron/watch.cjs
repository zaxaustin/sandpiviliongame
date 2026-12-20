/* ================================================================
   SEBASTIAN KEEPS THE TIME — the main process half of slice C1
   (plans/HANDOFF-2026-12-21.md; plans/SEBASTIAN-AT-A-WORD.md slice 3).

   WHY HERE. The renderer's reminder sweep ran in the game loop, on
   requestAnimationFrame, and rAF STOPS when the window is minimized or
   hidden. So a reminder could not reach you while you were in another app,
   which is the only moment it matters. The main process is never throttled.

   WHAT IT KNOWS. Only the list the renderer hands it: the bells the visitor
   set on their own calendar (src/game/data/watch.js computes it). It reads
   nothing else. No other app, no window title, no site, no keystroke, no
   screen. "He asks; he doesn't watch."

   HOW IT KEEPS TIME. A tick every 15 s compares the WALL CLOCK with each
   item's time. Not one long setTimeout per item: a timer set at 23:00 for
   08:00 rides through a laptop's sleep on a clock that may not count the
   sleep. A comparison cannot drift. On resume it ticks at once.

   WHERE A TAP GOES. If the Pavilion is in front of you (visible, not
   minimized, focused), the renderer shows its own quiet card, exactly as
   before. Otherwise, a Windows notification. Either way the renderer is told
   (`watch-fired`), marks the entry rung, and logs it; clicking the
   notification brings the Pavilion forward and opens Sebastian's bar
   (`watch-clicked`), which is a press.

   SP_NOTIFY_LOG (tests only): append each notification as a JSON line to
   that file instead of showing it. A toast cannot be asserted any other
   honest way (test/live/watch.cjs).
   ================================================================ */
const { app, Notification, powerMonitor } = require('electron');
const fs = require('fs');
const path = require('path');

const TICK_MS = 15000;
const STALE_MS = 60 * 60 * 1000;   // the same hour data/watch.js and sweepReminders() keep
const MAX_ITEMS = 50;
const KINDS = new Set(['remind']);

let items = [];
let fired = new Set();     // ids rung in this run; pruned to what is still scheduled
let getWin = () => null;
let timer = null;
let lastFire = null;
const live = new Set();    // notifications must stay referenced, or a click is lost to GC

const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
function sanitize(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const x of list.slice(0, MAX_ITEMS)) {
    if (!x || typeof x.id !== 'string' || !KINDS.has(x.kind) || !Number.isFinite(x.at)) continue;
    out.push({ id: clip(x.id, 120), at: x.at, kind: x.kind, entryId: x.entryId,
      title: clip(x.title, 120), body: clip(x.body, 240) });
  }
  return out;
}

function supported() {
  if (process.env.SP_NOTIFY_LOG) return true;
  try { return Notification.isSupported(); } catch (e) { return false; }
}

function windowInFront(win) {
  return !!(win && !win.isDestroyed() && win.isVisible() && !win.isMinimized() && win.isFocused());
}

function send(channel, msg) {
  const win = getWin();
  if (win && !win.isDestroyed()) win.webContents.send(channel, msg);
}

/* The click IS a press: bring the Pavilion forward and let the renderer open
   the bar. Exported for the test, which cannot click a toast. */
function clicked(it) {
  const win = getWin();
  if (win && !win.isDestroyed()) {
    if (win.isMinimized()) win.restore();
    win.show(); win.focus();
  }
  send('watch-clicked', { id: it.id, entryId: it.entryId, kind: it.kind });
}

function notify(it) {
  if (process.env.SP_NOTIFY_LOG) {
    fs.appendFileSync(process.env.SP_NOTIFY_LOG, JSON.stringify({ t: Date.now(), id: it.id, entryId: it.entryId, title: it.title, body: it.body }) + '\n');
    return true;
  }
  if (!supported()) return false;
  const icon = path.join(__dirname, '..', 'build', 'icon.png');
  const n = new Notification({ title: it.title, body: it.body, icon: fs.existsSync(icon) ? icon : undefined });
  live.add(n);
  n.on('click', () => { live.delete(n); clicked(it); });
  n.on('close', () => live.delete(n));
  n.on('failed', () => live.delete(n));
  n.show();
  return true;
}

function fire(it) {
  const win = getWin();
  const front = windowInFront(win);
  const os = front ? false : notify(it);
  lastFire = { id: it.id, at: Date.now(), os, front };
  /* The renderer is told either way: in front, it shows its own card; behind,
     it marks the entry rung so nothing rings twice when you come back. */
  send('watch-fired', { id: it.id, entryId: it.entryId, kind: it.kind, os, front });
}

function tick() {
  const now = Date.now();
  for (const it of items) {
    if (fired.has(it.id) || it.at > now) continue;
    fired.add(it.id);
    if (now - it.at > STALE_MS) continue;   // long past: let it go quietly, as the sweep does
    fire(it);
  }
}

/** Replace the whole schedule. An empty list (notifications off, or quiet for
    today) clears it. Returns what a settings line needs to be honest. */
function schedule(list) {
  items = sanitize(list);
  const ids = new Set(items.map(i => i.id));
  fired = new Set([...fired].filter(id => ids.has(id)));
  tick();
  return state();
}

function state() {
  return { ok: true, count: items.length, supported: supported(),
    next: items.filter(i => !fired.has(i.id) && i.at > Date.now()).map(i => i.at).sort((a, b) => a - b)[0] || null,
    lastFire };
}

/** One registration, used by electron/main.cjs AND by test/live/watch.cjs,
    so the suite exercises this file and not a copy of it. */
function register(ipcMain, getWindow) {
  getWin = getWindow;
  ipcMain.handle('desktop-watch-schedule', (e, list) => schedule(list));
  ipcMain.handle('desktop-watch-state', () => state());
  /* powerMonitor cannot be touched before 'ready' (it throws), so the wake-up
     hooks attach then. A laptop opened at 08:05 rings the 08:00 bell at once
     rather than on the next tick. */
  app.whenReady().then(() => { powerMonitor.on('resume', tick); powerMonitor.on('unlock-screen', tick); });
  if (!timer) timer = setInterval(tick, TICK_MS);
}

module.exports = { register, schedule, state, tick, clicked, TICK_MS, STALE_MS };
