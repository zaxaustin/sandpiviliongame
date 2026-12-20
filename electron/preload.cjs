/* Exposes one narrow bridge into the main process — window.desktopBridge
   — instead of turning on nodeIntegration. src/game/ai/provider.js checks
   for this and routes local-AI requests through it when present, falling
   back to a plain fetch() when it's not (i.e. the ordinary browser build). */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopBridge', {
  isDesktop: true,
  fetchJSON: (url, opts={}) => ipcRenderer.invoke('desktop-fetch', {
    url,
    method: opts.method || 'GET',
    headers: opts.headers || {},
    body: opts.body,
    timeoutMs: opts.signalMs,
  }),
  // BETA-TESTING-FEEDBACK.md #12 — a real native "Save As" dialog for
  // Export Save, instead of always dropping into Downloads unasked.
  saveFile: (defaultName, content) => ipcRenderer.invoke('desktop-save-file', { defaultName, content }),
  // Personal-Library text storage (BETA-BUILD-PLAN.md §5A) — a shelved
  // personal book's full text lives as a plain file in the app's own data
  // folder, not in the save and not in any container. Read back on demand
  // by the Reader's openFullText().
  /* Real bytes on disk plus free space, for the visitor-set shelf limit — a
     limit chosen against a guess is not an informed one. Read-only. */
  libraryUsage: () => ipcRenderer.invoke('desktop-library-usage'),
  libraryWrite: (name, content) => ipcRenderer.invoke('desktop-library-write', { name, content }),
  libraryRead: (name) => ipcRenderer.invoke('desktop-library-read', { name }),
  libraryDelete: (name) => ipcRenderer.invoke('desktop-library-delete', { name }),
  /* THE COURSE FOLDER — a real directory per course under userData/courses,
     in plain Markdown anything can open. Asked for 2026-08-15: "hold all these
     files together... a course folder that people can access in the back end."
     `sub` is only ever '' | 'work' | 'handouts', and both slug and name go
     through a slug-safe pattern in main.cjs — see courseTarget(). */
  courseWrite: (slug, sub, name, content) => ipcRenderer.invoke('desktop-course-write', { slug, sub, name, content }),
  courseRead: (slug, sub, name) => ipcRenderer.invoke('desktop-course-read', { slug, sub, name }),
  courseList: (slug) => ipcRenderer.invoke('desktop-course-list', { slug }),
  courseFolder: (slug) => ipcRenderer.invoke('desktop-course-folder', { slug }),
  /* Opens it in Explorer/Finder. A folder you are told about but cannot reach
     is the same dead end as a button that does nothing. */
  courseReveal: (slug) => ipcRenderer.invoke('desktop-course-reveal', { slug }),
  // Personal-Library text in the local Docker MinIO (the 100 GB space) —
  // SELF-HOSTED-STACK-PLAN.md. Preferred over libraryWrite when Docker/MinIO is
  // available; returns {ok,bucket,key} so the catalog stores a storage pointer
  // and the Reader loads it over plain HTTP, same as the certified texts.
  minioWrite: (name, content) => ipcRenderer.invoke('desktop-minio-write', { name, content }),
  minioDelete: (key) => ipcRenderer.invoke('desktop-minio-delete', { key }),
  // What this machine actually is — total RAM, cores, platform. The browser
  // can only guess (navigator.deviceMemory is capped at 8 GB and rounds), and
  // the guess is worst exactly where it matters: a laptop. Beta testers were
  // being asked "is your computer up to this?" and had no way to know
  // (2026-07-28), so the app answers it for them instead.
  machineInfo: () => ipcRenderer.invoke('desktop-machine-info'),
  // Live-streaming variant of fetchJSON, so the desktop app can stream a
  // local model's reply/reasoning instead of buffering the whole response
  // (BETA-TESTING-FEEDBACK.md #35 — "the thought slips away"). onChunk is
  // called with { chunk } for each piece of the body as it arrives; the
  // returned promise resolves { ok, status } when the stream ends. Each call
  // gets its own channel id so concurrent streams can't cross wires.
  fetchStream: (url, opts, onChunk) => {
    const id = 'strm-' + Date.now() + '-' + Math.random().toString(36).slice(2);
    const channel = 'desktop-fetch-stream:' + id;
    const listener = (_e, msg) => { try{ onChunk(msg); }catch(e){ /* ignore a bad consumer */ } };
    ipcRenderer.on(channel, listener);
    return ipcRenderer.invoke('desktop-fetch-stream-start', {
      id, url, method: opts.method || 'POST', headers: opts.headers || {}, body: opts.body, timeoutMs: opts.signalMs,
    }).finally(() => ipcRenderer.removeListener(channel, listener));
  },
  /* The database — the KNOWLEDGE half of the backend (MinIO keeps the text).
     A browser cannot speak Postgres's binary protocol, so the main process
     holds the connection and the renderer asks by NAME: dbQuery('unshelved',
     [20, 0]), never a string of SQL. See electron/db.cjs for every statement
     that exists.

     THE RENDERER CANNOT TELL WHICH HOME IT IS TALKING TO, and must not try.
     Docker Postgres when the container is up, the built-in database
     otherwise — same SQL, same schema, same files. Only dbStatus() names it,
     and only so a person can be told.

     THEY ALL STILL RETURN null WHEN THERE IS NO DATABASE — not an error, not
     a hang. The web build has none of this and must keep working. */
  dbStatus: () => ipcRenderer.invoke('desktop-db-status'),
  dbQuery: (name, params) => ipcRenderer.invoke('desktop-db-query', { name, params }),
  dbWrite: (name, params) => ipcRenderer.invoke('desktop-db-write', { name, params }),
  dbWriteMany: (name, rows) => ipcRenderer.invoke('desktop-db-write-many', { name, rows }),
  dbReconnect: () => ipcRenderer.invoke('desktop-db-reconnect'),

  /* ----- THE NEURAL VOICE, opt-in and desktop-only.

     The web build has none of these, and `tts.js` tests for
     `kokoroStart` before it will select the engine at all — so a browser
     tab silently stays on Web Speech rather than discovering halfway
     through a chapter that half a bridge is missing.

     `kokoroNext` hands back one sentence of 16-bit PCM. Int16 rather than
     Float32 halves what crosses the bridge for no audible difference. */
  kokoroState: () => ipcRenderer.invoke('desktop-kokoro-state'),
  kokoroInstall: () => ipcRenderer.invoke('desktop-kokoro-install'),
  kokoroRemove: () => ipcRenderer.invoke('desktop-kokoro-remove'),
  kokoroStart: (text, voice) => ipcRenderer.invoke('desktop-kokoro-start', { text, voice }),
  kokoroNext: (jobId) => ipcRenderer.invoke('desktop-kokoro-next', { jobId }),
  kokoroStop: (jobId) => ipcRenderer.invoke('desktop-kokoro-stop', { jobId }),
  /* One press, one sentence, a real number — whether THIS machine can keep
     up. Everything else about the voice was measured on one fast desktop. */
  kokoroBench: () => ipcRenderer.invoke('desktop-kokoro-bench'),

  /* ----- SEBASTIAN KEEPS THE TIME (slice C1). The renderer hands over the
     WHOLE schedule each time (the bells you set, from data/watch.js); the main
     process keeps the clock, because the game loop stops when the window is
     minimized. `watch-fired`: a bell rang (in front: show the card; behind: a
     Windows notification went out). `watch-clicked`: you clicked one. Each
     on…() returns a function that removes the listener. */
  watchSchedule: (items) => ipcRenderer.invoke('desktop-watch-schedule', items),
  watchState: () => ipcRenderer.invoke('desktop-watch-state'),
  onWatchFired: (cb) => { const l = (_e, m) => cb(m); ipcRenderer.on('watch-fired', l); return () => ipcRenderer.removeListener('watch-fired', l); },
  onWatchClicked: (cb) => { const l = (_e, m) => cb(m); ipcRenderer.on('watch-clicked', l); return () => ipcRenderer.removeListener('watch-clicked', l); },
});
