/* ================================================================
   [TODAY · ROOM] 📅 SEBASTIAN'S CALENDAR — moved out of ui/overlays.js
   VERBATIM on 2026-12-21 (Stage 1, item 5; plans/OVERLAYS-INTO-THE-MONOLITH.md).

   Everything below the line of dashes is the region exactly as it stood in
   overlays.js, cut by a script and never retyped: test/live/panel-snapshots.mjs
   compared every panel's HTML before and after and found them identical.
   `git diff --color-moved` shows it as a move.

   THE OWNERSHIP RULE WENT FIRST. A panel leaves overlays.js only after its
   system owns its writes; the calendar's last two (Remove, and the bell) were
   routed through Today.removeEvent / Today.setRemind in the commit before
   this one. What is left here writes nothing itself: every change to the day
   is a Today command.

   Today's by its path (ARCHITECTURE.md §2). overlays.js keeps one
   initCalendar() call, the window exports and nothing else — the
   ui/daily-tasks.js seam. systems/today/index.js must NOT re-export this
   file: a front door loads in plain node, and this touches the DOM.

   hideAllOv and showOv live in overlays.js, so they are handed over by
   initCalendar(); everything else is imported from where it lives.
   ================================================================ */
import { state, data, todayKey, logActivity } from '../../../entities.js';
import * as Today from '../index.js';
import { esc } from '../../../ui/dom.js';
import { blip } from '../../../main.js';
import { mirrorLine } from '../../../data/schedule-mirror.js';
import { refreshNowStrip } from '../../../ui/butler-bar.js';
import { watchActive, watchAvailable, watchSettings, watchDayLine, watchDayButton,
  pushWatchSchedule } from '../../../ui/watch.js';

let hideAllOv, showOv;
export function initCalendar(d) { ({ hideAllOv, showOv } = d || {}); }

/* ---------------------------------------------------------------- */
/* ================================================================
   Sebastian's Calendar — BUTLER-SEBASTIAN-PLAN.md v1 steps 3-6.
   A calendar that's reached two ways, one place: talk to Sebastian the
   NPC for the conversation, or face his desk for the grid — the same way
   the Library's shelves and Reader are one place. Local, in the same
   save, exported/imported with everything else. No background anything:
   the advisory read below is computed only when the calendar is opened.
   ================================================================ */
function calYm(dk){ return dk.slice(0,7); }
function ymParts(ym){ const [y,m]=ym.split('-').map(Number); return {y,m}; }
function daysInMonth(y,m){ return new Date(y,m,0).getDate(); } // m is 1-based; day 0 of next month = last of this one
function dateKey(y,m,d){ return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'); }
function shiftMonth(ym,delta){ let {y,m}=ymParts(ym); m+=delta; while(m<1){m+=12;y--;} while(m>12){m-=12;y++;} return y+'-'+String(m).padStart(2,'0'); }
function monthLabel(ym){ const {y,m}=ymParts(ym); return new Date(y,m-1,1).toLocaleDateString(undefined,{month:'long',year:'numeric'}); }
function dayLabel(dk){ return new Date(dk+'T00:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}); }
function eventsOn(dk){ return (data.calendar||[]).filter(e=>e.date===dk).sort((a,b)=>(a.start||'').localeCompare(b.start||'')); }

/* Sebastian's line at the top of the calendar: ONE PLAIN FACT about today,
   from the schedule mirror (data/schedule-mirror.js mirrorLine), with NO AI.

   ⚠ IT USED TO GRADE YOU, and that is why it changed (2026-12-21, Stage 1:
   "address … Sebastian's judgemental-sounding line"). Its ladder said
   "Something may have to give, and better you choose than the clock" about
   three entries in a day eleven hours free, "slipped past their due date",
   "No judgement — but…", and "Noted, and well done." A verdict on your day,
   in either direction, is the judge the track record refuses to be. Now it
   says what is on the calendar and how much of it is timed, the longest free
   stretch, today's task with no time, or a 🎯 block still waiting for your
   answer — each with its reason in the mirror, and the judging words are a
   failing check in test/systems/schedule-mirror.mjs. What it no longer
   mentions (passed due dates, unplanted sparks) has its own place: Upcoming
   and Still Open. */
function butlerAdvisoryLine(){ return mirrorLine(data, { now: new Date() }); }

export function openCalendar(){
  /* Always land on "now", not wherever you last paged to — and since
     2026-12-20 "now" means TODAY, not this month. The morning walk
     (test/live/dogfood-walk.mjs) found the steward opening the calendar to
     manage the day and landing on a grid of 31 squares, one click away from
     ▶ now, the free stretches and 🎩 Tell Sebastian. The month is one press
     back: the "‹ <Month>" button at the top of the day. */
  state.calView={ mode:'day', ym:calYm(todayKey()), day:todayKey() }; calLast=null; calEditing=null;
  state.ui='calendar'; hideAllOv(); renderCalendar(); showOv('calendarOv');
  const ov=document.getElementById('calendarOv'); if(ov) ov.scrollTop=0;
}
function renderCalendar(){
  const el=document.getElementById('calendarPanel');
  el.innerHTML = state.calView.mode==='day' ? renderCalendarDay() : renderCalendarMonth();
}
function calendarHeader(){
  return `<button class="xbtn" onclick="closeUI()">Esc ✕</button>
    <h2>📅 Sebastian's Calendar</h2>
    <div class="card" style="cursor:default;border-color:#8a6f4a;background:#241d14">
      ${(()=>{ const l=butlerAdvisoryLine();
        /* A question with no way to answer it is a door onto nothing: when the
           line asks about a 🎯 block, the press goes to its three answers. */
        const go = l.kind==='answer'
          ? ` <button class="btn ghost" id="calLineAnswer" style="font-size:11.5px;padding:3px 9px" onclick="calSelectDay('${l.date}');setTimeout(()=>document.getElementById('calKept-${l.id}-kept')?.scrollIntoView({block:'center'}),60)">Answer it</button>` : '';
        return `<div class="s" style="color:#d8c39c;font-size:13px;line-height:1.6">🎩 ${esc(l.text)}${go}</div>`; })()}
    </div>`;
}
function renderCalendarMonth(){
  const v=state.calView, {y,m}=ymParts(v.ym), today=todayKey();
  const lead=new Date(y,m-1,1).getDay(); // 0=Sun … which weekday the 1st falls on
  const dim=daysInMonth(y,m);
  const dows=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const cells=[];
  for(let i=0;i<lead;i++) cells.push(`<div class="calcell empty"></div>`);
  for(let d=1;d<=dim;d++){
    const dk=dateKey(y,m,d), evs=eventsOn(dk);
    cells.push(`<button class="calcell${dk===today?' today':''}" onclick="calSelectDay('${dk}')">
      <span class="caldnum">${d}</span>
      ${evs.length?`<span class="caldots">${'•'.repeat(Math.min(evs.length,3))}${evs.length>3?'+':''}</span>`:''}
    </button>`);
  }
  return `${calendarHeader()}
    <div class="row" style="justify-content:space-between;align-items:center;margin:4px 0 8px">
      <button class="btn ghost" onclick="calShiftMonth(-1)">‹</button>
      <b style="color:#e0a43c;font-size:15px">${esc(monthLabel(v.ym))}</b>
      <button class="btn ghost" onclick="calShiftMonth(1)">›</button>
    </div>
    <div class="calgrid">${dows.map(d=>`<div class="caldow">${d}</div>`).join('')}${cells.join('')}</div>
    <div class="meta" style="margin-top:10px">Click any day to see it in full and add something. Events show up in your Upcoming badge too — one honest picture of the day, kept on this device only.</div>`;
}
/* What a bell will actually do on THIS machine, today: the checkbox must not
   promise "never a popup" once you have let them reach you outside (C1). */
function bellReach(){
  if(watchActive()) return Today.isMuted(watchSettings(), todayKey())
    ? 'quiet for the rest of today, as you asked'
    : 'a quiet card in the Pavilion, or a Windows notification when it is minimized, as you chose';
  return watchAvailable()
    ? 'a quiet card while the Pavilion is open; it can reach you outside it too, from What Sebastian has done'
    : 'a quiet card while the Pavilion is open — never a popup';
}
function renderCalendarDay(){
  const dk=state.calView.day, evs=eventsOn(dk), today=todayKey();
  /* STAYING ON TOPIC (2026-12-19): on today, the entry you are in is marked
     ▶ now, and the open stretches of the day are named so there is somewhere
     to put the next thing. Both read-only, both derived on every draw. */
  const nowId = dk===today ? ((Today.now().current||{}).id) : null;
  const free = Today.freeSlots({ date:dk });
  const freeLine = evs.some(e=>e.start)
    ? `<div class="meta" id="calFree" style="margin:6px 0 2px">${free.length
        ? '🕊 Free'+(dk===today?' from now':'')+': '+free.slice(0,6).map(f=>esc(f.start+'–'+f.end)).join(' · ')+(free.length>6?' · and '+(free.length-6)+' more':'')
        : '🕊 No free stretch left between 08:00 and 22:00.'}</div>` : '';
  const list = evs.length ? evs.map(e=> e.id===calEditing ? calEditForm(e) : `
    <div class="card" data-cal="${e.id}" style="cursor:default${e.id===nowId?';border-color:#e0a43c;box-shadow:0 0 0 1px #e0a43c':''}">
      <div class="t">${e.id===nowId?'<span style="color:#f0c46a">▶ now</span>  ':''}${e.start?`<span style="color:#e0a43c">${esc(e.start)}${e.end?'–'+esc(e.end):''}</span>  `:''}${esc(e.title)}${e.remind&&!e.watch?' <span title="Sebastian will remind you">🔔</span>':''}${e.watch?' <span title="Sebastian checks in">🎯</span>':''}</div>
      ${e.note?`<div class="s">${esc(e.note)}</div>`:''}
      ${watchDayLine(e)}
      <div class="row" style="margin-top:8px">
        ${e.start&&!e.watch?`<button class="btn ghost" onclick="toggleEventReminder(${e.id})">${e.remind?'🔕 Turn the bell off':'🔔 Ring me at the start'}</button>`:''}${/* a 🎯 block's start check-in IS its bell (data/watch.js: one tap, not two), so the bell switch steps aside while it is on */''}
        ${watchDayButton(e)}${/* was "🔕 No reminder" beside a row showing 🔔 — read as a status, not a switch (the morning walk, 2026-12-20) */''}
        <button class="btn ghost" id="calEdit-${e.id}" onclick="calEditEvent(${e.id})">✎ Edit</button>
        <button class="btn ghost" onclick="removeCalendarEvent(${e.id})">Remove</button>
      </div>
    </div>`).join('') : `<p style="color:#9c8b74">Nothing scheduled on this day yet.</p>`;
  // the untimed half of the day — to-dos (sparks) kept on the planner for
  // this date, so the calendar shows one whole picture: what's timed, and
  // what just needs doing. Managed on the Writing Desk; shown here read-only.
  const daySparks=(data.planner[dk]&&data.planner[dk].sparks)||[];
  const todos = daySparks.length ? `<h3 style="margin-top:16px">To-do (no set time)</h3>${daySparks.map(s=>
    `<div class="s" style="padding:3px 0;${s.done?'opacity:.5;text-decoration:line-through':''}">• ${esc(s.text)}${s.source?` <span style="color:#9c8b74;font-size:11px">— ${esc(s.source)}</span>`:''}</div>`).join('')}` : '';
  return `${calendarHeader()}
    <div class="row" style="justify-content:space-between;align-items:center;margin:4px 0 8px">
      <button class="btn ghost" onclick="calBackToMonth()">‹ ${esc(monthLabel(calYm(dk)))}</button>
      <b style="color:#e0a43c;font-size:14px;text-align:right">${esc(dayLabel(dk))}${dk===today?' · today':''}
        <button class="btn ghost" id="calAddJump" style="font-size:11.5px;padding:3px 9px;margin-left:6px" onclick="calAddJump()">＋ Add</button></b>
    </div>
    ${calLastLine(dk)}
    ${list}
    ${freeLine}
    ${todos}
    <div class="row" style="margin-top:14px"><button class="btn" id="calTellSeb" onclick="openButlerBar()">🎩 Tell Sebastian</button>
      <span class="meta" style="align-self:center">“block 2-4pm for writing” · “move the dentist to 4pm” · “when am I free” — lands on this day</span></div>
    <h3 style="margin-top:16px">Or add it by hand</h3>
    <label>What is it?</label><input type="text" id="calEvTitle" placeholder="e.g. Dentist, or Call with the grant office">
    <div class="row" style="gap:14px">
      <div style="flex:1"><label>Start (optional)</label><input type="time" id="calEvStart"></div>
      <div style="flex:1"><label>End (optional)</label><input type="time" id="calEvEnd"></div>
    </div>
    <label>Note (optional)</label><input type="text" id="calEvNote" placeholder="Anything worth remembering about it">
    <label style="display:flex;align-items:center;gap:8px;margin-top:8px;cursor:pointer">
      <input type="checkbox" id="calEvRemind" style="width:auto">
      🔔 Sebastian reminds you at the start time (${esc(bellReach())})
    </label>
    <label style="display:flex;align-items:center;gap:8px;margin-top:6px;cursor:pointer">
      <input type="checkbox" id="calEvWatch" style="width:auto">
      🎯 Keep me on it: Sebastian checks in at the start, halfway and the end, and asks if you kept it (needs an end time)
    </label>
    <div id="calEvMsg" class="meta"></div>
    <div class="row" style="margin-top:12px"><button class="btn" onclick="addCalendarEvent('${dk}')">Add to ${esc(dk)}</button></div>`;
}
export function calShiftMonth(delta){ state.calView.ym=shiftMonth(state.calView.ym,delta); renderCalendar(); }
/* Opened FROM OUTSIDE (a ☀ Today row, the strip) it is a fresh open, like
   openCalendar: no edit form or undo line left from last time, and the top
   of the day, not wherever the panel was last scrolled (seen 2026-12-21,
   when Today's rows began opening their day). */
export function calSelectDay(dk){
  state.calView={ mode:'day', ym:calYm(dk), day:dk };
  if(state.ui!=='calendar'){ state.ui='calendar'; calLast=null; calEditing=null; hideAllOv(); showOv('calendarOv');
    const ov=document.getElementById('calendarOv'); if(ov) ov.scrollTop=0; }
  renderCalendar();
}
export function calBackToMonth(){ state.calView.mode='month'; state.calView.day=null; renderCalendar(); }
export function addCalendarEvent(dk){
  const title=document.getElementById('calEvTitle').value.trim();
  const start=document.getElementById('calEvStart').value;
  const end=document.getElementById('calEvEnd').value;
  const note=document.getElementById('calEvNote').value.trim();
  if(!title){ document.getElementById('calEvMsg').textContent='Give it a name and it goes on the day.'; return; }
  if(end && start && end<start){ document.getElementById('calEvMsg').textContent='The end is before the start — worth a second look.'; return; }
  const remindBox=document.getElementById('calEvRemind');
  const remind=!!(remindBox && remindBox.checked && start); // a reminder needs a time to fire at
  if(remindBox && remindBox.checked && !start){ document.getElementById('calEvMsg').textContent='A reminder needs a start time to fire at — set one, or uncheck the bell.'; return; }
  const watchBox=document.getElementById('calEvWatch');
  if(watchBox && watchBox.checked && !(start && end)){ document.getElementById('calEvMsg').textContent='🎯 needs a start and an end, so Sebastian knows when it is over. Set both, or uncheck it.'; return; }
  const r=Today.addEvent({ date:dk, start, end, title, note, remind });
  if(!r.ok){ document.getElementById('calEvMsg').textContent='That could not go on the day ('+r.why+').'; return; }
  if(watchBox && watchBox.checked) Today.setWatch(r.id, true);
  logActivity('Added to the calendar: "'+title+'" on '+dk+(watchBox&&watchBox.checked?', and asked Sebastian to keep you on it':'')+'.'); blip(700,.06);
  renderCalendar(); refreshNowStrip(true); pushWatchSchedule(true);
}
/* Remove and 🔔 go through Today's commands (P1, 2026-12-21: a panel leaves
   this file only after its system owns its writes). Remove used to filter
   the save with no way back; now the LAST removal waits at the top of its day
   with an Undo, until you remove something else or close the calendar. Both
   now hand the desktop clock the new list at once, so a bell you took off
   cannot ring while the window is minimized. */
let calLast = null;   // { kind:'removed'|'changed', r, title, date, said? }: the last Remove or ✎ change, and its undo
export function removeCalendarEvent(id){
  const r=Today.removeEvent(id); if(!r.ok) return;
  calLast={ kind:'removed', r:r.revert, title:r.entry.title, date:r.entry.date }; calEditing=null;
  renderCalendar(); refreshNowStrip(true); pushWatchSchedule(true);
}
export function calUndoLast(){
  if(!calLast||!calLast.r) return;
  const u=Today.revert(calLast.r);
  /* a conflict is said, never guessed: it was changed again since */
  calLast = u.conflict ? { kind:'conflict', title:calLast.title, date:calLast.date } : null;
  renderCalendar(); refreshNowStrip(true); pushWatchSchedule(true);
}
function calLastLine(dk){
  if(!calLast||calLast.date!==dk) return '';
  const undo=`<button class="btn ghost" id="${calLast.kind==='removed'?'calUndoRemove':'calUndoChange'}" style="font-size:11.5px;padding:3px 9px" onclick="calUndoLast()">↶ Undo</button>`;
  if(calLast.kind==='removed') return `<div class="meta" id="calRemoved" style="margin:0 0 8px">Removed “${esc(calLast.title)}”. ${undo}</div>`;
  if(calLast.kind==='conflict') return `<div class="meta" id="calChanged" style="margin:0 0 8px">“${esc(calLast.title)}” has changed again since, so nothing was undone.</div>`;
  return `<div class="meta" id="calChanged" style="margin:0 0 8px">Changed “${esc(calLast.title)}”.${calLast.said?' '+esc(calLast.said):''} ${undo}</div>`;
}

/* ✎ EDIT BY HAND (2026-12-21, STREAMLINE-FINDINGS "calendar blocks have no ✎
   edit by mouse"). A typo or a block that should run an hour longer used to
   mean Remove and type it again. The card becomes a small form in place;
   Save goes through Today.editEvent, which returns its undo, and anything the
   change had to take off (a bell with no time, 🎯 with no end) is SAID in the
   undo line, never dropped quietly. One entry at a time. */
let calEditing = null;   // the id whose card is a form right now
function calEditForm(e){
  return `<div class="card" data-cal="${e.id}" id="calEditCard" style="cursor:default;border-color:#8a6f4a">
    <label>What is it?</label><input type="text" id="calEdTitle" value="${esc(e.title)}">
    <div class="row" style="gap:14px">
      <div style="flex:1"><label>Day</label><input type="date" id="calEdDate" value="${esc(e.date)}"></div>
      <div style="flex:1"><label>Start</label><input type="time" id="calEdStart" value="${esc(e.start||'')}"></div>
      <div style="flex:1"><label>End</label><input type="time" id="calEdEnd" value="${esc(e.end||'')}"></div>
    </div>
    <label>Note</label><input type="text" id="calEdNote" value="${esc(e.note||'')}">
    <div id="calEdMsg" class="meta"></div>
    <div class="row" style="margin-top:10px">
      <button class="btn" id="calEdSave" onclick="calSaveEdit(${e.id})">Save</button>
      <button class="btn ghost" id="calEdCancel" onclick="calCancelEdit()">Cancel</button>
    </div>
  </div>`;
}
export function calEditEvent(id){
  calEditing=id; renderCalendar();
  const t=document.getElementById('calEdTitle'); if(t){ t.focus(); t.select(); }
}
export function calCancelEdit(){ calEditing=null; renderCalendar(); }
const EDIT_WHY={ 'no-title':'Give it a name.', 'end-before-start':'The end is before the start: worth a second look.',
  'bad-time':'That time does not read as a time.', 'no-date':'Pick a day for it.', 'no-such-entry':'That entry is no longer on the calendar.' };
export function calSaveEdit(id){
  const v=k=>(document.getElementById(k)||{}).value;
  const dk=state.calView.day;
  const r=Today.editEvent(id,{ title:v('calEdTitle'), date:v('calEdDate'), start:v('calEdStart'), end:v('calEdEnd'), note:v('calEdNote') });
  if(!r.ok){ const m=document.getElementById('calEdMsg'); if(m) m.textContent=EDIT_WHY[r.why]||('That could not be saved ('+r.why+').'); return; }
  calEditing=null;
  if(!r.already){
    const said=[ r.entry.date!==dk ? 'It is on '+r.entry.date+' now.' : '',
      r.dropped.includes('bell') ? 'The 🔔 is off: a bell needs a start time.' : '',
      r.dropped.includes('watch') ? 'The 🎯 check-ins are off: they need a start and an end.' : '' ].filter(Boolean).join(' ');
    calLast={ kind:'changed', r:r.revert, title:r.entry.title, date:dk, said };
    logActivity('Changed on the calendar: "'+r.entry.title+'" on '+r.entry.date+'.'); blip(700,.06);
  }
  renderCalendar(); refreshNowStrip(true); pushWatchSchedule(true);
}
/* the add form sits below the fold at 800 px; this is one press to it */
export function calAddJump(){
  const t=document.getElementById('calEvTitle'); if(!t) return;
  t.scrollIntoView({ block:'center' }); t.focus();
}
export function toggleEventReminder(id){
  const e=(data.calendar||[]).find(x=>x.id===id); if(!e||!e.start) return;
  Today.setRemind(id, !e.remind); // un-belling forgets that it rang, so re-belling later can fire again
  renderCalendar(); pushWatchSchedule(true);
}

/* eventsOn is how the residents read a day (ui/residents.js, through
   initResidents in overlays.js). */
export { eventsOn, renderCalendar };
