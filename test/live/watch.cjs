/* ================================================================
   A REMINDER REACHES YOU WITH THE PAVILION MINIMIZED — slice C1,
   the main-process half, in Electron, against the built app.

   Before this, the only clock was the game loop, which runs on
   requestAnimationFrame, and rAF STOPS when a window is minimized. So the
   bell could not reach the steward while they were on YouTube, which is
   the only moment it matters.

   This registers the REAL electron/watch.cjs (the same register() main.cjs
   calls), boots dist/ with the real preload, turns the notifications on in
   the save, minimizes the window, and waits for the bell.

   SP_NOTIFY_LOG makes the main process write each notification to a file
   instead of the screen: a toast cannot be asserted any other honest way,
   and a test must not pop real notifications on the steward's desktop.

   Isolated like the other Electron suites: userData in a temp directory,
   the container port pointed at nothing.

     npm run build:beta
     env -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/live/watch.cjs

   Takes about two minutes: it waits for real minutes to turn over.
   Broken on purpose (2026-12-20): with the renderer's hand-over removed,
   the minimized case fails.
   ================================================================ */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');

app.commandLine.appendSwitch('disable-gpu');
process.env.POSTGRES_PORT = '5433';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-watch-'));
app.setPath('userData', tmp);
const LOG = path.join(tmp, 'notify.log');
process.env.SP_NOTIFY_LOG = LOG;

const db = require('../../electron/db.cjs');
ipcMain.handle('desktop-db-status', async () => db.status());
ipcMain.handle('desktop-db-query', async (e, { name, params }) => db.query(name, params));
ipcMain.handle('desktop-db-write', async (e, { name, params }) => db.write(name, params));
ipcMain.handle('desktop-db-write-many', async (e, { name, rows }) => db.writeMany(name, rows));

let win = null;
const watch = require('../../electron/watch.cjs');
watch.register(ipcMain, () => win);

const R = [];
const check = (name, ok, detail) => { R.push([name, !!ok, detail]); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const pad = n => String(n).padStart(2, '0');
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const dk = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const logLines = () => { try { return fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch (e) { return []; } };

/* The next minute boundary at least 20 s away, and the one after it. */
const now = new Date();
const a = new Date(now); a.setSeconds(0, 0); a.setMinutes(a.getMinutes() + 1);
if (a - now < 20000) a.setMinutes(a.getMinutes() + 1);
const bTime = new Date(a); bTime.setMinutes(bTime.getMinutes() + 1);
const SAVE = { seenWelcome: true, aiConnections: [], settings: { carryForwardSparks: false, sebWatch: { notify: true, mutedUntil: '' } },
  calendar: [
    { id: 501, date: dk(a), start: hm(a), end: '', title: 'Stretch, minimized', note: '', remind: true },
    { id: 502, date: dk(bTime), start: hm(bTime), end: '', title: 'Water, in front', note: '', remind: true },
  ] };

app.whenReady().then(async () => {
  win = new BrowserWindow({ width: 1100, height: 800, show: false,
    webPreferences: { preload: path.join(__dirname, '..', '..', 'electron', 'preload.cjs'), contextIsolation: true, sandbox: false } });
  const page = path.join(__dirname, '..', '..', 'dist', 'index.html');
  const js = expr => win.webContents.executeJavaScript(expr);
  const errs = [];
  win.webContents.on('console-message', (...args) => {
    const ev = args[0]; const m = (ev && typeof ev === 'object' && ev.message) || args.find((x, i) => i > 0 && typeof x === 'string') || '';
    if (/error|not defined|undefined is not|before initialization/i.test(m) && !/\[chat\]/.test(m)) errs.push(m);
  });
  try {
    await win.loadFile(page);
    await js(`localStorage.setItem('sandPavilionSave.v2', ${JSON.stringify(JSON.stringify(SAVE))}); true`);
    await win.loadFile(page);
    await wait(900);
    await js(`(function(){var b=[...document.querySelectorAll('button')].find(x=>/Enter the Grounds/i.test(x.textContent)); if(b) b.click();})()`);
    await wait(2500);   // the first hand-over waits 1.5 s

    const st0 = watch.state();
    check('the clock was handed the two bells you set', st0.count === 2, JSON.stringify(st0));
    check('…and this machine accepts notifications (the log stands in for the toast)', st0.supported === true);

    /* ---- THE CASE THIS SLICE EXISTS FOR: the window minimized ---- */
    win.show(); await wait(300); win.minimize(); await wait(500);
    check('the window really is minimized (or this tests nothing)', win.isMinimized());
    let line = null;
    for (let i = 0; i < 120 && !line; i++) { await wait(1000); line = logLines().find(l => l.entryId === 501); }
    check('A REMINDER REACHED YOU WITH THE PAVILION MINIMIZED', !!line, line ? `${line.title} · ${line.body}` : 'no notification within 2 minutes');
    check('…late by no more than a tick', line && line.t - a.getTime() < watch.TICK_MS + 3000, line ? ((line.t - a.getTime()) / 1000).toFixed(1) + ' s after the minute' : '');
    check('…naming the entry and its time', line && /Stretch, minimized/.test(line.title) && line.body.startsWith(hm(a)));
    const lf = watch.state().lastFire;
    check('it went out as a notification because the Pavilion was not in front', lf && lf.os === true && lf.front === false, JSON.stringify(lf));
    await wait(800);
    const saved = JSON.parse(await js(`localStorage.getItem('sandPavilionSave.v2')`));
    check('the minimized renderer still marked it rung (nothing rings twice)', !!saved.calendar.find(e => e.id === 501).reminded);
    check('…and the card is waiting for you', await js(`document.getElementById('butlerPing').classList.contains('show')`));
    check('the log says it went out as a Windows notification', JSON.stringify(saved.activityLog || []).includes('Windows notification'));

    /* ---- clicking it: a press, so the Pavilion comes forward and the bar opens ---- */
    watch.clicked({ id: line ? line.id : 'x', entryId: 501, kind: 'remind' });
    await wait(600);
    check('clicking it brings the Pavilion back', !win.isMinimized() && win.isVisible());
    check('…and opens Sebastian\'s bar', await js(`document.getElementById('butlerBar').classList.contains('show')`));
    check('…and the card is put away (you have seen it)', !(await js(`document.getElementById('butlerPing').classList.contains('show')`)));
    await js(`window.closeButlerBar(); true`);

    /* ---- in front: the card, not a toast. Windows decides focus, not this
       suite: a background process may not keep it. So focus is re-asked every
       second until the bell rings, and the check is that the DECISION matched
       the window's real state at that moment. The in-front path is asserted
       only when focus truly held; otherwise it says SKIPPED, never PASS. ---- */
    win.setAlwaysOnTop(true);
    const before = logLines().length;
    let fired = null;
    for (let i = 0; i < 120 && !fired; i++) {
      win.focus(); await wait(1000);
      const f = watch.state().lastFire; if (f && /:502:/.test(f.id)) fired = f;
    }
    win.setAlwaysOnTop(false);
    check('the second bell rang', !!fired, JSON.stringify(fired));
    if (fired && fired.front) {
      check('in front of you, the bell is the in-app card, not a notification', fired.os === false && logLines().length === before);
      check('…the card shows it', /Water, in front/.test(await js(`document.getElementById('butlerPingText').innerText`)));
    } else if (fired) {
      console.log('  --   SKIPPED the in-front case: Windows gave focus elsewhere when the bell rang. Not a pass.');
      check('…and since the Pavilion was NOT in front, it went out as a notification (the decision matched)', fired.os === true && logLines().length === before + 1);
    }

    /* ---- turned off: the clock is emptied ---- */
    await js(`window.butlerSetNotify(false); true`); await wait(500);
    check('"Only inside the Pavilion" empties the clock', watch.state().count === 0, JSON.stringify(watch.state()));
    check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  } catch (e) {
    check('the suite ran to the end', false, e.stack || String(e));
  }
  let bad = 0;
  for (const [n, ok, d] of R) { console.log((ok ? '  PASS  ' : '  FAIL  ') + n + (d ? '  — ' + d : '')); if (!ok) bad++; }
  console.log(bad ? `\n✗ ${bad} failed` : '\n✓ a reminder reaches you with the Pavilion minimized, and clicking it brings you back');
  try { await db.close && db.close(); } catch (e) {}
  app.exit(bad ? 1 : 0);
});
