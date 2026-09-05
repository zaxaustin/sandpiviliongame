/* ================================================================
   [THE MISSION BOARD] — the work that outlasts a day, and the
   workspace you carry a piece of it in.

   Built 2026-09-04, in the Keep, beside the Eightfold Path. The rules,
   the ladder and the four seeds are all in data/missions.js and pure;
   this file is the two panels and nothing else — the ui/daily-tasks.js
   and ui/course-board.js seam, deps injected by initMissions(),
   nothing imported backwards, and the window-export block stays in
   overlays.js because one file must own it.

   ★ READING IS NEVER GATED. Every mission, its whole plan and every
   Missing node in it renders on a fresh save, before anything, for
   anyone. A mission you cannot read is a tease; a locked door with a
   rumour behind it is not this project. What waits on graduation is
   CARRYING a package, and when it is not yet yours to take the button
   says so in a sentence rather than going grey — data/missions.js's
   missionGate() returns that sentence, and rule 5 is why.

   ⚠ NOTHING SEEDED IS EVER WRITTEN INTO THE SAVE. `data.missions[id]`
   holds three things — the gaps you named, the notes you kept, and
   which packages you took — and the mission's own text stays in the
   module. mine() below is the only writer and it can only ever create
   those three keys. Copying shipped records into the save is how every
   personal book ended up in the catalogue twice on 2026-08-18.

   NO SCORE OF ANY KIND. No XP, no level, no progress bar across the
   ranks. From MISSION-SYSTEM-PLAN.md's first page: "Motivation comes
   from earned ability, visible contribution, and the quiet knowledge
   that the work can outlive you."
   ================================================================ */

import { state, data, persist, todayKey, logActivity } from '../entities.js';
import { blip } from '../main.js';
import { esc, jsq } from './dom.js';
import { MISSIONS, RANKS, RANK_ORDER, STATUSES, missionById, missionsAtRank,
         missionGate, overlayOf, missingOf, tookOf, MISSIONS_NOTICE } from '../data/missions.js';
import { STEP_WHERE, canTake } from '../data/daily-tasks.js';
/* ★ WHERE THE VISITOR ACTUALLY IS ON THE PATH TO THE GATE. The five stages of
   the walk end at exactly the flag missionGate() reads, so they ARE the road to
   F rank — and until 2026-09-04 the two surfaces described one journey and
   pointed at each other nowhere. pathStep() is the accessor; the store it needs
   is assembled in ui/tutorial.js, which is the only module holding the two
   injected pieces it depends on. */
import { pathStep } from './tutorial.js';

/* Injected once, at import time in overlays.js. Only the panel frame —
   everything else this room needs, it imports. */
let X = {};
export function initMissions(deps) { X = deps || {}; }
const hideAllOv = (...a) => X.hideAllOv(...a);
const showOv    = (...a) => X.showOv(...a);
const setHud    = (...a) => X.setHud(...a);

/* ⚠ THE ONLY WRITER, and it can only ever make three keys. If a fourth
   ever appears here, the seed has started leaking into the save. */
function mine(id) {
  if (!data.missions || typeof data.missions !== 'object') data.missions = {};
  if (!data.missions[id]) data.missions[id] = { missing: [], notebook: [], took: {} };
  const o = data.missions[id];
  if (!Array.isArray(o.missing)) o.missing = [];
  if (!Array.isArray(o.notebook)) o.notebook = [];
  if (!o.took || typeof o.took !== 'object') o.took = {};
  return o;
}
const view = () => (state.missionView = state.missionView || { mode: 'list', id: null });
const gate = () => missionGate(data);

export function openMissions() {
  state.ui = 'missions';
  state.missionView = { mode: 'list', id: null };
  hideAllOv(); renderMissions(); showOv('missionsOv');
}
export function openMission(id) {
  state.missionView = { mode: 'detail', id };
  renderMissions();
}
export function backToMissions() { state.missionView = { mode: 'list', id: null }; renderMissions(); }

const say = t => { const el = document.getElementById('missionMsg'); if (el) el.textContent = t; };

/* ---- the board ------------------------------------------------------- */
function rankBlock(r) {
  const here = missionsAtRank(r.id);
  const head = `<div class="menuSection" style="margin-top:18px">${esc(r.id)} · ${esc(r.scope)}</div>
    <div class="meta">${esc(r.horizon)} · with ${esc(r.with)}</div>`;
  /* ⚠ AN EMPTY RUNG SAYS IT IS EMPTY. The ladder is shown whole because the
     plan keeps the sky visible on purpose — but a heading with nothing under
     it reads as a thing that failed to load. Rule 6: the absence explains
     itself, and it is explicitly not a tease about content that exists
     elsewhere, because none exists. */
  if (!here.length) {
    return head + `<div class="meta" style="opacity:.6;margin-top:5px">Nothing is written at this rank
      yet — not hidden, not earned, simply not written. Whoever writes the first one will have had to
      carry something smaller first.</div>`;
  }
  return head + here.map(m => `
    <div class="card" onclick="openMission('${jsq(m.id)}')">
      <div class="t">${esc(m.title)} <span class="badge">${esc(m.rank)}</span></div>
      <div class="s" style="margin-top:4px">${esc(String(m.purpose || '').split('. ')[0])}.</div>
      <div class="meta" style="margin-top:5px;opacity:.75">${esc(STATUSES[m.status] || m.status)}</div>
    </div>`).join('');
}

function renderMissions() {
  const el = document.getElementById('missionsPanel'); if (!el) return;
  const v = view();
  if (v.mode === 'detail') return renderMission(el, v.id);
  const g = gate();
  el.innerHTML = `
    <button class="xbtn" onclick="closeUI()">Esc ✕</button>
    <h2>🗺 Missions</h2>
    <div class="meta">${esc(MISSIONS_NOTICE)}</div>
    ${/* THE GATE, SAID ONCE, QUIETLY, AT THE TOP — and never as a wall. It is
          a line of prose above a board you can read all of. */''}
    <div class="meta" style="margin-top:9px;padding:9px 12px;border-left:3px solid ${g.open ? '#7fa36b' : '#55432e'};
         background:#241c12;border-radius:0 7px 7px 0">${g.open ? '✓ ' : ''}${esc(g.why)}</div>
    ${RANKS.map(rankBlock).join('')}
    <div class="meta" id="missionMsg" style="margin-top:12px"></div>`;
}

/* ---- one mission ----------------------------------------------------- */
function planNode(n, depth) {
  const pad = depth ? 'margin-left:16px;' : '';
  const missing = !!n.missing;
  return `<div style="${pad}margin-top:9px">
      <div style="font-size:13.5px;color:${missing ? '#ffd98a' : '#e2d5bd'}">
        ${missing ? '◇ ' : '· '}${esc(n.title)}${missing ? ' <span class="badge">missing</span>' : ''}</div>
      ${n.body ? `<div class="meta" style="margin-top:3px">${esc(n.body)}</div>` : ''}
    </div>`
    + (n.children || []).map(c => planNode(c, depth + 1)).join('');
}

function renderMission(el, id) {
  const m = missionById(id);
  if (!m) { state.missionView = { mode: 'list' }; return renderMissions(); }
  const o = overlayOf(data, id);
  const g = gate();
  const gaps = missingOf(m, o);
  const r = RANKS.find(x => x.id === m.rank) || { scope: '', horizon: '', with: '' };

  el.innerHTML = `
    <button class="xbtn" onclick="closeUI()">Esc ✕</button>
    <h2>${esc(m.title)} <span class="badge">${esc(m.rank)}</span></h2>
    <div class="meta">${esc(r.scope)} · ${esc(r.horizon)} · with ${esc(r.with)} ·
      ${esc(STATUSES[m.status] || m.status)}</div>

    <div style="margin-top:12px;font-size:13.5px;line-height:1.6;color:#e9ddc6">${esc(m.purpose)}</div>
    <div class="meta" style="margin-top:9px;padding:9px 12px;border-left:3px solid #c9a86a;
         background:#241c12;border-radius:0 7px 7px 0"><b>The fold this stands on:</b> ${esc(m.eightfold)}</div>

    ${(function(){
      /* ★ WHERE YOU STAND — on the F mission only, because F is the only rank
         whose gate the Pavilion can actually see (2026-09-04).

         The steward asked for "a higher mission and a way to get there". The
         way there already existed and was wearing the wrong name: the five
         stages of the walk end at the very flag missionGate() reads, so they
         are the road to this rank — and the two surfaces described one journey
         while pointing at each other precisely nowhere. F said "one course of
         your own, walked to the end and made usable by a stranger" as prose;
         Stage 5 had that same gate as five derived rows. Now F shows the real
         position and the next real door.

         ⚠ DERIVED, NOTHING STORED, AND NO SECOND PROGRESS SYSTEM. pathStep()
         walks stageState(), which has never stored which stage you are on
         because "two progress systems that must agree is rule 4's exact shape".

         ⚠ AND NO COUNT. It says what is NEXT, never "3 of 5" — a tally of how
         far along a person is toward being allowed to do something is a score
         of them, which is the one thing every document about this rank refuses. */
      if (m.rank !== 'F') return '';
      if (g.open) {
        return `<div class="card" style="cursor:default;margin-top:14px;border-color:#7fa36b">
          <div class="t">✓ You have already done this</div>
          <div class="s" style="margin-top:4px">You made a course of your own and edited it until
            somebody who never met you could walk it. Carrying a piece of any of this is yours to
            take on.</div>
        </div>`;
      }
      const step = pathStep();
      if (!step) return '';
      const door = step.isGate
        ? { fn: 'openTutorial()', label: '🧭 The readiness checklist' }
        : { fn: 'openTutorial()', label: '🧭 The walk — see where you are' };
      return `<div class="card" style="cursor:default;margin-top:14px;border-color:#c9a86a">
        <div class="t">Where you are on the way to this</div>
        <div class="s" style="margin-top:5px">${step.isGate
          ? 'You have made a course of your own. What is left is the honest part: editing it until a '
            + 'stranger could walk it, and saying so yourself — nobody can check that for you.'
          : 'The next thing is <b>' + esc(step.text) + '</b>.'}</div>
        ${step.note && !step.isGate ? `<div class="meta" style="margin-top:5px">${esc(step.note)}</div>` : ''}
        <div class="row" style="margin-top:9px">
          <button class="btn ghost" style="font-size:11.5px;padding:4px 10px"
            onclick="${door.fn}">${door.label}</button>
        </div>
      </div>`;
    })()}
    ${m.readOnly ? `
      <div class="card" style="cursor:default;margin-top:14px">
        <div class="t">Not a workspace yet</div>
        <div class="s" style="margin-top:5px">${esc(m.note || '')}</div>
      </div>`
    : `
      ${/* ---- 1 · THE LIVING PLAN ---- */''}
      <div class="menuSection" style="margin-top:20px">The living plan</div>
      <div class="meta">Nested on purpose, and shallow: this large thing, made of these smaller ones.</div>
      ${(m.plan || []).map(n => planNode(n, 0)).join('')}

      ${/* ---- 2 · WHAT IS MISSING — permanent, first-class, and never empty ---- */''}
      <div class="menuSection" style="margin-top:20px">What is missing</div>
      <div class="meta">The part anyone can actually fill. A mission with nothing missing is either
        finished or lying, so this section never goes away.</div>
      ${gaps.map((x, i) => `
        <div class="card" style="cursor:default;border-color:${x.mine ? '#7fa36b' : '#55432e'}">
          <div class="t">◇ ${esc(x.title)}${x.mine ? ' <span class="badge">yours</span>' : ''}</div>
          ${x.under ? `<div class="meta" style="margin-top:3px;opacity:.7">under “${esc(x.under)}”</div>` : ''}
          ${(function(){
            /* ★ A GAP WITH SOMEWHERE TO GO (2026-09-05). Most Missing nodes are
               notes you read; this renders the door when the seed names one, so
               the gap is a thing you can start rather than only a thing you can
               agree with.

               ⚠ AND IT REPORTS, NEVER GRADES. Where the door leads to a fold
               ladder, it says whether anything is written there and when — not
               how much, not a tick, not "done". The ladder refuses to score
               itself and nothing may score it from outside; that refusal is the
               steward's whole reason for the Path. */
            if(!x.door || !x.door.open) return '';
            const call = x.door.arg
              ? `${x.door.open}('${jsq(x.door.arg)}')` : `${x.door.open}()`;
            let stateLine = '';
            if(x.door.open === 'openFold' && x.door.arg){
              const kept = ((data.temple && data.temple.folds && data.temple.folds[x.door.arg]) || []);
              stateLine = kept.length
                ? `<div class="meta" style="margin-top:4px;color:#7fa36b">You have written here — last on
                     ${esc(kept[0].ts || '')}. It is never finished, which is the point.</div>`
                : `<div class="meta" style="margin-top:4px;opacity:.75">Nothing written here yet.</div>`;
            }
            return stateLine + `<div class="row" style="margin-top:7px">
              <button class="btn ghost" style="font-size:11.5px;padding:4px 10px"
                onclick="${call}">${esc(x.door.label || 'open it')}</button></div>`;
          })()}
          ${/* ⚠ NO BODY HERE, AND THE FIRST VERSION HAD ONE. Every seeded gap
                is already written out in full inside the living plan above,
                where the surrounding work explains it — printing it again
                three inches lower is the same paragraph twice, which is the
                bug found by screenshot on 2026-08-15 and then repeated here.
                The plan is the document; this is the scannable index of what
                anyone could pick up, and "under X" is the way back to it. */''}
          ${/* ⚠ ONLY YOUR OWN CAN BE REMOVED. Deleting somebody else's stated
                gap is editing the mission, not working on it. */''}
          ${x.mine ? `<div class="row" style="margin-top:7px"><button class="btn ghost"
            style="font-size:11px;padding:3px 9px"
            onclick="removeMissionMissing('${jsq(id)}',${i - gaps.filter(y => !y.mine).length})">remove</button></div>` : ''}
        </div>`).join('')}
      <div class="row" style="margin-top:9px;gap:6px">
        <input type="text" id="missionGap" style="flex:1;min-width:220px"
          placeholder="something this plan does not account for">
        <button class="btn ghost" onclick="addMissionMissing('${jsq(id)}')">◇ Add what is missing</button>
      </div>

      ${/* ---- 3 · WORK PACKAGES ---- */''}
      <div class="menuSection" style="margin-top:22px">Work packages</div>
      <div class="meta">Every mission has to expose work one person can actually finish — no mission
        exists only as a grand statement.</div>
      ${(m.packages || []).map(p => {
        const took = tookOf(o, p.id);
        const w = STEP_WHERE[p.where] || STEP_WHERE.world;
        return `<div class="card" style="cursor:default">
          <div class="t">${w.icon} ${esc(p.title)}</div>
          ${p.body ? `<div class="s" style="margin-top:4px">${esc(p.body)}</div>` : ''}
          <div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap">
            ${took
              ? `<span class="badge" style="border-color:#7fa36b;color:#7fa36b">already taken into a day</span>`
              : `<button class="btn ghost" style="font-size:11.5px;padding:4px 10px"
                   onclick="missionToToday('${jsq(id)}','${jsq(p.id)}')">📋 Carry this — put it on today</button>`}
          </div>
        </div>`;
      }).join('')}
      ${g.open ? '' : `<div class="meta" style="margin-top:8px;opacity:.85">${esc(g.why)}</div>`}

      ${/* ---- 4 · THOUGHTS & DIRECTION — real, because the store exists ----
            The workspace plan calls this "a private notebook for the
            individual's own thinking". It is built rather than stubbed for
            one reason: data.missions already carries `notebook`, and a field
            nobody reads is a field that rots — course-format.js said so in
            its own header about `**Practice:**` and was right. */''}
      <div class="menuSection" style="margin-top:22px">Thoughts and direction</div>
      <div class="meta">Yours, on this machine, and nothing publishes it.</div>
      ${(o.notebook || []).map((n, i) => `
        <div class="card" style="cursor:default">
          <div class="s">${esc(n.text)}</div>
          <div class="row" style="margin-top:6px"><span class="meta">${esc(n.at || '')}</span>
            <button class="btn ghost" style="font-size:11px;padding:2px 8px"
              onclick="removeMissionNote('${jsq(id)}',${i})">remove</button></div>
        </div>`).join('')}
      <textarea id="missionNote" rows="3" placeholder="what you actually think about this"></textarea>
      <div class="row" style="margin-top:7px"><button class="btn ghost"
        onclick="addMissionNote('${jsq(id)}')">Keep this thought</button></div>

      ${/* ---- 5 & 6 · HONEST STUBS. Named, visible, and saying plainly that
            they are not built — rather than absent, which would read as a
            feature nobody thought of. */''}
      <div class="menuSection" style="margin-top:22px">Not built yet</div>
      <div class="meta" style="line-height:1.7">
        <b>A knowledge shelf for this mission</b> — the books that bear on it, and the ones that are
        missing from your shelf. Not built; the Library is one keystroke away in the meantime.<br>
        <b>Hosted work, and carriers</b> — publishing a finished piece with its provenance, and saying
        out loud that you are carrying part of this. Not built, and it needs more than one Pavilion to
        mean anything.
      </div>`}

    <div class="row" style="margin-top:18px"><button class="btn ghost" onclick="backToMissions()">← All missions</button></div>
    <div class="meta" id="missionMsg" style="margin-top:8px"></div>`;
}

/* ---- the verbs ------------------------------------------------------- */
export function addMissionMissing(id) {
  const m = missionById(id); if (!m) return;
  const el = document.getElementById('missionGap'); if (!el) return;
  const text = el.value.trim();
  if (!text) { say('Say what is missing first — one line is enough.'); return; }
  mine(id).missing.push({ node: '', text, at: todayKey() });
  persist(); logActivity('Named a gap in "' + m.title + '".'); blip(660, .06);
  renderMissions();
  say('Kept. It sits with the mission\'s own missing pieces, marked as yours.');
}
export function removeMissionMissing(id, i) {
  const o = mine(id);
  if (i < 0 || i >= o.missing.length) return;
  o.missing.splice(i, 1); persist(); blip(520, .05); renderMissions();
}
export function addMissionNote(id) {
  const m = missionById(id); if (!m) return;
  const el = document.getElementById('missionNote'); if (!el) return;
  const text = el.value.trim();
  if (!text) { say('Nothing to keep yet.'); return; }
  mine(id).notebook.unshift({ text, at: todayKey() });
  persist(); blip(700, .06); renderMissions();
}
export function removeMissionNote(id, i) {
  const o = mine(id);
  if (i < 0 || i >= o.notebook.length) return;
  o.notebook.splice(i, 1); persist(); blip(520, .05); renderMissions();
}

/* ★ CARRYING A PIECE OF IT — the one thing the gate actually gates.

   Refuses in a sentence, three different ways, and never silently:
     · not graduated  -> what it is waiting for, and what is NOT locked
     · already a day  -> canTake()'s own refusal, which owns that rule
     · already taken  -> says so, rather than making a second copy

   It writes an ORDINARY DAILY TASK. There is no mission-shaped task and no
   second task system — the handoff forbids one and the day already knows how
   to hold a short list of things with doors on them. */
export function missionToToday(id, pkgId) {
  const m = missionById(id); if (!m) return;
  const p = (m.packages || []).find(x => x.id === pkgId); if (!p) return;
  const g = gate();
  if (!g.open) { say(g.why); blip(300, .06); return; }
  const o = mine(id);
  if (o.took[pkgId]) { say('You already took this one into a day — it is on the Tasks board.'); return; }
  if (!Array.isArray(data.dailyTasks)) data.dailyTasks = [];
  const today = todayKey();
  const gateToday = canTake(data.dailyTasks, today);
  if (!gateToday.ok) { say(gateToday.reason); return; }
  const task = {
    id: Date.now(),
    title: p.title,
    /* The shape the board already reads — {kind, ref, label} — so "part of X,
       one sitting at a time" works with nothing else edited. */
    source: { kind: 'mission', ref: String(id) + ':' + pkgId, label: m.title },
    taken: today, closed: false,
    steps: [{ text: p.title, where: STEP_WHERE[p.where] ? p.where : 'world', ref: '', done: false }],
  };
  data.dailyTasks.unshift(task);
  o.took[pkgId] = task.id;
  persist(); logActivity('Carried a piece of "' + m.title + '" into today.');
  blip(784, .08); setHud(); renderMissions();
  say('It is today\'s work now — on the Tasks board, with the room it happens in.');
}
