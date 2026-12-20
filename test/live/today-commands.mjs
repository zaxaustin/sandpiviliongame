/* THE FIRST COMMANDS, driven in the real build (ROADMAP step 3a, 2026-12-19).
   Needs `npm run preview` (dist/ on :4173).

   Three old doors now write THROUGH systems/today and systems/records
   instead of writing the save themselves. Behaviour must not change, so
   this drives each door the way a person does and reads the SAVE back:
     1. the calendar form adds a belled entry;
     2. Your Notes starts a note and opens it for editing;
     3. Sebastian's "📋 Send this plan to today" turns a reply into belled
        entries plus to-dos, in reading order, with one click.
   Sebastian's reply comes from a FAKE OLLAMA on an ephemeral port (the
   speaking-pace pattern), because the reply's exact wording is the input
   under test and a real model's is not ours to choose. */
import puppeteer from 'file:///C:/Users/resto/Desktop/projects/sand%20pavilion%20game/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import http from 'node:http';
import { readFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.env.SHOTS || '';
let failed = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  ok   ' : '  FAIL ') + name + (detail ? '  — ' + detail : ''));
  if (!cond) failed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
const BOOK = readFileSync(new URL('../fixtures/chapters/numerals-discourses.txt', import.meta.url), 'utf8');

/* A list with no preamble. ⚠ KNOWN WART, kept on purpose by this step (keep
   behaviour; never move and redesign at once): a preamble line such as
   "Here is a plan for today:" ALSO becomes a to-do, because the old filter
   drops only lines ending in "?". Found by this suite's first run; it was
   true before step 3a too. Fix it in the bar slice, with its own test. */
const PLAN = '- 9:00 Stand-up\n- buy milk\n- call the bank\n- 2:30pm Dentist';
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.url.startsWith('/api/tags')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ models: [{ name: 'testmodel:8b', model: 'testmodel:8b', size: 4.5e9, capabilities: ['completion'] }] }));
  }
  if (req.url.startsWith('/api/ps')) { res.writeHead(200); return res.end('{"models":[]}'); }
  if (req.url.startsWith('/api/chat')) {
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
    res.write(JSON.stringify({ message: { content: PLAN }, done: false }) + '\n');
    return res.end(JSON.stringify({ message: { content: '' }, done: true }) + '\n');
  }
  res.writeHead(404); res.end('{}');
});
await new Promise((y, n) => { server.on('error', n); server.listen(0, '127.0.0.1', y); });
const PORT = server.address().port;

const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', defaultViewport: { width: 1280, height: 860 } });
const p = await b.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.evaluateOnNewDocument((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('sandPavilionSave.v2', s); sessionStorage.setItem('seeded', '1'); } },
  JSON.stringify({ seenWelcome: true,
    personalLibrary: [{ slug: 'personal-discourses', title: 'Numerical Discourses', tradition: 'Personal', personal: true,
      license: '', added: '2026-08-03', category: 'personal', attribution: '', doc: { summary: '', sections: [], fullText: { text: BOOK } } }],
    aiConnections: [{ id: 'test-ollama', name: 'Test Ollama', kind: 'ollama', baseUrl: 'http://127.0.0.1:' + PORT, enabled: true, builtin: false }] }));
await p.goto('http://localhost:4173', { waitUntil: 'networkidle2' });
await p.click('#startBtn');
await wait(2200);

const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sandPavilionSave.v2')));
const today = await p.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });

console.log('\n1 · the calendar form\n');
await p.evaluate(dk => window.calSelectDay(dk), today);
await wait(300);
await p.evaluate(() => {
  document.getElementById('calEvTitle').value = 'Stretch';
  document.getElementById('calEvStart').value = '16:00';
  const bell = document.getElementById('calEvRemind'); if (bell) bell.checked = true;
});
await p.evaluate(dk => window.addCalendarEvent(dk), today);
await wait(300);
{
  const s = await save();
  const e = (s.calendar || []).find(x => x.title === 'Stretch');
  ok('the entry is in the save', !!e);
  ok('on the right day, at its time, belled', e && e.date === today && e.start === '16:00' && e.remind === true, e && JSON.stringify(e));
  ok('the day view shows it', await p.evaluate(() => document.getElementById('calendarOv').textContent.includes('Stretch')));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/cmd-1-calendar.png' });
  await p.evaluate(() => {
    document.getElementById('calEvTitle').value = '';
  });
  await p.evaluate(dk => window.addCalendarEvent(dk), today);
  ok('an untitled entry is refused with the old words', await p.evaluate(() =>
    document.getElementById('calEvMsg').textContent.includes('Give it a name')));
  ok('and nothing new was written', (await save()).calendar.length === s.calendar.length);
}
await p.evaluate(() => window.closeUI());
await wait(200);

console.log('\n2 · Your Notes\n');
await p.evaluate(() => window.openNotesLog());
await wait(300);
const notesBefore = ((await save()).notes || []).length;
await p.evaluate(() => window.createNoteInLog());
await wait(300);
{
  const s = await save();
  ok('a new note is at the top of the save', s.notes.length === notesBefore + 1 && s.notes[0].title === 'Untitled note');
  ok('with a created date of today', s.notes[0].created === today);
  ok('and it opens for editing', await p.evaluate(() => !!document.getElementById('noteTitleInput')));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/cmd-2-note.png' });
}
await p.evaluate(() => window.closeUI());
await wait(200);

console.log('\n3 · Sebastian sends a plan to today\n');
await p.evaluate(() => window.talkTo('sebastian'));
await wait(400);
await p.evaluate(() => { document.getElementById('chatInput').value = 'plan my day'; });
await p.evaluate(() => window.sendCurrentChatMessage());
for (let i = 0; i < 40 && !(await p.evaluate(() => !!document.getElementById('sebPlanBtn'))); i++) {
  await p.evaluate(() => window.skipChatTyping && window.skipChatTyping());
  await wait(250);
}
ok('his reply offers the plan button', await p.evaluate(() => !!document.getElementById('sebPlanBtn')));
await p.evaluate(() => document.getElementById('sebPlanBtn') && document.getElementById('sebPlanBtn').click());
await wait(400);
{
  const s = await save();
  const ev = (s.calendar || []).filter(e => e.date === today && e.title !== 'Stretch');
  ok('two timed lines became belled entries', ev.length === 2 && ev.every(e => e.remind === true), JSON.stringify(ev.map(e => e.start + ' ' + e.title)));
  ok('at the times written (9:00, 2:30pm → 14:30)', ev.some(e => e.start === '09:00' && e.title === 'Stand-up') && ev.some(e => e.start === '14:30' && e.title === 'Dentist'));
  ok('their ids differ (undo finds by id)', ev.length === 2 && ev[0].id !== ev[1].id);
  const sparks = ((s.planner || {})[today] || {}).sparks || [];
  ok('two to-dos, in the order he wrote them', sparks[0] && sparks[0].text === 'buy milk' && sparks[1] && sparks[1].text === 'call the bank', JSON.stringify(sparks.map(x => x.text)));
  ok('stamped as Sebastian\'s, not done', sparks.slice(0, 2).every(x => x.source === 'Sebastian' && x.done === false));
  const btn = await p.evaluate(() => document.getElementById('sebPlanBtn').textContent);
  ok('the button says what happened', /2 scheduled · 2 to do/.test(btn), btn);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/cmd-3-plan.png' });
}

ok('zero page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
await b.close();
server.close();
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ the old doors write through the new commands, unchanged');
process.exit(failed ? 1 : 0);
