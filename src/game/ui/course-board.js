/* ================================================================
   [THE COURSE BOARD] — where courses live and are walked.

   Moved out of ui/overlays.js on 2026-09-04, whole, at the steward's
   instruction: "the overlays was getting very long so I was trying to
   make things go in other folders."

   It was 1,420 contiguous lines — the largest single room left in a
   15,872-line file, and the fifth cut after residents, the lesson tree,
   the study table and today's tasks. MAINTAINING.md's rule for this is
   "by ROOM, one at a time, while you are already working in that room.
   Never as a big-bang refactor", and that is what this is: the room was
   about to be rebuilt anyway.

   ⚠ THE MOVE ITSELF CHANGED NO BEHAVIOUR. The commit that carried it
   edited not one line of the three course suites — module-checklist,
   study-chain and course-format all passed untouched. If a suite had
   needed changing, it would not have been a move.

   THE SEAM IS ui/daily-tasks.js's, exactly:
     · deps injected once by initCourseBoard(), from overlays.js
     · nothing imports backwards into overlays.js
     · the Object.assign(window, {…}) block STAYS in overlays.js, which
       owns it permanently — every onclick in here is checked against it
       by npm test, in both directions

   TWO THINGS DELIBERATELY LEFT BEHIND, and both for the same reason —
   they are not the Course Board:

     · addCourse() is the ONE DOOR onto the board and it fires the
       residents' notices. It already lived outside this region, four
       arrival paths call it, and npm test fails on a bare
       `data.courses.unshift` anywhere else. It is injected in.
     · THE DEMO SHELF sat in the middle of these lines and is a LIBRARY
       feature — it writes data.personalLibrary and is pressed from the
       title screen, not from here. It merely happened to live between
       showDraftingPrompt() and the starter shelf. It stays in
       overlays.js, and it still reaches COURSE_CAT_IDS by importing it
       back from this file.

   WHAT THIS ROOM IS FOR, unchanged by the move: a course arrives (pasted,
   drafted, from a starter, from a packet, from a bequest), it is pinned,
   and then it is WALKED — one module open at a time, with the book it
   reads as a door, the practice as a door onto the Learning Desk, and
   what is left of it as a door onto today.
   ================================================================ */

import { state, data, persist, todayKey, logActivity, awardBadge } from '../entities.js';
import { blip, setHud } from '../main.js';
import { Store } from '../data/store.js';
import { esc, jsq, courseProse, checklistHTML } from './dom.js';
import { visBadge } from '../data/visibility.js';
import { parseCourse, courseFromLesson, courseStanding,
         courseSyllabus, moduleParts, moduleChecklist } from '../data/course-format.js';
import { moduleEvidence } from '../data/module-evidence.js';
import { BASELINE_QUESTIONS, buildDraftingPrompt, buildReadingPrompt, promptGaps, PROTOCOL_STEPS }
  from '../data/course-prompt.js';
import { STARTER_COURSES, starterCourse } from '../data/starter-courses.js';
import { lookupTerms } from '../data/lookup.js';
import { currentUser } from '../data/note-versions.js';
import { WORK_CHARTER } from '../data/charter.js';
import { AI, isAIActive, chatOptsFor } from '../ai/provider.js';
import { speak, stopSpeaking, isSpeaking, isPaused, ttsAvailable } from '../tts.js';
import { renderCourseTree } from './course-tree.js';
import { paintTree } from './tree-canvas.js';
import { growthOf, isFresh } from '../data/growth.js';
import { placeOf, courseState } from '../data/course-tree.js';
import { COMMONS_PACKETS } from '../data/commons-packets.js';
import { scenes } from '../scenes.js';
/* The desk where a module's practice is actually done. The Board offers the
   door; the desk owns the work — and both read the SAME checklistFor() below,
   because the two surfaces showing different numbers for one module is drift
   that has already bitten this code twice in one day. */
import { attemptsFor, workModuleHere, renderLearningDesk } from './learning-desk.js';
/* ⚠ ALIASED, and the alias is carried over rather than cleaned up. In
   overlays.js `canTake` collided with a local const inside renderGrove(); here
   there is nothing to collide with, but the ~1,400 moved lines say
   `canTakeToday(...)` and a move that also renames is no longer a move. */
import { canTake as canTakeToday, taskFromChecklist, activeTask } from '../data/daily-tasks.js';

/* Injected once, at import time in overlays.js — the ui/daily-tasks.js shape.
   Six things, and every one of them is genuinely not this room:
     hideAllOv/showOv  the panel frame, which overlays.js owns
     addCourse         the one door onto the board (see the header)
     notice            the residents' own noticing, downstream of your press
     closeDialog       leaving a conversation, when a plan is drafted from one
     safeUrl           a user-supplied href is not the same as escaped text */
let X = {};
export function initCourseBoard(deps) { X = deps || {}; }
const hideAllOv   = (...a) => X.hideAllOv(...a);
const showOv      = (...a) => X.showOv(...a);
const addCourse   = (...a) => X.addCourse(...a);
const notice      = (...a) => X.notice(...a);
const closeDialog = (...a) => X.closeDialog(...a);
const safeUrl     = (...a) => X.safeUrl(...a);

/* ----- Courses (the Course Board) ----- */
/* ----- Course Board — categories, search, and archiving (COURSE-BOARD-PLAN.md
   Stage 1). An orthogonal category axis, the same idea as the Library's own
   CATEGORIES, so the board stays browsable past a handful of courses; a
   search box that mirrors the Index panel's pattern; and a real archived
   state distinct from deletion — a walked-or-abandoned course is personal
   history worth keeping, matching this project's instinct that planner days,
   reading notes, and the activity log are all worth keeping. All local,
   personal; nothing here touches sharing (that's Stage 2). */
const COURSE_CATEGORIES = [
  {id:'all',      label:'All'},
  {id:'practice', label:'Practice'},
  {id:'study',    label:'Study'},
  {id:'skill',    label:'Skill'},
  {id:'work',     label:'Work'},
  {id:'health',   label:'Health'},
  {id:'personal', label:'Personal'},
];
const courseCatLabel = id => (COURSE_CATEGORIES.find(c=>c.id===id) || COURSE_CATEGORIES[COURSE_CATEGORIES.length-1]).label;
/* The ids a `category: "Skill"` line may resolve to, DERIVED from the list
   above rather than restated — data/course-format.js is pure and is handed
   this rather than keeping its own copy. */
/* EXPORTED for the demo shelf, which stayed in overlays.js and still has to
   build a course the same way this room does. */
export const COURSE_CAT_IDS = COURSE_CATEGORIES.filter(c=>c.id!=='all').map(c=>c.id);

/* courseProse lives in ui/dom.js now, beside the escaping it depends on —
   the Learning Desk renders the same kind of text and a second copy is the
   drift rule 4 exists for. */
/* One badge, from the record's contents and never from its `standard` claim.
   A checklist is a legitimate thing to keep — this says which it is, it does
   not say one is a failed version of the other. */
/* ================================================================
   THE BOARD EXPLAINS ITSELF. The steward, 2026-08-14:

     "When someone opens the Board, it must be obvious: how to bring a
      course in, how to draft a high-standard course, what the steps are.
      No hidden menus, no 'figure it out from a placeholder.'"

   Three steps, and ONE function so the Board's empty state and the
   Receive panel cannot drift into telling a person two different things.
   `where` only changes which step is emphasised — never the content,
   because two versions of "how this works" is how a wrong one survives.
   ================================================================ */
/* THREE CHOICES, one sentence each. The steward, after looking at the first
   version of this — which was three paragraphs in a bordered box:

     "Right now too much is presented as big blocks of text. That makes the
      path feel heavy even when the daily work is small... one clear next
      action at a time."

   So the doors are the same three and the reading is gone. `where` decides
   the SIZE, never the content: three cards where there is room for them, one
   line above a board you are already working on. Two versions of "how this
   works" is how a wrong one survives, so both come out of this function. */
/* The seven, one line each with the detail folded behind it. Kept as data so
   the panel cannot drift from plans/HIGH-STANDARD-COURSE-CREATION-GUIDE.md by
   a paragraph at a time. */
const COURSE_STANDARD_PIECES = [
  ['Opening intention', 'The real question that makes the work worth doing, written before any modules exist and kept visible.'],
  ['Baseline', 'Where <i>you</i> are on the day you start. It travels with the course, so the next reader learns what the work costs somebody starting there.'],
  ['Theoretical minimum', 'The few load-bearing things you must rebuild from scratch rather than recall. Cut hard.'],
  ['A daily commitment', 'One real focused action on the days you commit to. The repetition engine, and deliberately uncomfortable.'],
  ['Structured modules', 'Real prose, not bullets — each with a practice that forces doing, a reflection, and an artifact.'],
  ['A final gate', 'The minimum from a blank page, evidence it works in the open, and explaining it to more than one kind of person.'],
  ['Transmission', 'Polished so somebody can walk it without you present. That is the version worth leaving behind.'],
];
const COURSE_DOORS = [
  { icon:'📥', label:'Bring a course in',       hint:'Paste it, or drop the file here or at the book table.', go:"openReceiveCourse('paste')" },
  { icon:'✍',  label:'Draft a high-standard one', hint:'Four questions, then a prompt for any chat model.',     go:"openReceiveCourse('draft')" },
  { icon:'📐', label:'What "high-standard" means', hint:'The seven pieces, briefly.',                            go:'openCourseStandard()' },
];
/* ================================================================
   ★ THE SEVEN STEPS, SHOWN TO THE PERSON (2026-09-05).

   The steward, asked what would raise the bar for people writing their own
   courses: *"We have all the tools in place... what we'll actually do it is
   making the process streamlined in between utilizing all the tools in the
   Sand Pavilion and developing a workflow that is easy to get attached to."*

   He was exactly right, and there is one variable that proves it.
   PROTOCOL_STEPS in data/course-prompt.js is the seven-step authoring protocol,
   and until today it had ONE CALLER: the function that builds a prompt handed
   to a model. Its own comment says it was "handed to nobody". **The model was
   told the seven steps and the person never was**, while 783 lines of real
   workflow sat in PROTOCOLS.md outside the app entirely.

   ⚠ DERIVED FROM THE SAME CONSTANT THE PROMPT USES. A hand-typed copy of the
   steps on screen is rule 4's exact shape, and it would drift from the prompt
   and from the manual within a month — the three would then be teaching three
   different protocols. npm test fails if this table and PROTOCOL_STEPS ever
   stop being the same length.

   WHAT THE TABLE ADDS is the half a prompt does not need: which tool in this
   Pavilion does this step, and whether the Pavilion can carry it or you must.
   `ours:false` is not an apology — steps 1 and 2 are the ones that make the
   course yours, and a machine doing them is how you get a course nobody
   chose. */
const PROTOCOL_TOOLS = [
  { ours:false, tool:'You, before anything else',
    how:'Four questions on the drafting screen get this out of you — but the answers are yours.',
    door:"openReceiveCourse('draft')", label:'✍ The four questions' },
  { ours:true,  tool:'Your shelf',
    how:'What the course reads has to be gettable. The Pavilion checks your shelf and says plainly what is missing.',
    door:'openBookIntake()', label:'📥 Bring a book in' },
  { ours:true,  tool:'A model, local or otherwise',
    how:'Copy the prompt into any chat window, or draft in-app if you have a model connected.',
    door:"openReceiveCourse('draft')", label:'📋 The drafting prompt' },
  { ours:true,  tool:'A model, then you',
    how:'The body is the teaching. Whatever a model writes, you are the one who has to stand behind it.',
    door:"openReceiveCourse('paste')", label:'📥 Bring the reply back' },
  { ours:false, tool:'The Learning Desk',
    how:'A practice nobody has done is a guess. Walk your own modules before you hand them to anyone.',
    door:'openLearningDesk()', label:'🧠 The Learning Desk' },
  { ours:false, tool:'The ready-for-others list',
    how:'It sits open on any full course you wrote, and names what the standard still asks for.',
    door:'openCourses()', label:'📋 Your courses' },
  { ours:false, tool:'The Commons Table',
    how:'A packet is a file you hand somebody. Nothing uploads and nothing moves by itself.',
    door:'openCommonsTable()', label:'🏛 The Commons Table' },
];
function protocolBlock(){
  /* If the two lists ever diverge, show only what both agree on rather than
     rendering an undefined row — and npm test has already failed by then. */
  const n = Math.min(PROTOCOL_STEPS.length, PROTOCOL_TOOLS.length);
  return `<details id="courseProtocol" style="margin-top:16px">
    <summary class="meta" style="cursor:pointer;color:#ffd98a">📐 The whole arc — seven steps, and which
      tool does each</summary>
    <div class="meta" style="margin-top:6px">This is the same protocol the drafting prompt hands a
      model. You are entitled to it too.</div>
    ${Array.from({length:n}, (_,i)=>{
      const t = PROTOCOL_TOOLS[i];
      return `<div class="card" style="cursor:default;margin-top:8px">
        <div class="t">${i+1} · ${esc(PROTOCOL_STEPS[i])}</div>
        <div class="meta" style="margin-top:4px">${t.ours
          ? 'The Pavilion can carry this'
          : '<b>Yours</b> — nothing here can do it for you'} · ${esc(t.tool)}</div>
        <div class="s" style="margin-top:4px">${esc(t.how)}</div>
        <div class="row" style="margin-top:7px"><button class="btn ghost"
          style="font-size:11px;padding:3px 9px" onclick="${t.door}">${t.label}</button></div>
      </div>`;
    }).join('')}
  </details>`;
}

function courseGuidanceBlock(where){
  if(where==='compact'){
    return `<div class="row" id="courseGuide" style="margin:12px 0 4px;gap:6px;flex-wrap:wrap">
      ${COURSE_DOORS.map(d=>`<button class="btn ghost" style="font-size:11.5px;padding:5px 11px"
        onclick="${d.go}" title="${esc(d.hint)}">${d.icon} ${esc(d.label)}</button>`).join('')}
    </div>`;
  }
  return `<div id="courseGuide" style="margin-top:14px;display:flex;gap:9px;flex-wrap:wrap">
    ${COURSE_DOORS.map(d=>`<button class="btn ghost" onclick="${d.go}"
      style="flex:1 1 210px;text-align:left;padding:14px 15px;line-height:1.45">
      <div style="font-size:15px;color:#ffd98a">${d.icon} ${esc(d.label)}</div>
      <div class="s" style="margin-top:4px;opacity:.82;font-weight:normal">${esc(d.hint)}</div>
    </button>`).join('')}
  </div>`;
}

/* ================================================================
   THE BOARD OPENS ON A TREE (2026-09-26), and the map it replaces.

   The 2026-08-14 map (TRACK → COURSE → MODULE, laid out by renderTreeGraph)
   answered "explore things in branches like a tree" with the only structure
   the courses had then: a free-text track each. Two things were wrong with it,
   and neither could be fixed inside it:
     · it drew PINNED courses only, behind `shown.length>1`, so on a fresh save
       there was nothing to draw. The person a tree is for could never see it.
     · a track is the author's own label, so three courses made three one-card
       columns. There was no notion of fundamentals, and so no trunk.

   The tree (data/course-tree.js) is a shared shape that exists before the
   courses do, and ui/course-tree.js draws it. This file decides only what
   hangs on it — derived on every render, and nothing here writes to the save.

   TWO TREES FROM ONE SKELETON. See the header of ui/course-tree.js.
   ================================================================ */
const STARTER_PARSED = {};
function starterLesson(sc){
  if(!(sc.id in STARTER_PARSED)){
    const r=parseCourse(sc.text,{user:'the Pavilion'});
    STARTER_PARSED[sc.id]=r.ok?r.lesson:null;
  }
  return STARTER_PARSED[sc.id];
}
const titleKey = t => String(t||'').trim().toLowerCase();
/* A course pinned before `branch:` existed carries none. If it is a starter by
   title it takes the starter's place — the title match data/course-tree.js
   already owns up to — and otherwise it hangs on "Your own". */
function placeOfCourse(c){
  if(c.branch) return placeOf(c);
  const sc=STARTER_COURSES.find(x=>{ const L=starterLesson(x); return L && titleKey(L.title)===titleKey(c.title); });
  return placeOf(sc?starterLesson(sc):c);
}
const stateOfCourse = c => courseState({ pinned:true, steps:c.steps });
/* Where you are on a course you are walking — the module, not a score.
   "walking" alone read oddly on a course at 0 of 6 (second blind look). */
function whereIn(c){
  if(stateOfCourse(c)!=='walking') return '';
  const steps=c.steps||[]; const i=steps.findIndex(s=>!s.done);
  return i<0 ? '' : `on ${courseStanding(c).full?'module':'step'} ${i+1} of ${steps.length}`;
}
/* YOUR TREE: what you are walking, or have walked. An archived course stays
   on it if you walked it: the archive is where finished paths collect, and a
   finished one is exactly what your tree is for. */
export function myTreeFruit(){
  return data.courses
    .filter(c=>!c.archived || stateOfCourse(c)==='walked')
    .map(c=>({ place:placeOfCourse(c), title:c.title, state:stateOfCourse(c), go:`openCourse(${Number(c.id)})`,
               where:whereIn(c), from: courseStanding(c).full ? '' : 'your checklist' }));
}
/* THE COMMONS: every course that has reached this machine — what the Pavilion
   ships and every course packet received or handed on. One entry per title.
   A course you have pinned shows how far YOU are along it: the one place the
   two trees touch. */
export function commonsTreeFruit(){
  const pinned={}; for(const c of data.courses) pinned[titleKey(c.title)]=c;
  const st = t => pinned[titleKey(t)] ? stateOfCourse(pinned[titleKey(t)]) : 'could';
  const at = t => pinned[titleKey(t)] ? whereIn(pinned[titleKey(t)]) : '';
  const seen=new Set(); const out=[];
  for(const sc of STARTER_COURSES){
    const L=starterLesson(sc); if(!L) continue;
    seen.add(titleKey(L.title));
    out.push({ place:placeOf(L), title:L.title, state:st(L.title), where:at(L.title), go:`previewStarter('${sc.id}')`,
               from:'ships with the Pavilion' });
  }
  const g=data.commons||{};
  for(const p of [...COMMONS_PACKETS, ...(g.received||[]), ...(g.published||[])]){
    if(!p || p.kind!=='course' || seen.has(titleKey(p.title))) continue;
    seen.add(titleKey(p.title));
    out.push({ place:placeOf(p), title:p.title, state:st(p.title), where:at(p.title),
               go:`openCommonsTable();openPacket('${String(p.id).replace(/[^\w-]/g,'')}')`,
               from:(g.published||[]).some(x=>x.id===p.id) ? 'you handed it on' : 'by '+(p.by||'unknown') });
  }
  return out;
}
/* Doors that are not courses but belong on the trunk: the walk is how this
   place works, and the Learning Tree's setup lessons are its first steps.
   Putting that curriculum ON this tree is the named next step — until then,
   a door, so the two trees are at least one press apart and say so. */
const TREE_EXTRAS = {
  'trunk.start': [
    { icon:'🚶', title:'A walk through the Pavilion', go:'openTutorial()', hint:'Five stages, from your first book to your first course' },
    { icon:'🛠', title:'Setting up — the Learning Tree', go:'openLearningTree()', hint:'Get a local AI running, add your first book' },
  ],
};
/* The roots are the Keep's own eight stones, derived — the same rule
   openFold() keeps, so a root can never name a fold that is not there. */
function treeFolds(){
  return ((scenes.keep&&scenes.keep.signs)||[]).filter(x=>x&&x.fold)
    .map(x=>({ id:x.fold, name:String(x.name||x.fold).replace(/^\d+\s*·\s*/,'').replace(/\s*\(.*\)\s*$/,'')
                 .toLowerCase().replace(/(^|\s)\S/g,ch=>ch.toUpperCase()) }));
}
/* What the painter hangs on the wood. YOUR tree grows from what you made
   (data/growth.js); the commons from the courses that have reached you. */
function treeItems(tab){
  if(tab==='mine'){
    const today=todayKey();
    return growthOf(data, { courseBranch:placeOfCourse, bookTitle:s=>{ const d=Store.getDoc(s); return d&&d.title; } })
      .map(g=>({ ...g, fresh:isFresh(g, today) }));
  }
  return commonsTreeFruit().map(f=>({ id:'cm:'+f.title, place:f.place, title:f.title,
    grows: f.state==='could' ? 'could' : f.state==='walking' ? 'blossom' : 'fruit' }));
}
/* The painter measures the page, and a panel still hidden behind
   showOv() has no size yet — so it waits for a frame that has one. */
function paintWhenShown(host, opts, tries){
  if(!host || !host.isConnected) return;
  if(!host.offsetHeight && (tries||0)<30){ requestAnimationFrame(()=>paintWhenShown(host, opts, (tries||0)+1)); return; }
  paintTree(host, opts);
}
function centreTree(){
  const wrap=document.querySelector('#coursePanel .treeWrap');
  if(!wrap || wrap.dataset.centred || wrap.scrollWidth<=wrap.clientWidth) return;
  wrap.scrollLeft=(wrap.scrollWidth-wrap.clientWidth)/2; wrap.dataset.centred='1';
}
const COURSE_TABS = [['mine','🌳 Your tree'], ['commons','🌍 The commons'], ['list','☰ The list']];
/* Where the Board opens: on YOUR tree once you have anything on it, and on the
   commons before that — a fresh save's own tree is a trunk and nothing else,
   which is honest but is not where somebody new should land. Pressing a tab
   overrides it for the session. */
function courseTab(){
  if(state.courseTab) return state.courseTab;
  return data.courses.some(c=>!c.archived) ? 'mine' : 'commons';
}
const TREE_META = {
  mine: 'Your own tree — what you have actually walked. It grows only where you have been; the faint branches are the rest of the shape, waiting for you.',
  commons: 'The commons — the whole shape of what people learn, and every course that has reached you. People grow this one together. A bare branch is waiting for somebody\'s first course.',
};

const standingBadge = c => {
  const st = courseStanding(c);
  return st.full
    ? `<span class="badge lic" title="Modules with real explanatory text, an opening intention and a stated outcome.">📘 full course</span>`
    : `<span class="badge" title="A checklist you keep for yourself. Not a claim about finished, transmissible work.">personal tracking</span>`;
};
export function setCourseSearch(v){
  state.courseSearch=v; renderCourses();
  // a full innerHTML rebuild drops the cursor from the box that triggered it;
  // re-focus and restore the caret, exactly as the Index search does
  const inp=document.getElementById('courseSearch');
  if(inp){ inp.focus(); inp.setSelectionRange(v.length, v.length); }
}
export function clearCourseSearch(){ state.courseSearch=''; renderCourses(); }
export function setCourseCategory(id){ state.courseCat=id; state.courseSearch=''; renderCourses(); }
export function toggleArchivedView(){ state.courseShowArchived=!state.courseShowArchived; state.courseSearch=''; renderCourses(); }
export function archiveCourse(id){
  const c=data.courses.find(x=>x.id===id); if(!c) return;
  c.archived=!c.archived; persist(); setHud();
  logActivity((c.archived?'Archived':'Restored')+' course: "'+c.title+'".');
  blip(c.archived?392:523,.06,'sine',.03);
  state.courseView={mode:'list'}; renderCourses();
}
export function openCourses(){
  state.ui='courses'; hideAllOv();
  state.courseView={mode:'list',id:null};
  state.courseSearch=''; state.courseShowArchived=false; state.courseCat=state.courseCat||'all';
  renderCourses(); showOv('courseOv');
}
/* EXPORTED so a room that changed a course can redraw the board it is
   standing on — the Inheritance Hall does exactly that. */
/* ================================================================
   ★ THE MODULE AS A ROOM (2026-09-04).

   Until today the open module rendered `courseProse(s.body)` — the entire
   module as one undifferentiated wall of prose. The labels its author wrote
   were in there, as bold text, doing nothing: the objective, the teaching, the
   practice, the reflection and the artifact all ran together at one size in one
   colour, and the thing you were supposed to DO looked exactly like the thing
   you were supposed to READ.

   The steward's whole complaint about the Board was that it "reads as a list,
   not a place you enter". This is the fix, and note what it is NOT: no new
   content, no new field, nothing asked of any author. `moduleParts()` already
   knew every one of these labels — it just had nowhere to put them.

   THREE RULES:

   1 · THE AUTHOR'S ORDER, NEVER OURS. `parts.order` is the order they appear
       in the body. A module that puts the practice before the reading meant
       that, and a renderer that sorts by its own table is editing somebody
       else's teaching.
   2 · EVERYTHING IS RENDERED ONCE. `intro` (whatever came before the first
       label) plus the parts, and never the raw body as well — npm test holds
       that they reconstruct against the real Junior EE file. Printing both is
       exactly the bug found on 2026-08-15 by looking at a screenshot: the same
       paragraph on screen twice.
   3 · AN UNKNOWN SHAPE FALLS BACK TO THE OLD ONE. A module with no labels has
       everything in `intro` and renders precisely as it did before today, which
       is what makes this safe for every course pinned before today.

   The BODY gets the Reader's own `--read-size` and `--read-lead`. Not its ink
   and not its parchment — this is a board, not a book — but a person reading a
   module and a person reading a page are doing the same thing with their eyes,
   and those two tokens were made shared in August for that reason. */
const ROOM_PARTS = {
  objective:  { icon:'🧭', label:'What this module is for' },
  theory:     { icon:'🧠', label:'The theoretical minimum — rebuild these from a blank page' },
  bodyText:   { icon:'',   label:'' },                       // the teaching text: no heading, it IS the room
  resources:  { icon:'📚', label:'Go through this first' },
  practice:   { icon:'✍',  label:'Practice — the part you actually do' },
  reflection: { icon:'🤔', label:'Reflection' },
  artifact:   { icon:'🔨', label:'What you end up holding' },
  byTheEnd:   { icon:'🎯', label:'By the end of this module' },
  repeat:     { icon:'📅', label:'How often' },
};
/* ★ THE PATH, SO YOU ALWAYS KNOW WHERE YOU ARE (2026-09-04).

   One module is open and the rest are collapsed — right, and decided long ago
   ("nine modules of real prose all expanded is a document, not a course you are
   walking"). What it cost was position: a progress bar says how MUCH, never
   WHERE, and on a nine-module course the open one is somewhere down a scroll
   with no sense of the shape around it.

   DERIVED, AND NOTHING IS STORED. The pips come from `c.steps` and
   `openModuleOf()` — the same derivation the module list itself uses, so the
   rail cannot disagree with the room below it about which one is open.

   ⚠ NOTHING HERE LOCKS. Every pip is pressable, including ones far ahead. This
   is a map, not a gate: the Pavilion's rule is that the gate is on the claim
   and never on the learning, and reading ahead in a course you own is not a
   claim about anything.

   ⚠ AND A THIN CHECKLIST NEVER GROWS ONE. A three-line list has no path to
   show, and a rail over it would be ceremony — the caller passes only courses
   with a real module in them. */
function pathRail(c, openMod){
  const steps = (c && c.steps) || [];
  if(steps.length < 2 || !steps.some(s=>s && s.body)) return '';
  return `<div class="row" id="coursePathRail" style="margin-top:9px;gap:4px;flex-wrap:wrap;align-items:center">
    ${steps.map((s,i)=>{
      const here = i===openMod;
      const col = here ? '#ffd98a' : s.done ? '#7fa36b' : '#8a7a63';
      return `<button class="btn ghost" title="${esc(s.title||('Module '+(i+1)))}"
        onclick="openCourseModule(${c.id},${i})"
        style="font-size:10.5px;padding:2px 7px;min-width:26px;border-color:${col};color:${col}
               ${here?';background:#2a2013':''}">${s.done?'✓':(i+1)}</button>`;
    }).join('')}
    <span class="meta" style="margin-left:6px;opacity:.7">${
      openMod>=0 && steps[openMod] ? esc(steps[openMod].title||('Module '+(openMod+1))) : ''}</span>
  </div>`;
}

/* ★ WHAT YOU MADE, AND WHERE YOU PUT IT (2026-09-04).

   `**Artifact:**` has been in every high-standard module since the format was
   written, and it was the one part of the contract with nowhere to answer. The
   checklist listed it under "yours to say — nobody can check them for you",
   correctly, and then offered no way to say it. So the module asked you to
   build a motor and the Pavilion had no idea whether you had.

   ⚠ IT STAYS UNCOUNTED. This does not tick anything, does not enter the "N of
   M", and does not mark the module done. A link is not a motor — the machine
   is recording what you told it, not verifying it, and the moment a pasted URL
   starts completing a module the checklist is measuring typing. Rule 9's whole
   point: the numbers do not judge you.

   ONE PRESS, never an autosave. It is a write into the visitor's record, so
   rule 9 question 1 applies and there is a button. */
const artKey = (c, i) => String(c.id) + ':' + i;
function artifactOf(c, i){
  return (data.courseArtifacts && data.courseArtifacts[artKey(c, i)]) || '';
}
export function saveCourseArtifact(id, i){
  const c=data.courses.find(x=>x.id===id); if(!c) return;
  const el=document.getElementById('cArt'+i); if(!el) return;
  const v=el.value.trim();
  if(!data.courseArtifacts) data.courseArtifacts={};
  /* Clearing it is a real thing to want — you moved the file, or you were
     wrong about what you had. Delete rather than store an empty string, so
     "have I answered this" is one question with one answer. */
  if(v) data.courseArtifacts[artKey(c, i)]=v;
  else delete data.courseArtifacts[artKey(c, i)];
  persist();
  logActivity(v ? 'Linked what "'+(c.steps[i]||{}).title+'" asked you to make.'
                : 'Cleared the artifact on "'+(c.steps[i]||{}).title+'".');
  /* ⚠ NO BADGE HERE, and the badge guard is what stopped it. The first version
     fired 'first-artifact' from this press; its description is "Finish a module
     that asked you to make something, HAVING WORKED IT YOURSELF", and pasting a
     link is not that — it is not even necessarily true that anything was made.
     Awarding it here would have made the badge's own sentence false, which is
     precisely the failure the guard names (first-note once said "add a note in
     the Reader" while firing for planting a bequest). It still fires where it
     always did: marking the module done with an attempt kept. */
  blip(v?784:520,.06);
  renderCourses();
}
/* The slot, drawn under the Artifact part and nowhere else — a module that
   does not ask for one does not grow an empty box. */
function artifactSlot(c, i){
  const have=artifactOf(c, i);
  return `<div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">
    <input type="text" id="cArt${i}" value="${esc(have)}" style="flex:1;min-width:220px"
      placeholder="a link, a file path, or one line saying where it is">
    <button class="btn ghost" style="font-size:11px;padding:4px 10px"
      onclick="saveCourseArtifact(${c.id},${i})">${have?'Update':'I made this'}</button>
  </div>
  <div class="meta" style="margin-top:4px;opacity:.75">${have
    ? 'Kept on this machine, and never inside a course you hand on. It ticks nothing — nobody can check this for you.'
    : 'Nothing here yet. This is yours to say, and saying it does not mark the module done.'}</div>`;
}

function moduleRoom(s, c, i){
  const p = moduleParts(s && s.body);
  const bodyStyle = 'margin-top:6px;font-size:var(--read-size);line-height:var(--read-lead);color:#e9ddc6';
  const out = [];
  /* Whatever the author wrote before naming anything. On a module with no
     labels this is the whole of it, and this is the ONLY branch that runs. */
  if(p.intro) out.push(`<div class="stepBody" style="${bodyStyle}">${courseProse(p.intro)}</div>`);
  for(const key of (p.order || [])){
    const meta = ROOM_PARTS[key];
    /* A label this room has no entry for still gets rendered — silently
       dropping a part would be the "stored but invisible" failure this whole
       change is about, and PART_LABELS can grow without anyone remembering to
       come back here.

       ★ AND AN AUTHOR'S OWN LABEL KEEPS ITS NAME. moduleParts() captures any
       `**Something:**` it does not recognise under an `x:`-prefixed key — the
       fix for `**Reading (optional):**`, which was shipping invisible in a real
       course. The heading is the author's word, because they chose it. */
    const own = key.startsWith('x:') ? key.slice(2) : '';
    const head = own
      ? `<div class="meta" style="margin:14px 0 2px;color:#c9a86a">${esc(own)}</div>`
      : meta && meta.label
      ? `<div class="meta" style="margin:14px 0 2px;color:#c9a86a">${meta.icon} ${esc(meta.label)}</div>` : '';
    if(key === 'bodyText' || !meta){
      /* ⚠ EXTRA AIR, AND IT CAME FROM THE SCREENSHOT. The teaching text is the
         one part with no heading — deliberately, it IS the room — but that left
         it separated from the objective above it by an ordinary paragraph gap,
         so "what this module is for" and "here is the physics" read as one
         continuous passage. Nothing in the markup was wrong; it just looked
         wrong, which is the only way this kind of thing is ever found. */
      out.push(head + `<div class="stepBody" style="${bodyStyle}${head?'':';margin-top:16px'}">${courseProse(p[key])}</div>`);
    } else {
      out.push(head + `<div class="stepBody" style="margin-top:2px;font-size:13.5px;line-height:1.6;color:#e2d5bd">${courseProse(p[key])}</div>`
        + (key === 'artifact' && c ? artifactSlot(c, i) : ''));
    }
  }
  return out.join('');
}

export function renderCourses(){
  const el=document.getElementById('coursePanel');
  const v=state.courseView;
  el.classList.remove('treeWide');
  const tab=courseTab();
  const tabsHTML=`<div class="courseTabs">${COURSE_TABS.map(([k,l])=>
    `<button class="btn ${tab===k?'':'ghost'}" onclick="setCourseTab('${k}')">${l}</button>`).join('')}</div>`;
  if(v.mode==='list' && tab!=='list' && !state.courseShowArchived){
    const archivedN=data.courses.filter(c=>c.archived).length;
    el.classList.add('treeWide');
    el.innerHTML = `
      <button class="xbtn" onclick="closeUI()">Esc ✕</button>
      <h2>The Course Board ${tab==='mine'?visBadge('private'):''}<button class="btn ghost" style="font-size:11px;padding:2px 8px;margin-left:6px" onclick="openCommonsTable()" title="Share one at the Commons Table, in the Cafe">🤝 share one</button></h2>
      ${tabsHTML}
      <div class="meta" style="margin-top:6px">${esc(TREE_META[tab])}</div>
      ${renderCourseTree({ view:tab, fruit: tab==='mine' ? myTreeFruit() : commonsTreeFruit(),
                           extras:TREE_EXTRAS, folds:treeFolds(), selected:state.courseTreeSel||'' })}
      ${courseGuidanceBlock('compact')}
      <div class="row" style="margin-top:10px">
        <button class="btn" onclick="newCourseForm()">+ Pin a simple checklist</button>
        ${isAIActive()?'<button class="btn ghost" onclick="newCourseAIForm()">✨ Draft with AI</button>':''}
        ${archivedN?`<button class="btn ghost" onclick="setCourseTab('list');toggleArchivedView()">🗄 Archived (${archivedN})</button>`:''}
      </div>`;
    /* On a screen narrower than the drawing, the wrapper scrolls sideways —
       and it opens on the TRUNK, not on the left edge of the crown, because
       the trunk is where a person starts. */
    /* Next frame: openCourses() renders BEFORE it shows the overlay, and a
       hidden wrapper has no width to centre in (seen at 400px, 2026-09-26). */
    if(typeof requestAnimationFrame==='function'){
      requestAnimationFrame(centreTree);
      paintWhenShown(el.querySelector('.treeInner'), { view:tab, items:treeItems(tab) }, 0);
    } else centreTree();
    return;
  }
  if(v.mode==='list'){
    const q=(state.courseSearch||'').trim().toLowerCase();
    const cat=state.courseCat||'all';
    const showArch=!!state.courseShowArchived;
    const active=data.courses.filter(c=>!c.archived);
    const archived=data.courses.filter(c=>c.archived);
    const pool=showArch?archived:active;
    const counts={}; active.forEach(c=>{ const k=c.category||'personal'; counts[k]=(counts[k]||0)+1; });
    /* ---- HOW MUCH STANDS BETWEEN ARRIVING AND SEEING YOUR FIRST COURSE ----

       Measured 2026-08-15 on a realistic board (one real course, three
       checklists): FOURTEEN controls above the first card, seven of them
       category chips on two wrapped rows, two of those reading `0`. A filter
       you cannot want to press — there is nothing behind it — drawn above the
       thing you came to read.

       So the row appears on the same rule the search box already uses at
       `>4`, rather than a second rule invented for it, and within the row only
       categories that actually hold something. Four courses need no filter.

       ⚠ AND THE FILTER GOES WITH THE ROW. Leaving `state.courseCat` applied
       while its control is off screen is a board silently hiding courses with
       nothing on screen to explain it — rule 5 exactly. `catRow` decides both,
       so the two cannot drift apart. */
    const catRow = !showArch && active.length>4;
    let shown=pool;
    if(q) shown=pool.filter(c=>c.title.toLowerCase().includes(q)||(c.why||'').toLowerCase().includes(q));
    else if(catRow && cat!=='all') shown=pool.filter(c=>(c.category||'personal')===cat);
    const card=c=>{
      const done=c.steps.filter(s=>s.done).length, pct=c.steps.length?Math.round(done/c.steps.length*100):0;
      return `<div class="card" onclick="openCourse(${c.id})">
        <div class="t">${esc(c.title)} <span class="badge">${esc(courseCatLabel(c.category||'personal'))}</span> <span class="badge lic">${done}/${c.steps.length} ${courseStanding(c).full?'modules':'steps'}</span> ${standingBadge(c)}</div>
        ${/* TWO LINES, then an ellipsis. A real course's `why` is its purpose
              line and runs a full paragraph — four lines of prose on a LIST
              card, which turns "which one am I walking" into reading. The
              whole of it is one press away and repeated at the top of the
              course, so nothing here is the only copy. */''}
        <div class="s" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(c.why||'')}${c.due?' · due '+esc(c.due):''}</div>
        <div class="prog"><div style="width:${pct}%"></div></div>
      </div>`;
    };
    /* An empty board used to say "The board is bare. Pin your first path." —
       true, and it told you nothing about how. The guidance block below is the
       empty state now; this sentence only covers the cases where the board is
       not actually empty, just filtered. */
    const emptyMsg = q ? 'No course matches that search.'
      : showArch ? 'No archived courses yet — finished or set-aside paths will collect here.'
      : (catRow && cat!=='all') ? 'No courses in this category yet.'
      : '';
    el.innerHTML = `
      <button class="xbtn" onclick="closeUI()">Esc ✕</button>
      <h2>The Course Board${showArch?' · Archived':''} ${visBadge('private')}<button class="btn ghost" style="font-size:11px;padding:2px 8px;margin-left:6px" onclick="openCommonsTable()" title="Share one at the Commons Table, in the Cafe">🤝 share one</button></h2>
      ${showArch?'':tabsHTML}
      <div class="meta">Every course you have pinned, as a list. The board hands out nothing — the work you do inside a course is the credential.</div>
      ${data.courses.length>4 ? `<input type="text" id="courseSearch" placeholder="Search your courses…"
        value="${esc(state.courseSearch||'')}" oninput="setCourseSearch(this.value)" style="margin-top:12px">` : ''}
      ${q ? `<div class="meta" style="margin:8px 0 0">Matching "${esc(state.courseSearch)}".
        <button class="btn ghost" style="font-size:11px;padding:3px 10px;margin-left:6px" onclick="clearCourseSearch()">✕ clear</button></div>` : ''}
      ${!catRow ? '' : `<div class="row" style="margin:12px 0${q?';opacity:.4':''}">
        ${COURSE_CATEGORIES.filter(c=>c.id==='all'||counts[c.id]).map(c=>{
          const n = c.id==='all' ? active.length : (counts[c.id]||0);
          return `<button class="btn ${c.id===cat&&!q?'':'ghost'}" style="font-size:11.5px;padding:6px 12px"
            onclick="setCourseCategory('${c.id}')">${esc(c.label)} <span class="badge">${n}</span></button>`;
        }).join('')}
      </div>`}
      ${/* THREE CARDS ON AN EMPTY BOARD, one line above a full one. Always
            present either way: a person with two checklists is exactly the one
            who has not found out a real course can live here, so hiding it
            once the board fills would hide it from whoever most needs it. */''}
      ${showArch?'':courseGuidanceBlock(shown.length?'compact':'cards')}
      ${shown.map(card).join('') || (emptyMsg?`<p>${emptyMsg}</p>`:'')}
      <div class="row" style="margin-top:16px">
        ${showArch
          ? `<button class="btn ghost" onclick="toggleArchivedView()">← Back to active courses</button>`
          : `<button class="btn" onclick="newCourseForm()">+ Pin a simple checklist</button>
             ${isAIActive()?'<button class="btn ghost" onclick="newCourseAIForm()">✨ Draft with AI</button>':''}
             ${archived.length?`<button class="btn ghost" onclick="toggleArchivedView()">🗄 Archived (${archived.length})</button>`:''}`}
      </div>`;
    if(q){ const inp=document.getElementById('courseSearch'); if(inp){ inp.focus(); inp.setSelectionRange(state.courseSearch.length, state.courseSearch.length); } }
  }
  else if(v.mode==='draftAI'){
    el.innerHTML = `
      <button class="xbtn" onclick="closeUI()">Esc ✕</button>
      <h2>Draft a Course with AI</h2>
      <div class="meta">Describe a goal and the assistant drafts a title, a reason, and a step-by-step
        outline. Nothing is saved until you review it on the next screen and choose to pin it.</div>
      <label>What's this course for?</label>
      <textarea id="ncGoal" rows="3" placeholder="e.g. A daily meditation and study practice I can actually stick to"></textarea>
      <div id="ncDraftMsg" class="meta"></div>
      <div class="row" style="margin-top:14px">
        <button class="btn" id="ncDraftBtn" onclick="draftCourseWithAI()">✨ Draft with AI</button>
        <button class="btn ghost" onclick="backToList()">← Back</button>
      </div>`;
  }
  else if(v.mode==='standard'){
    el.innerHTML = `
      <button class="xbtn" onclick="closeUI()">Esc ✕</button>
      <h2>📐 How high-standard courses work</h2>
      <div class="meta">A checklist you keep for yourself needs none of this and is a perfectly good thing
        to keep. This is the deal for anything you would hand to another person.</div>
      ${/* SEVEN LINES, expandable. The steward: "Keep it to the seven pieces in
            very compact form (expandable if needed). Do not paste large
            sections of the full Guide into the panel." The full Guide stays in
            plans/HIGH-STANDARD-COURSE-CREATION-GUIDE.md; this is the reminder
            you want at the moment you are about to draft, not the reading. */''}
      <div style="margin-top:12px">
        ${COURSE_STANDARD_PIECES.map(([t, s], i) => `<details style="border-bottom:1px solid #3a2f22;padding:7px 2px">
          <summary style="cursor:pointer;color:#ffd98a;font-size:13.5px">${i + 1} · ${esc(t)}</summary>
          <div class="meta" style="margin:5px 0 2px">${s}</div></details>`).join('')}
      </div>
      ${/* RULE 6, and it belongs on the screen rather than in a comment. The
            badge checks three of the seven; the other four have nowhere to
            live in a course record yet. Saying so is the difference between a
            standard and a sticker — and shortening this panel must not be the
            move that quietly drops it. */''}
      <div class="meta" style="margin-top:12px;padding:9px 12px;border-left:3px solid #8fb4d9;background:#161c24;border-radius:0 6px 6px 0">
        The <b>📘 full course</b> badge reads <b>three</b> of these off the course itself — an intention, a
        stated outcome, and modules with real text. <b>Baseline, theoretical minimum, the daily commitment
        and the final gate are not checked by anything yet</b>; they are yours to hold. A badge claiming all
        seven would be a sticker, not a standard.
      </div>
      <div class="row" style="margin-top:14px">
        <button class="btn" onclick="openReceiveCourse()">← Back</button>
        <button class="btn ghost" onclick="backToList()">All courses</button>
      </div>`;
  }
  else if(v.mode==='receive'){
    /* RECEIVE A COURSE. The drafting happens in a chat window beside the game
       — that is the steward's own leverage and this panel does not try to
       replace it. Its whole job is the hand-off: paste or drop what a model
       wrote, SEE what will land, and press once.

       Nothing reaches data.courses until that press (rule 9, question 1), and
       the parse problems are shown as the sentences parseCourse already
       writes, because a person whose file will not import needs to know which
       line to fix (rule 6). */
    const p=v.parsed;
    const st=p?courseStanding(courseFromLesson(p,{categories:COURSE_CAT_IDS})):null;
    /* ONE STEP ON SCREEN AT A TIME. `step` is null until a door is chosen, and
       then it is exactly one of paste / draft / starters. The first version put
       all three on one screen — a paste box, four questions with two-line
       hints, and a shelf — which is the density the steward objected to:
       "one clear next action at a time; everything else folded or one click
       away." The PREVIEW is the exception and travels with every step, because
       "Pin it to the board" is the one action that matters and must never be a
       step away from where you are. */
    const step=v.step||null;
    const backRow=`<div class="row" style="margin-top:12px">
      <button class="btn ghost" onclick="receiveStep('')">← Other ways in</button>
      <button class="btn ghost" onclick="backToList()">All courses</button></div>`;
    el.innerHTML = `
      <button class="xbtn" onclick="closeUI()">Esc ✕</button>
      <h2>Receive a Course</h2>
      ${!step?`
        <div class="meta">Nothing is saved until you have seen what it found and pressed.</div>
        ${courseGuidanceBlock('cards')}` : ''}
      ${step==='paste'?`
      <div class="meta">Paste what a chat window gave you, or open the file.</div>
      <textarea id="rcText" rows="11" spellcheck="false" placeholder="---
title: What you are teaching
purpose: Why it is worth the work
outcome: What a person can do at the end
---

## The first module

Real paragraphs. As many as it takes.

**Practice:** the thing they actually do."
        style="font-family:ui-monospace,Consolas,monospace;font-size:12px">${esc(v.text||'')}</textarea>
      <div class="row" style="margin-top:10px">
        <button class="btn" onclick="previewReceivedCourse()">Read it</button>
        <label class="btn ghost" style="cursor:pointer;margin:0">📂 Open a file…
          <input type="file" id="rcFile" accept=".md,.markdown,.txt" style="display:none"
                 onchange="receiveCourseFile(event)"></label>
      </div>
      ${v.problems&&v.problems.length?`<div id="rcProblems" style="margin-top:14px;padding:10px 13px;border-left:3px solid #c98a6a;background:#241812;border-radius:0 7px 7px 0">
        <div class="meta" style="margin:0 0 5px;color:#e8b48f">This will not import yet — ${v.problems.length===1?'one thing':v.problems.length+' things'} to fix:</div>
        <ul class="meta" style="margin:0;padding-left:18px">${v.problems.map(m=>`<li style="margin:3px 0">${esc(m)}</li>`).join('')}</ul>
      </div>`:''}
      ${backRow}` : ''}

      ${/* THE PROMPT BUILDER, and now it is the whole screen when chosen.
            Writes nothing and moves nothing, so it may be as fast as the
            machine can go (rule 9, question 3) — it is local string-building
            and a clipboard, with no connection and no key.
            The hints are PLACEHOLDERS now: a hint belongs inside the box it
            is about, not as a second line of prose above it. That alone took
            eight lines of grey text off this screen. */''}
      ${/* THREE BEATS, in the order the work actually happens. The steward:
            "have an idea, share with you, then you can help me figure out what
             topics to search for books and also how to draft a plan with
             ChatGPT or Grok."

            Reading comes BEFORE drafting and that ordering is the whole point:
            a course drafted before you know what you are reading names books
            it hopes exist; drafted after, it names the ones on your shelf.

              your idea → what to read → get the books → draft it → walk it

            Beat 2's shelf search is deterministic and instant (rule 7) — it is
            lookupTerms() and a substring match, no model and no connection. */''}
      ${step==='draft'?`
      <div id="rcDraft">
        <div class="meta">Three short beats. Nothing here needs a connection — the prompts are text you
          copy into whatever chat window you already have open.</div>

        <div style="margin-top:14px;font-size:15px;color:#ffd98a">① Your idea</div>
        <label style="margin-top:8px">What do you want to learn, and why does it matter to you?</label>
        <input type="text" id="rcGoal" value="${esc(v.goal||'')}"
          placeholder="e.g. Understand electronics well enough to build a motor that also generates">
        ${BASELINE_QUESTIONS.map(q=>`
          <label style="margin-top:9px">${esc(q.label)}</label>
          <input type="text" id="rcB_${esc(q.key)}" value="${esc((v.baseline||{})[q.key]||'')}"
            placeholder="${esc(q.hint)}">`).join('')}

        <div style="margin-top:18px;font-size:15px;color:#ffd98a">② What to read</div>
        <div class="meta" style="margin-top:4px">A course is only as good as what is behind it. Work out the
          reading first, bring the books in, and the course you draft next can name them.</div>
        <div class="row" style="margin-top:9px">
          <button class="btn ghost" onclick="findReadingForIdea()">🔎 What should I read?</button>
          ${v.reading?`<button class="btn" onclick="copyReadingPrompt()">📋 Copy the reading prompt</button>`:''}
        </div>
        <div id="rcReadMsg" class="meta" style="margin-top:7px"></div>
        ${v.reading?`<div id="rcReading" style="margin-top:9px;padding:10px 13px;border-left:3px solid #7fb069;background:#18200f;border-radius:0 7px 7px 0">
          ${v.reading.terms.length?`<div class="meta" style="margin:0">Searching your shelf for:
            ${v.reading.terms.map(t=>`<span class="badge">${esc(t)}</span>`).join(' ')}</div>`:''}
          ${v.reading.have.length?`<div class="meta" style="margin-top:7px"><b>You already own ${v.reading.have.length}
            ${v.reading.have.length===1?'book that touches':'books that touch'} this</b> — the reading prompt is told
            not to suggest ${v.reading.have.length===1?'it':'them'} again:</div>
            <ul class="meta" style="margin:4px 0 0;padding-left:18px">${v.reading.have.slice(0,8).map(t=>
              `<li style="margin:2px 0">${esc(t)}</li>`).join('')}</ul>`
            :`<div class="meta" style="margin-top:7px">Nothing on your shelf matches those words yet — which is
              exactly what the reading prompt is for.</div>`}
          <div class="meta" style="margin-top:9px;opacity:.8">Paste the reading prompt into any chat window, then
            bring what it names in through <b>📥 Bring a book in</b> — dropped files land on your shelf and are
            readable at once. <b>Protocol 1</b> in the manual lists where books can be had free and legally.</div>
        </div>`:''}
        ${v.readingText?`<div class="meta" style="margin-top:8px">Select it all and copy.</div>
          <textarea id="rcReadingOut" rows="9" readonly
            style="font-family:ui-monospace,Consolas,monospace;font-size:11.5px">${esc(v.readingText)}</textarea>`:''}

        <div style="margin-top:18px;font-size:15px;color:#ffd98a">③ Draft the course</div>
        <div class="row" style="margin-top:9px">
          <button class="btn" style="font-size:14px;padding:11px 18px" onclick="copyDraftingPrompt()">📋 Copy the drafting prompt</button>
          <button class="btn ghost" onclick="showDraftingPrompt()">Show it</button>
        </div>
        <div id="rcCopyMsg" class="meta" style="margin-top:7px"></div>
        ${v.promptText?`<div class="meta" style="margin-top:8px">Select it all and copy.</div>
          <textarea id="rcPromptOut" rows="10" readonly
            style="font-family:ui-monospace,Consolas,monospace;font-size:11.5px">${esc(v.promptText)}</textarea>`:''}
        ${(v.gaps||[]).length?`<ul class="meta" style="margin:8px 0 0;padding-left:18px;opacity:.75">${
          v.gaps.map(g=>`<li style="margin:2px 0">${esc(g)}</li>`).join('')}</ul>`:''}
        <div class="meta" style="margin-top:10px;opacity:.75">Paste it into Claude, ChatGPT, Grok or a local
          model — then bring the reply back through <b>📥 Bring a course in</b>.</div>
      </div>
      ${backRow}` : ''}

      ${/* THE EXEMPLARS LEAD NOW, and that is a change of mind worth recording.

            They lived UNDER THE PASTE BOX, which was itself a fix: the shelf
            had been its own step that nothing called, built and unreachable —
            the Lab's bug, committed twice in one day by the person who wrote
            the rule down. Putting it beside the paste box made it reachable.

            But reachable is not the same as leading. The steward, 2026-09-05,
            on what would raise the bar for authors: the tools are all here, and
            what is missing is the workflow between them. The strongest thing
            this panel can hand somebody who has never written a course is
            EXCELLENT WORK THEY CAN OPEN — reading one good course teaches more
            than seven bullet points do — and it was sitting below a text box,
            after the fold, reading as a fallback for people who could not
            manage the real way in. So it is on the front screen, first, with
            the seven steps under it. */''}
      ${!step&&STARTER_COURSES.length?`<div id="rcStarters" style="margin-top:18px">
        <div class="meta"><b>Start by reading one.</b> These are real courses that meet the standard,
          and opening one teaches more than any checklist can.
          <b>Nothing is pinned until you press.</b></div>
        ${STARTER_COURSES.map(sc=>{
          const r=parseCourse(sc.text,{user:currentUser()});
          if(!r.ok) return '';
          const c=courseFromLesson(r.lesson,{categories:COURSE_CAT_IDS});
          return `<div class="card" onclick="loadStarterCourse('${jsq(sc.id)}')">
            <div class="t">${esc(r.lesson.title)} ${standingBadge(c)}</div>
            <div class="s">${esc(String(r.lesson.purpose||r.lesson.summary||'').slice(0,150))}${String(r.lesson.purpose||r.lesson.summary||'').length>150?'…':''}</div>
            <div class="s" style="margin-top:4px;opacity:.7">${r.lesson.steps.length} modules · level ${esc(r.lesson.level)} · read it →</div>
          </div>`;
        }).join('')}
      </div>`:''}
      ${!step?protocolBlock():''}
      ${/* THE PREVIEW TRAVELS. It is not a step: wherever you are when a course
            has been read, "Pin it to the board" is right there. Putting the one
            action that matters behind a navigation would be the density
            problem solved by making the thing harder to reach. */''}
      ${p?`<div id="rcPreview" style="margin-top:14px;padding:11px 14px;border:2px solid #55432e;border-radius:8px;background:#1b140d">
        <div class="meta" style="margin:0 0 6px">What will land on the board:</div>
        <div style="font-size:15px;color:#ffd98a">${esc(p.title)}</div>
        <div class="meta" style="margin-top:5px">
          <span class="badge lic">${p.steps.length} ${st.full?'module':'step'}${p.steps.length===1?'':'s'}</span>
          ${standingBadge(courseFromLesson(p,{categories:COURSE_CAT_IDS}))}
          ${p.level?`<span class="badge">level ${esc(p.level)}</span>`:''}
          ${p.by&&p.by.who==='ai'?`<span class="badge">✨ drafted with ${esc(p.by.model||'a model')}</span>`:''}
        </div>
        ${p.purpose?`<div class="meta" style="margin-top:7px">${esc(String(p.purpose).slice(0,220))}${String(p.purpose).length>220?'…':''}</div>`:''}
        <ol class="meta" style="margin:9px 0 0;padding-left:20px">${p.steps.map(s=>
          `<li style="margin:2px 0">${esc(s.title)} <span style="opacity:.55">${(s.body||'').length} chars</span></li>`).join('')}</ol>
        ${st.missing.length?`<div class="meta" style="margin-top:8px;opacity:.8">It will import either way. ${st.missing.length} thing${st.missing.length===1?'':'s'} the standard would still ask for — you can see them on the course once it is pinned.</div>`:''}
        <div class="row" style="margin-top:12px">
          <button class="btn" onclick="confirmReceivedCourse()">Pin it to the board</button>
        </div>
      </div>`:''}`;
  }
  else if(v.mode==='new'){
    el.innerHTML = `
      <button class="xbtn" onclick="closeUI()">Esc ✕</button>
      <h2>Pin a New Course</h2>
      <div class="meta">${v.draftTitle
        ? '✨ Drafted by AI — review and edit anything below before pinning it.'
        : `One line per step. Add a practice after a |, and an optional link after a
        second | for anything the step points outward to:<br>
        <b>Read the Inner Chapters | one chapter each morning</b><br>
        <b>Learn indexing | read it front to back | https://use-the-index-luke.com/</b>`}</div>
      <label>Course title</label>
      <input type="text" id="ncTitle" value="${esc(v.draftTitle||'')}" placeholder="e.g. Four Weeks with the Breath">
      <label>Why this path (optional)</label>
      <input type="text" id="ncWhy" value="${esc(v.draftWhy||'')}" placeholder="What is this course for?">
      <label>Category — just for keeping the board browsable, not a claim about the course</label>
      <select id="ncCat" style="width:100%;background:#1b140d;border:2px solid #55432e;border-radius:7px;color:#f5e9d4;font-family:inherit;font-size:13.5px;padding:9px 11px">${COURSE_CATEGORIES.filter(c=>c.id!=='all').map(c=>
        `<option value="${c.id}" ${(v.draftCat||'personal')===c.id?'selected':''}>${c.label}</option>`).join('')}</select>
      <label>Steps — one per line</label>
      <textarea id="ncSteps" rows="7" placeholder="Sit ten minutes daily | breath counting
Read Anapanasati overview
Extend to fifteen minutes | note what changes
Write a logbook entry in the desk">${esc(v.draftSteps||'')}</textarea>
      <label>Due date (optional — entirely up to you)</label>
      <input type="date" id="ncDue" value="${esc(v.draftDue||'')}">
      <div class="row" style="margin-top:14px">
        <button class="btn" onclick="createCourse()">Pin to the board</button>
        <button class="btn ghost" onclick="backToList()">← Back</button>
      </div>`;
  }
  else if(v.mode==='detail'){
    const c=data.courses.find(x=>x.id===v.id); if(!c){ state.courseView={mode:'list'}; return renderCourses(); }
    const done=c.steps.filter(s=>s.done).length, pct=c.steps.length?Math.round(done/c.steps.length*100):0;
    const st=courseStanding(c);
    /* OPEN BY DEFAULT, and that is the requirement rather than a preference:
       the opening intention is required piece 1 of the standard and a course
       must not hide it. But LOOKING at the first real import showed the other
       half — the steward's intention runs 1,752 characters, which is a full
       screen, and Module 1 sat below the fold every single time the course was
       opened. Visible on arrival, one click to fold once you are working. */
    /* FOLDED AFTER THE FIRST TIME, which is the steward's correction to the
       first version: it used to unfold on every single open, so the intention
       you had already read pushed Module 1 below the fold forever. `introSeen`
       is written by openCourse(); absent means unseen, which is the right
       default for every course already on a board — no migration. */
    const introOpen = state.courseIntroOpen===true
      || (state.courseIntroOpen!==false && !c.introSeen);
    const openMod = openModuleOf(c);
    /* ---- THE SAME PARAGRAPH, TWICE, AND NOBODY SAW IT UNTIL A SCREENSHOT ----

       LOOKING at an open course on 2026-08-15: the purpose ran as four lines
       of `.meta` under the title, and then the syllabus box directly beneath
       opened with the identical four lines. Two hundred words of duplicate
       prose before "0 of 9 modules", and Module 1 starting at y=526.

       Neither surface was wrong on its own — the syllabus is where "what is
       this course" belongs, and the meta line predates it by a day. This is
       what rule 2 is for: no amount of reading the code says "that paragraph
       is on screen twice", and the picture says it instantly.

       DERIVED, not deleted. `syllabusHere` decides once whether the syllabus
       is going to say it, and the meta line takes it only when the syllabus
       will not. A checklist keeps its `why` exactly where it has always been.

       AND THE SYLLABUS IS FOR A FULL COURSE ONLY. On a three-line checklist
       it rendered "The syllabus · 2 modules · no length stated" — a heading
       promising a syllabus over a course that has none, which is worse than
       the absence. `st.full` is the same test the badge already uses. */
    const syl = courseSyllabus(c, syllabusOwned);
    const syllabusHere = st.full && !!syl.modules;
    const metaWhy = (!syllabusHere && c.why) ? esc(c.why)+' · ' : '';
    el.innerHTML = `
      <button class="xbtn" onclick="closeUI()">Esc ✕</button>
      <h2>${esc(c.title)}${c.archived?' <span class="badge">archived</span>':''} ${standingBadge(c)}</h2>
      <div class="meta">${metaWhy}begun ${esc(c.begun)}${c.due?' · due '+esc(c.due):''} · ${esc(courseCatLabel(c.category||'personal'))}${c.level?' · level '+esc(c.level):''}${c.track?' · '+esc(c.track):''}</div>
      ${/* ONE FOLD FOR EVERYTHING ABOUT THE COURSE, rather than four stacked
            paragraphs above the work. Outcome, prerequisites, baseline and the
            intention are all "what this course is"; the modules are "what you
            do". Looking at the first version showed them competing: three meta
            paragraphs plus a screen-tall intention, and Module 1 nowhere near
            the fold on the very first open.

            Open the first time you meet a course — the intention is required
            piece 1 and must not be hidden — and folded every time after, with
            its heading still there. */''}
      ${(function(){
        /* ★ THE SYLLABUS, FIRST. The steward, after building his first real
           course: "there should be like a syllabus in the beginning first…
           what the course would be, how long it would take, what kind of
           material we cover and what are you expected to do."

           Almost all of it is DERIVED from the modules — the texts they read,
           the practices and artifacts they ask for — so an author writes
           nothing twice and the syllabus cannot drift from the course. Only
           "how long" is authored, because only that cannot be counted.

           It also answers the knowledge-imports question in the same breath:
           "reads 5 texts — you have 4". It REPORTS, and never gates. */
        if(!syllabusHere) return '';
        const bits=[];
        bits.push(`<b>${syl.modules}</b> module${syl.modules===1?'':'s'}`);
        if(syl.howLong) bits.push(esc(syl.howLong));
        else bits.push('<span style="opacity:.6">no length stated</span>');
        if(syl.practices) bits.push(`<b>${syl.practices}</b> practice${syl.practices===1?'':'s'}`);
        if(syl.artifacts.length) bits.push(`<b>${syl.artifacts.length}</b> thing${syl.artifacts.length===1?'':'s'} you make`);
        return `<div id="courseSyllabus" style="margin-top:12px;padding:11px 14px;border:2px solid #55432e;border-radius:8px;background:#1b140d">
          <div class="meta" style="margin:0 0 5px">The syllabus</div>
          ${syl.what?`<div style="font-size:13.5px;color:#e2d5bd;line-height:1.5">${esc(syl.what)}</div>`:''}
          <div class="meta" style="margin-top:7px">${bits.join(' · ')}</div>
          ${syl.outcome?`<div class="meta" style="margin-top:6px"><b>You end with:</b> ${esc(syl.outcome)}</div>`:''}
          ${syl.texts.length?`<div class="meta" style="margin-top:8px"><b>It reads ${syl.texts.length}
            text${syl.texts.length===1?'':'s'}</b>${syl.missing?` — you have ${syl.texts.length-syl.missing},
            ${syl.missing} not on your shelf yet`:` — you have all of them`}:</div>
            <ul class="meta" style="margin:4px 0 0;padding-left:18px">${syl.texts.map(t=>
              `<li style="margin:2px 0">${t.have?'✓':'○'} ${esc(t.title)}${t.why?`
                 <span style="opacity:.7">— ${esc(t.why)}</span>`:''}</li>`).join('')}</ul>
            ${syl.missing?`<div class="row" style="margin-top:7px"><button class="btn ghost"
              style="font-size:11px;padding:3px 9px" onclick="openBookIntake()">bring the missing ${syl.missing===1?'one':'ones'} in</button></div>`:''}`:''}
        </div>`;
      })()}
      ${(c.intro||c.outcome||(c.prerequisites||[]).length||(c.baseline||[]).length)?`
      <div class="courseIntro" id="courseIntro" style="margin-top:12px;padding:10px 13px;border-left:3px solid #c9a86a;background:#241c12;border-radius:0 7px 7px 0">
        <div class="meta" style="margin:0;cursor:pointer" onclick="toggleCourseIntro()"
             title="${introOpen?'Fold it away':'Read it again'}">${introOpen?'▾':'▸'} About this course${introOpen?'':' — folded, and still here'}</div>
        ${introOpen?`
          ${(c.prerequisites||[]).length?`<div class="meta" style="margin-top:7px"><b>Before you start:</b> ${c.prerequisites.map(x=>esc(x)).join(' · ')}</div>`:''}
          ${(c.baseline||[]).length?`<div class="meta" style="margin-top:4px"><b>Where its author started:</b> ${c.baseline.map(x=>esc(x)).join(' · ')}</div>`:''}
          ${c.intro?`<div style="margin-top:8px">${courseProse(c.intro)}</div>`:''}`:''}
      </div>`:''}
      ${(function(){
        /* ★ YOU FINISHED IT. Until now the app said "9 of 9" and fired a badge
           toast, and that was the whole acknowledgement of walking an entire
           course to the end. The steward, 2026-08-16: "I just want to make the
           game to a point where there's some interactive features, people know
           what they're working towards and what they can do."

           ⚠ AND IT IS NOT GRADUATION, WHICH IS NOT BUILT. His own call the same
           day: "I don't think we're ready to really have anything where we have
           enough of a community to let people graduate." So this names what is
           TRUE — you made a thing and finished it — and offers the doors that
           actually exist, and says plainly that the bigger thing does not yet.
           data/tutorial.js already argued this exact line for Stage 5:
           "recording a graduation that claims to open a door onto nothing" is
           the failure to avoid. */
        if(!st.full || !c.steps.length || !c.steps.every(x=>x.done)) return '';
        return `<div class="card" style="cursor:default;margin-top:12px;border-color:#7fa36b">
          <div class="t">✓ You walked the whole of it</div>
          <div class="s" style="margin-top:4px">Every module of <b>${esc(c.title)}</b>, to the end.
            Whatever else that is worth, it is a thing you finished — and the record of how you
            got there is yours.</div>
          <div class="row" style="margin-top:9px;gap:6px;flex-wrap:wrap">
            <button class="btn ghost" style="font-size:11.5px;padding:4px 10px"
              onclick="learnLookBack(${c.id})">📓 Your work on this course</button>
            <button class="btn ghost" style="font-size:11.5px;padding:4px 10px"
              onclick="saveCourseFolder(${c.id})">💾 Save it to its folder</button>
            <button class="btn ghost" style="font-size:11.5px;padding:4px 10px"
              onclick="openCommonsTable()">📦 Hand it on at the Commons Table</button>
          </div>
          <div class="meta" style="margin-top:8px;opacity:.8">There is no rank here and no door this
            opens — that would be a door onto nothing. What it means today is exactly what it says:
            you made a thing, you finished it, and someone who was never here could walk it.</div>
        </div>`;
      })()}
      <div class="meta" style="margin-top:10px">${done} of ${c.steps.length} ${st.full?'modules':'steps'}</div>
      <div class="prog" style="margin-top:5px"><div style="width:${pct}%"></div></div>
      ${pathRail(c, openMod)}
      ${/* ★ SEBASTIAN, ON THE COURSE ITSELF (2026-09-04). "as long as we can
            have Sebastian help and fix the course board that will be very
            good." He knows where you are on the board now — butlerCourseRead()
            in ui/residents.js puts the course, the module you are on and what
            is left into his day-read — so this is a door to somebody who can
            actually answer, rather than a button that opens a stranger.

            COURSE-LEVEL, not per-module: it sits with "N of M modules" because
            the question it answers is about the whole path, and a sixth button
            in the module's action row would bury the ones that do the work.

            It only OPENS him. It asks nothing and sends nothing — the first
            word is still the visitor's, which is the difference between a
            resident and a popup. */''}
      <div class="row" style="margin-top:8px">
        <button class="btn ghost" style="font-size:11px;padding:3px 10px"
          onclick="talkTo('sebastian')" title="He can see which module you are on, and what is left">
          🤵 Ask Sebastian about this course</button>
      </div>
      <div style="margin-top:12px">
        ${c.steps.map((s,i)=>{
          /* ONE MODULE OPEN. The steward: "Only the current module is fully
             open. Previous and next modules stay collapsed." Nine modules of
             real prose all expanded is a document, not a course you are
             walking.

             WHICH ONE IS OPEN IS DERIVED, never stored — `openModuleOf()` takes
             the first not-done module, the same rule nextStepOf() has used in
             ui/lesson-tree.js since it was written. A stored index would be a
             fourth thing to keep in sync with a list that changes.

             A step with NO body keeps the whole-row click it has always had,
             so every checklist pinned before today behaves exactly as it did. */
          const tick=`toggleStep(${c.id},${i})`;
          const rich=!!s.body;
          if(!rich){
            return `<div class="step ${s.done?'done':''}" onclick="${tick}">
              <div class="box">${s.done?'✓':''}</div>
              <div style="flex:1"><div class="tt">${esc(s.title)}</div>
                ${s.practice?`<div class="pp">${esc(s.practice)}</div>`:''}</div>
              ${s.url?`<a class="link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">→ visit</a>`:''}
            </div>`;
          }
          if(i!==openMod){
            return `<div class="step ${s.done?'done':''}" onclick="openCourseModule(${c.id},${i})" style="cursor:pointer">
              <div class="box">${s.done?'✓':''}</div>
              <div style="flex:1"><div class="tt">${esc(s.title)}</div></div>
              <span class="meta" style="opacity:.5;font-size:11px">open</span>
            </div>`;
          }
          return `<div class="step ${s.done?'done':''}" style="border-color:#c9a86a">
            <div class="box" onclick="${tick}" style="cursor:pointer">${s.done?'✓':''}</div>
            <div style="flex:1">
              <div class="tt">${esc(s.title)}</div>
              ${s.practice?`<div class="pp">${esc(s.practice)}</div>`:''}
              ${moduleRoom(s, c, i)}
              ${(function(){
                /* ★ THE MODULE'S BOOK, AS A DOOR. A title sitting in prose is a
                   sentence; a title the Board can resolve is a way in.

                   THREE STATES, and the third is the one rule 6 is about:
                     · confirmed  — you pressed, it opens the Reader
                     · a guess    — the shelf has something close; it OFFERS
                     · nothing    — say so plainly and point at the intake

                   Never auto-resolved. "2018_dc-electrical-circuits-workbook"
                   will never automatically be "James Fiore's DC Electrical
                   Circuit Analysis", and a course that silently cites the
                   wrong book is worse than one citing none. */
                if(!s.reading) return '';
                /* WHY THIS TEXT, under the title. Asked for the moment the
                   first real course came back: "it gives the books but dosent
                   explain why". A citation without a reason is a reading list;
                   with one it is teaching. */
                const why = s.readingWhy
                  ? `<div class="meta" style="margin-top:3px;opacity:.85">${esc(s.readingWhy)}</div>` : '';
                const owned = s.bookSlug ? Store.getDoc(s.bookSlug) : null;
                if(owned) return `<div class="meta" style="margin-top:8px">📖 Reads
                  <b>${esc(owned.title||s.reading)}</b>
                  <button class="btn ghost" style="font-size:11px;padding:3px 9px;margin-left:4px"
                    onclick="openReader('${jsq(s.bookSlug)}')">open it</button>${why}</div>`;
                const guess=shelfMatches(lookupTerms(s.reading, 5))[0];
                const hit=guess?Store.allDocs().find(d=>(d.title||d.slug)===guess):null;
                if(hit) return `<div class="meta" style="margin-top:8px">📖 Reads <b>${esc(s.reading)}</b> —
                  is that <b>${esc(hit.title||hit.slug)}</b> on your shelf?
                  <button class="btn ghost" style="font-size:11px;padding:3px 9px;margin-left:4px"
                    onclick="linkModuleBook(${c.id},${i},'${jsq(hit.slug)}')">yes, link it</button>${why}</div>`;
                return `<div class="meta" style="margin-top:8px;opacity:.8">📖 Reads <b>${esc(s.reading)}</b> —
                  not on your shelf yet.
                  <button class="btn ghost" style="font-size:11px;padding:3px 9px;margin-left:4px"
                    onclick="openBookIntake()">bring it in</button>${why}</div>`;
              })()}
              ${(function(){
                /* ★ THE DOOR TO THE WORK. Reading a module and DOING it are
                   different acts in different rooms, and until now the second
                   room did not exist — `**Practice:**` was a line of text
                   nothing could act on.

                   Offered only when this module actually asks for something,
                   so it is never a button onto an empty page. If you have
                   attempted it before, it says so: coming back to a practice
                   is the normal case, not the exception. */
                const parts = moduleParts(s.body);
                if(!parts.practice && !parts.artifact && !parts.reflection) return '';
                const tried = attemptsFor(c.id, i).length;
                return `<div class="meta" style="margin-top:8px">🧠 This module asks you to do something —
                  <button class="btn ghost" style="font-size:11px;padding:3px 9px;margin-left:4px"
                    onclick="workModuleHere(${c.id},${i})">${tried
                      ? 'back to it at the Learning Desk ('+tried+' tried)'
                      : 'work it at the Learning Desk'}</button></div>`;
              })()}
              ${(function(){
                /* ★ WHAT GETS YOU TO THE NEXT MODULE. His one complaint about
                   an otherwise finished desk: "there's no clear direction —
                   next to it there should be a checklist on how to get to the
                   next module." It sits directly above the button it is about,
                   because "✓ Mark this module done" was a press you made on a
                   hunch and this is what makes it a press you can justify. */
                const list = checklistFor(c, i);
                if(!list.any) return '';
                return checklistHTML(list, {
                  read: ` <button class="btn ghost" style="font-size:10.5px;padding:2px 8px"
                    onclick="event.stopPropagation();openReader('${jsq(s.bookSlug||'')}')">open it</button>`,
                  get:  ` <button class="btn ghost" style="font-size:10.5px;padding:2px 8px"
                    onclick="event.stopPropagation();openBookIntake()">bring it in</button>`,
                  desk: ` <button class="btn ghost" style="font-size:10.5px;padding:2px 8px"
                    onclick="event.stopPropagation();workModuleHere(${c.id},${i})">work it</button>`,
                });
              })()}
              <div class="row" style="margin-top:11px">
                <button class="btn" onclick="${tick}">${s.done?'↺ Not done after all':'✓ Mark this module done'}</button>
                ${(function(){
                  /* ★ THE COURSE FINALLY TOUCHES THE DAY. Gap 2 in
                     MAINTAINING.md since the desk was built, and his own
                     question: "I don't know really how to do daily missions
                     and tasks like this that are integrated part of the
                     course." Offered only when something is actually left —
                     a button that hands you a day of ticked boxes is worse
                     than no button. */
                  const list = checklistFor(c, i);
                  if(!list.rows.some(r=>r.counted && !r.done)) return '';
                  return `<button class="btn ghost" onclick="courseToTasks(${c.id},${i})">📋 Take this into today</button>`;
                })()}
                ${ttsAvailable()?`<button class="btn ghost" id="cmSpeak" onclick="toggleCourseSpeak(${c.id},${i})">${
                  isSpeaking()?'⏹ Stop':'🔊 Read it to me'}</button>`:''}
                ${(function(){
                  /* ★ THE NEXT ROOM. Marking a module done already advances the
                     open one, because openModuleOf() takes the first not-done —
                     but that conflates two different acts. Reading ahead is not
                     claiming to have finished, and a person who wants to see
                     what is coming had to scroll down and press a collapsed
                     heading. One press, and it does NOT tick anything. */
                  if(i >= c.steps.length-1) return '';
                  return `<button class="btn ghost" onclick="openCourseModule(${c.id},${i+1})">→ Next room</button>`;
                })()}
                ${s.url?`<a class="btn ghost" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">→ visit</a>`:''}
              </div>
              <div class="meta" id="courseMsg" style="margin-top:6px;min-height:0"></div>
            </div>
          </div>`;
        }).join('')}
      </div>
      ${(function(){
        /* ★ READY FOR OTHERS — OPEN ON YOUR OWN COURSE, FOLDED ON SOMEBODY
           ELSE'S (2026-09-04).

           This was one `<details>` for every course, and it was wrong in two
           different directions at once. On a course you RECEIVED, a list of
           things "the standard asks for" is a critique of a stranger's work
           that you cannot act on — rightly folded away. On a course YOU wrote
           it is the single most useful thing on the screen, because making a
           course another person can walk is half of what graduation is
           (plans/THE-THREE-TIERS.md §4), and it was hidden behind a triangle.

           `mine` is DERIVED, never stored. createCourse() writes no `by` at
           all, and a received course carries its author's — so "no by, or by
           is me" is exactly the set of courses you are responsible for, with
           no new field and no migration.

           ⚠ AND IT SAYS SO WHEN THERE IS NOTHING LEFT. The old block rendered
           only when something was missing, so a course that had met every
           piece showed silence — indistinguishable from a course nobody had
           checked. Rule 5: prefer a loud right thing. */
        /* ⚠ AND IT MUST ALSO BE A COURSE. The first version tested only "did
           you write it", and LOOKING at the result killed it: a three-line
           personal checklist called "Tidy the shed" — sort the tools, throw out
           the rusted ones, put up one shelf — was handed an open box announcing
           "Ready for others? 5 things the standard asks for", then told it had
           no opening intention, no stated outcome, no licence and no
           prerequisites. That is the guilt inventory data/the-day.js refuses,
           aimed at a to-do list about a shed.

           `st.full` is the same test standingBadge() already uses to say
           "personal tracking" instead of "full course". A checklist you keep
           for yourself is a fine thing to keep, and the fold said so all along
           — the bug was making it loud, not the sentence. */
        const mine = st.full && (!c.by || (c.by.user && c.by.user === currentUser()));
        if(!st.missing.length){
          return mine
            ? `<div class="meta" style="margin-top:14px;color:#7fa36b">✓ Ready for others — nothing left
                 that the standard asks for. Whether a stranger could actually walk it is still yours to
                 judge, and nobody can check that for you.</div>`
            : '';
        }
        /* ⚠ TWO CLOSING SENTENCES, because one of them became false. The line
           has always read "a checklist you keep for yourself is a fine thing to
           keep" — exactly right under a fold on a course nobody else will read,
           and a small lie the moment this box is open on a full course you are
           preparing to hand on, which is not a checklist and is not for
           yourself. Read off the screenshot. Both still say the same load-
           bearing thing first: nothing here blocks anything. */
        const rowsFor = tail => `<ul class="meta" style="margin:6px 0 0;padding-left:18px">${
          st.missing.map(m=>`<li style="margin:3px 0">${esc(m)}</li>`).join('')}</ul>
          <div class="meta" style="margin-top:6px;opacity:.75">${tail}</div>`;
        const rows = rowsFor('Nothing here blocks anything. A checklist you keep for yourself is a fine '
                           + 'thing to keep.');
        if(!mine){
          return `<details style="margin-top:14px"><summary class="meta" style="cursor:pointer">Ready for
            others? ${st.missing.length} thing${st.missing.length===1?'':'s'} the standard asks for</summary>
            ${rows}</details>`;
        }
        return `<div id="courseReady" style="margin-top:14px;padding:10px 13px;border-left:3px solid #c9a86a;
                     background:#241c12;border-radius:0 7px 7px 0">
          <div class="meta" style="margin:0;color:#ffd98a">Ready for others? ${st.missing.length}
            thing${st.missing.length===1?'':'s'} the standard asks for</div>
          ${rowsFor('Nothing here blocks anything. This is what stands between a course that works for you '
                  + 'and one somebody who never met you could walk.')}</div>`;
      })()}
      ${pct===100?'<p style="color:#ffd98a;margin-top:12px">The path is walked. Everything turns to sand — pin another when you’re ready.</p>':''}
      ${/* HOUSEKEEPING FOLDS AWAY, THE WORK DOES NOT. A date picker and a
            category dropdown sat permanently under a course you are walking —
            two live form fields where the next module should be. They are
            still here, still one press away, and no longer the last thing you
            see after nine modules of real work.

            Archive and Delete come inside with them: both are things you do TO
            a course, not things you do IN one, and Delete in particular has no
            business sitting open beside "mark this module done". */''}
      <details style="margin-top:16px">
        <summary class="meta" style="cursor:pointer">⚙ Course settings — due date, category, archive</summary>
        <label style="margin-top:12px">Due date (optional)</label>
        <div class="row"><input type="date" id="cDueEdit" value="${esc(c.due||'')}" style="max-width:200px">
          <button class="btn ghost" onclick="setCourseDue(${c.id})">Set</button></div>
        <label style="margin-top:10px">Category</label>
        <div class="row"><select id="cCatEdit" style="max-width:200px;background:#1b140d;border:2px solid #55432e;border-radius:7px;color:#f5e9d4;font-family:inherit;font-size:13.5px;padding:8px 10px">${COURSE_CATEGORIES.filter(k=>k.id!=='all').map(k=>
          `<option value="${k.id}" ${(c.category||'personal')===k.id?'selected':''}>${k.label}</option>`).join('')}</select>
          <button class="btn ghost" onclick="setCourseCat(${c.id})">Set</button></div>
        <div class="row" style="margin-top:14px">
          <button class="btn ghost" onclick="archiveCourse(${c.id})">${c.archived?'♻ Restore':'🗄 Archive'}</button>
          <button class="btn ghost" onclick="removeCourse(${c.id})">Delete</button>
        </div>
      </details>
      <div class="row" style="margin-top:14px">
        <button class="btn ghost" onclick="backToList()">← All courses</button>
      </div>`;
  }
}
export function setCourseDue(id){
  const c=data.courses.find(x=>x.id===id); if(!c) return;
  c.due=document.getElementById('cDueEdit').value||null;
  persist(); setHud(); renderCourses();
}
export function setCourseCat(id){
  const c=data.courses.find(x=>x.id===id); if(!c) return;
  c.category=document.getElementById('cCatEdit').value||'personal';
  persist(); blip(523,.05,'sine',.03); renderCourses();
}
/* EXPORTED because it is an onclick, and overlays.js owns the window block. */
export function backToList(){ state.courseView={mode:'list'}; renderCourses(); }
export function openCourse(id){
  const c=data.courses.find(x=>x.id===id);
  /* ⚠ CAPTURE "was this the first time" BEFORE recording that it happened.
     The first version set introSeen and then let the renderer read it, so the
     very first view of a course arrived FOLDED — the one view where the
     opening intention must be open, since it is required piece 1 and the
     person has never seen it. Found by the live suite: "the stated outcome is
     shown" went red on a freshly pinned course. */
  const firstLook = !!(c && c.intro && !c.introSeen);
  state.courseView={mode:'detail',id};
  state.courseIntroOpen = firstLook ? true : null;   // else introSeen decides
  state.courseModule=null;                           // back to "the one you are on"
  if(firstLook){ c.introSeen=true; persist(); }
  renderCourses();
}
export function toggleCourseIntro(){
  const c=data.courses.find(x=>x.id===(state.courseView||{}).id);
  const open = state.courseIntroOpen===true || (state.courseIntroOpen!==false && c && !c.introSeen);
  state.courseIntroOpen = !open;
  renderCourses();
}
/* WHICH MODULE IS OPEN — derived, so nothing can go stale. The first module
   not yet done, unless you deliberately opened another one this sitting. Same
   rule nextStepOf() has used in ui/lesson-tree.js since it was written. */
function openModuleOf(c){
  if(state.courseModule!=null && (c.steps||[])[state.courseModule]) return state.courseModule;
  const i=(c.steps||[]).findIndex(s=>!s.done && s.body);
  if(i>=0) return i;
  return (c.steps||[]).findIndex(s=>s.body);   // all done: the first real one
}
export function openCourseModule(id,i){ stopSpeaking(); state.courseModule=i; renderCourses(); }

/* ★ THE ONE PLACE THAT COUNTS THE EVIDENCE for a module's checklist.
   moduleChecklist() is pure and takes what it is told; moduleEvidence()
   (data/module-evidence.js, Learning) is what walks the save to tell it. One
   gatherer, handed to the Learning Desk over the seam too, because the Board
   and the desk showing different numbers for the same module is the drift
   that has already bitten this file twice (the syllabus and the shelf
   predicate, both on the same day).

   ⚠ 2026-12-20: the count moved to data/ so the track record reads the SAME
   one, and it stopped counting the model's notes as yours on the way: the old
   `data.bookNotes[slug].length` ticked "Write notes as you read" on a note
   saveAiBookNote() wrote. The only thing left here is whether the book is on
   the shelf, because that is the Library's to say, not the save's. */
export function checklistFor(c, i){
  const s = (c && c.steps && c.steps[i]) || null;
  if(!s) return { rows:[], done:0, total:0, any:false };
  const slug = s.bookSlug || '';
  return moduleChecklist(s, moduleEvidence(data, c, i, { haveBook: !!(slug && Store.getDoc(slug)) }));
}

/* ★ A MODULE, TAKEN INTO TODAY. The join that never existed between a course
   and the day — his "I don't know really how to do daily missions and tasks
   like this that are integrated part of the course."

   The whole of the decision is in data/daily-tasks.js and pure; this is the
   press, the refusal, and the sentence. THREE THINGS IT WILL NOT DO:
   it will not take a second day's tasks while one is live (canTake() already
   owns that rule and its refusal is a sentence, never a silent no-op), it
   will not carry the rows nobody can check, and it does not move you — the
   day is a press away and you may not want to go there now. */
export function courseToTasks(id, i){
  const c=data.courses.find(x=>x.id===id); if(!c) return;
  /* TWO ROOMS OFFER THIS PRESS, so the answer goes to whichever is on screen.
     ⚠ The first draft gave both surfaces the same element id and wrote to
     `getElementById('courseMsg')` — which returns the FIRST in the document,
     i.e. the Board's copy inside a hidden panel. Pressed at the desk, the
     refusal would have gone somewhere nobody could see it: a button that does
     nothing, which is the house failure mode exactly. */
  /* AND IT RETURNS THE SENTENCE (2026-12-21): a third room now offers this
     press — 📜 Your track record, whose "next honest step" can be taken into
     today — and it has neither of these boxes. Writing only into them would be
     the same invisible answer as the bug above; returning it lets the caller
     say it where the person is looking. */
  const say=t=>{ for(const id2 of ['courseMsg','lwTaskMsg']){
    const el=document.getElementById(id2); if(el) el.textContent=t; } return t; };
  if(!Array.isArray(data.dailyTasks)) data.dailyTasks=[];
  /* ★ "YOU ALREADY DID THIS" IS A DIFFERENT SENTENCE FROM "YOU ALREADY HAVE A
     DAY" (2026-09-04). canTake() refuses a second day's work with a good, true
     refusal — "You already have today's tasks — <title>" — but when the live
     task IS this very module, that reads as the Pavilion failing to recognise
     what it just did for you. The person presses again because nothing looked
     like it happened the first time.

     Same refusal either way, nothing is written; it just says which of the two
     things is true, and offers the door to the one it is talking about. */
  const live=activeTask(data.dailyTasks, todayKey());
  if(live && live.source && live.source.ref === String(c.id)+':'+i){
    const n=(live.steps||[]).filter(s=>s&&s.done).length, m=(live.steps||[]).length;
    return say('This module is already today\'s work — '+n+' of '+m+' done. '
      + 'Open Today\'s Tasks to pick it up (📋 in the menu, under Your day).');
  }
  const gate=canTakeToday(data.dailyTasks, todayKey());
  if(!gate.ok) return say(gate.reason);
  const task=taskFromChecklist(c, i, checklistFor(c, i), todayKey());
  if(!task) return say('Nothing left on this module that today could help with — what remains is yours to say.');
  data.dailyTasks.unshift(task); persist();
  logActivity('Took "'+task.title+'" into today\'s tasks.');
  blip(784,.08); setHud();
  /* Re-draw the room you are standing in, not the other one. */
  if(state.ui==='learning') renderLearningDesk(); else if(state.ui!=='trackRecord') renderCourses();
  return say('Taken into today — '+task.steps.length+' thing'+(task.steps.length===1?'':'s')
    +', each with a door. It is on the Tasks board whenever you want it.');
}

/* The press that turns a title into a door. The course keeps the TITLE its
   author wrote — that travels, and is true everywhere — and `bookSlug` records
   what it resolves to on THIS shelf, which is only true here. */
export function linkModuleBook(id,i,slug){
  const c=data.courses.find(x=>x.id===id); if(!c||!c.steps[i]) return;
  c.steps[i].bookSlug=slug; persist();
  logActivity('Linked "'+(c.steps[i].reading||'a reading')+'" to a book on the shelf.');
  blip(659,.06,'sine',.03); renderCourses();
}
/* Session-only: which tab, and which part of the tree is open. Neither is
   worth saving — a view is where you are looking, not something you own. */
export function setCourseTab(t){
  state.courseTab = COURSE_TABS.some(([k])=>k===t) ? t : 'commons';
  if(state.courseTab!=='list') state.courseShowArchived=false;
  renderCourses();
}
/* Pressing a branch opens what hangs on it beside the trunk, and brings that
   into view — a press, so moving the view is the answer to it. */
export function selectTreeNode(id){
  state.courseTreeSel = id || '';
  renderCourses();
  if(id){ const d=document.getElementById('treeDetail'); if(d&&d.scrollIntoView) d.scrollIntoView({block:'nearest'}); }
}
/* THE GREENHOUSE is a door onto YOUR tree — the same tree as the Board's
   first tab, not a second one. One tree, two ways in. */
export function openGreenhouse(){ state.courseTab='mine'; state.courseTreeSel=''; openCourses(); }
/* A starter on the commons opens as a PREVIEW. Nothing is pinned until the
   person presses "Pin it" — the same single press as a course they drafted. */
export function previewStarter(id){ openReceiveCourse(''); loadStarterCourse(id); }

/* ----- READ IT TO ME. The same src/game/tts.js the Reader drives — no new
   audio code, and one audio seam so the pocket, the pause and the voice
   settings all keep working.

   AUTO-ADVANCE IS DELIBERATE AND PERMITTED: CLAUDE.md rule 9 lists read-aloud
   auto-advance among the things one press already scopes to — "read this to
   me" means the next module for the same reason it means the next page of a
   book. One click stops it. */
function moduleSpeechText(s){
  /* Strip the bold markers or it reads "asterisk asterisk Practice". The
     labels are worth hearing; the punctuation is not. */
  return [s.title, String(s.body||'').replace(/\*\*/g,'')].filter(Boolean).join('. ');
}
export function toggleCourseSpeak(id,i){
  if(isSpeaking()||isPaused()){ stopSpeaking(); renderCourses(); return; }
  const c=data.courses.find(x=>x.id===id); if(!c) return;
  const readFrom=(n)=>{
    const s=(c.steps||[])[n]; if(!s){ renderCourses(); return; }
    state.courseModule=n;
    renderCourses();
    speak(moduleSpeechText(s), ()=>{
      /* Only carry on if this is still the course on screen — otherwise a
         panel you closed keeps talking, which is the opposite of a press. */
      const v=state.courseView;
      if(!v || v.mode!=='detail' || v.id!==id) return;
      const next=(c.steps||[]).findIndex((x,j)=>j>n && x.body);
      if(next>=0) readFrom(next); else renderCourses();
    });
  };
  readFrom(i);
}
export function newCourseForm(){ state.courseView={mode:'new'}; renderCourses(); }

/* ----- RECEIVE A COURSE — the hand-off from a chat window to the board.
   Step 3 of plans/COURSE-AUTHORING-AND-IMPORT.md, and Phase A of
   plans/RICH-COURSE-IMPORT-AND-AUTHORING-PATHWAY.md. The parser is the one
   in data/course-format.js — the same function the authoring textarea uses,
   so there is no second convention that can drift from it. */
/* `arg` is either a STEP name ('paste' | 'draft' | 'starters'), which is how
   the three doors call it, or the TEXT of a dropped file, which is how the
   window and the book table call it. Telling them apart on whether it is a
   known step keeps one entry point for both rather than two nearly-identical
   ones — and a dropped file always wants the paste step, since that is where
   it lands. */
const RECEIVE_STEPS=['paste','draft'];
export function openReceiveCourse(arg){
  const wasHere = state.ui==='courses' && (state.courseView||{}).mode==='receive';
  /* KEEP WHAT WAS TYPED when this is a move BETWEEN steps rather than an
     arrival. The three doors call this, so without it pressing "Bring a course
     in" after answering the baseline questions silently threw all four
     answers away — one-thing-at-a-time is only bearable if stepping away and
     back is free, and punishing someone for looking at the next screen is the
     opposite of the point. Found by the live suite, not by reading. */
  /* The parsed course travels with the typed fields, or the preview — and its
     single "Pin it to the board" — vanishes the moment you glance at another
     step. That press is the one action that matters and must never be lost to
     navigation. */
  const keep = wasHere
    ? { ...receiveFormState(), parsed:state.courseView.parsed, problems:state.courseView.problems }
    : {};
  if(state.ui!=='courses') openCourses();
  const isStep=typeof arg==='string' && RECEIVE_STEPS.includes(arg);
  const text=(!isStep && typeof arg==='string') ? arg : '';
  state.courseView={mode:'receive', ...keep, step:isStep?arg:(text?'paste':null),
                    ...(text?{text}:{})};
  renderCourses();
  if(text.trim()) previewReceivedCourse();
}
/* One door at a time; '' goes back to the three cards. */
export function receiveStep(step){
  const f=receiveFormState();
  state.courseView={mode:'receive', ...f, step:RECEIVE_STEPS.includes(step)?step:null,
                    parsed:state.courseView.parsed, problems:state.courseView.problems};
  renderCourses();
}
/* Everything typed into the receive panel, read off the real inputs so a
   re-render never loses what someone was halfway through writing. */
function receiveFormState(){
  const v=state.courseView||{};
  const box=document.getElementById('rcText');
  const goalEl=document.getElementById('rcGoal');
  const baseline={};
  for(const q of BASELINE_QUESTIONS){
    const el=document.getElementById('rcB_'+q.key);
    baseline[q.key]= el ? el.value : ((v.baseline||{})[q.key]||'');
  }
  return { text: box?box.value:(v.text||''),
           goal: goalEl?goalEl.value:(v.goal||''),
           baseline };
}
export function previewReceivedCourse(){
  const f=receiveFormState();
  const r=parseCourse(f.text,{user:currentUser()});
  state.courseView={mode:'receive', ...f, step:state.courseView.step||'paste', parsed:r.ok?r.lesson:null, problems:r.ok?[]:r.problems};
  renderCourses();
  blip(r.ok?659:294,.06,'sine',.03);
}

/* ----- ② the drafting prompt -----
   data/course-prompt.js builds it; this only moves it. Nothing is sent
   anywhere and no connection is needed: the whole feature is a string and
   a clipboard, which is why it works on a machine that cannot run a model
   at all — the case the hosted door was opened for. */
export function copyDraftingPrompt(){
  const f=receiveFormState();
  /* Hand it the shelf. Without this the model invents a reading list for
     books the person already owns — measured on a shelf holding the Yoga
     Sutras, the Dhammapada and three Bhagavad Gitas. */
  const text=buildDraftingPrompt({ ...f, have:shelfMatches(lookupTerms(f.goal, 6)) });
  const done=(msg)=>{
    state.courseView={mode:'receive', ...f, step:'draft', parsed:state.courseView.parsed, problems:state.courseView.problems,
                      gaps:promptGaps(f), copied:msg};
    renderCourses();
    const m=document.getElementById('rcCopyMsg'); if(m) m.textContent=msg;
  };
  /* THE FALLBACK IS NOT OPTIONAL. navigator.clipboard is undefined on an
     insecure origin and can reject outright under file://, which is exactly
     where the packaged app runs. A copy button that silently does nothing is
     rule 5's house failure mode, so a refusal puts the text on screen to be
     selected by hand instead. */
  const fallback=()=>{
    state.courseView={mode:'receive', ...f, step:'draft', parsed:state.courseView.parsed, problems:state.courseView.problems,
                      gaps:promptGaps(f), promptText:text};
    renderCourses();
    const t=document.getElementById('rcPromptOut'); if(t){ t.focus(); t.select(); }
  };
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(()=>{
        done('Copied — '+text.split('\n').length+' lines. Paste it into your chat window.');
        blip(784,.07,'sine',.03);
      }).catch(fallback);
    } else fallback();
  }catch(e){ fallback(); }
}
/* ----- ② WHAT TO READ. The deterministic half runs here and now: pull the
   words out of the idea with lookupTerms() — the ONE term extractor in this
   application, shared with the shelf lookup and passage retrieval — and match
   them against what is already on the shelf. No model, no connection, no
   waiting (rule 7: counting and matching are things code does exactly).

   The part code CANNOT do — "what else is worth reading" — becomes a prompt
   for a chat window, told which books you already own so it does not suggest
   them back to you. */
/* EXPORTED for the residents: `shelfFor` in their grounding is this same
   title match, and two ways of asking the shelf one question is the drift
   that once retrieved Thoreau for a question about Hildegard. */
export function shelfMatches(terms){
  if(!terms.length) return [];
  const out=[];
  for(const d of Store.allDocs()){
    const hay=((d.title||'')+' '+(d.tradition||'')+' '+(d.attribution||'')).toLowerCase();
    if(terms.some(t=>hay.includes(t))) out.push(d.title||d.slug);
    if(out.length>=12) break;
  }
  return out;
}
/* ⚠ "HAVE IT" MEANS IT IS ON THE SHELF, not that you pressed a button. The
   first version of the syllabus asked only whether `bookSlug` was linked, so it
   said "you have 0 of 2" directly above a module row offering to link a book it
   had just found on the shelf — two surfaces contradicting each other about one
   fact, which is worse than either answer alone.

   ONE PREDICATE, so they cannot disagree again. It lives out here beside
   shelfMatches() rather than inside the renderer because the renderer now needs
   the answer BEFORE it draws the line under the title — see `syllabusHere`. */
/* EXPORTED for addCourse() (the shelf-gap notice) and the Learning Desk, both
   of which must judge "do you have this book" the SAME way this room does. */
export function syllabusOwned(step){
  return !!(step.bookSlug && Store.getDoc(step.bookSlug))
      || !!shelfMatches(lookupTerms(step.reading || '', 5))[0];
}
export function findReadingForIdea(){
  const f=receiveFormState();
  const terms=lookupTerms(f.goal, 6);
  const have=shelfMatches(terms);
  state.courseView={mode:'receive', ...f, step:'draft', parsed:state.courseView.parsed,
                    problems:state.courseView.problems, reading:{terms, have}};
  renderCourses();
  blip(terms.length?659:294,.06,'sine',.03);
  const m=document.getElementById('rcReadMsg');
  if(m && !terms.length) m.textContent='Write the idea above first — there are no words to search for yet.';
}
export function copyReadingPrompt(){
  const f=receiveFormState();
  const r=(state.courseView||{}).reading||{terms:[],have:[]};
  const text=buildReadingPrompt({ ...f, have:r.have });
  const settle=(extra)=>{
    state.courseView={mode:'receive', ...f, step:'draft', parsed:state.courseView.parsed,
                      problems:state.courseView.problems, reading:r, ...extra};
    renderCourses();
  };
  const fallback=()=>{ settle({readingText:text});
    const t=document.getElementById('rcReadingOut'); if(t){ t.focus(); t.select(); } };
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(()=>{
        settle({});
        const m=document.getElementById('rcReadMsg');
        if(m) m.textContent='Copied. Paste it into your chat window, then bring the books in.';
        blip(784,.07,'sine',.03);
      }).catch(fallback);
    } else fallback();
  }catch(e){ fallback(); }
}

/* Some people would simply rather see it. Also the honest answer when the
   clipboard is refused, so it is a real button rather than only a rescue. */
export function showDraftingPrompt(){
  const f=receiveFormState();
  f.have=shelfMatches(lookupTerms(f.goal, 6));
  state.courseView={mode:'receive', ...f, step:'draft', parsed:state.courseView.parsed, problems:state.courseView.problems,
                    gaps:promptGaps(f), promptText:buildDraftingPrompt(f)};
  renderCourses();
}
/* ----- ③ a course you can read before you write one ----- */
export function loadStarterCourse(id){
  const sc=starterCourse(id); if(!sc) return;
  const f=receiveFormState();
  const r=parseCourse(sc.text,{user:currentUser()});
  state.courseView={mode:'receive', ...f, step:'paste', text:sc.text,
                    parsed:r.ok?r.lesson:null, problems:r.ok?[]:r.problems};
  renderCourses();
  blip(659,.06,'sine',.03);
}
export function receiveCourseFile(ev){
  const f=ev&&ev.target&&ev.target.files&&ev.target.files[0]; if(!f) return;
  const fr=new FileReader();
  fr.onload=()=>{ state.courseView={mode:'receive', step:'paste', text:String(fr.result||'')}; renderCourses(); previewReceivedCourse(); };
  /* A file that cannot be read is not a course that failed to parse, and
     saying so is the difference between "fix line 4" and a blank panel. */
  fr.onerror=()=>{ state.courseView={mode:'receive', step:'paste', text:'', problems:['That file could not be read from disk.']}; renderCourses(); };
  fr.readAsText(f);
}
export function confirmReceivedCourse(){
  const p=state.courseView&&state.courseView.parsed; if(!p) return;
  const c=courseFromLesson(p,{id:Date.now(), categories:COURSE_CAT_IDS, today:todayKey()});
  addCourse(c);
  persist(); setHud();
  logActivity('Received a course: "'+c.title+'" ('+c.steps.length+' '+(courseStanding(c).full?'modules':'steps')+').');
  awardBadge('first-course'); blip(784,.09);
  /* Through openCourse(), never around it — it is the one place that decides
     whether the intention arrives open, and a second path setting the same
     view is rule 4's shape. */
  openCourse(c.id);
}

/* ----- AI-drafted courses — the "auto-fill a lesson plan" path. The
   assistant only ever proposes a draft into the same Pin-a-New-Course
   form a human fills by hand; nothing saves to the board until the
   visitor reviews it and clicks Pin themselves, same human-in-the-loop
   shape as every other AI feature here. */
export function newCourseAIForm(){ state.courseView={mode:'draftAI'}; renderCourses(); }
function courseDraftSystemPrompt(){
  return WORK_CHARTER
    +"\n\nYou help a visitor turn a goal into a self-directed course outline for the Sand Pavilion's "
    +"Course Board — practical, concrete steps they can actually follow, not vague inspiration. The "
    +"goal can be about anything at all — a trade, a language, a business skill, a craft, a fitness "
    +"plan, a contemplative practice — draft the course the goal actually calls for, never steering it "
    +"toward spirituality unless the goal itself is spiritual. Given "
    +"their goal, respond in EXACTLY this format and nothing else — no preamble, no closing remarks, "
    +"no markdown formatting:\n\n"
    +"TITLE: <a short course title>\n"
    +"WHY: <one sentence on what this course is for>\n"
    +"CATEGORY: <exactly one of: practice, study, skill, work, health, personal — whichever best fits>\n"
    +"STEPS:\n"
    +"<step title> | <the practice for that step>\n"
    +"<step title> | <the practice for that step>\n"
    +"(4 to 8 steps total, one per line, each in that exact \"title | practice\" shape — never invent "
    +"a URL; only add a second | with a link if the visitor's goal already named a real one)";
}
function parseAIDraftedCourse(text){
  const titleM=text.match(/^TITLE:\s*(.+)$/mi);
  const whyM=text.match(/^WHY:\s*(.+)$/mi);
  const catM=text.match(/^CATEGORY:\s*([a-z]+)/mi);
  let category = catM ? catM[1].trim().toLowerCase() : 'personal';
  if(!COURSE_CATEGORIES.some(c=>c.id===category && c.id!=='all')) category='personal';
  const stepsM=text.match(/STEPS:\s*\n([\s\S]*)/i);
  const steps=stepsM ? stepsM[1].split('\n')
    // small local models are inconsistent about markdown decoration around
    // the requested "title | practice" shape — bold markers, a leading
    // bullet/number, or a stray table-style leading pipe all show up in
    // practice. Strip the decoration, not the content.
    .map(l=>l.trim().replace(/\*\*/g,'').trim()
      .replace(/^[-*•|]\s*/,'').replace(/^\d+[.)]\s*/,'').replace(/\*$/,'').trim())
    // they also sometimes tack on a conversational aside after the list
    // ("Would you like me to clarify...?") — not a real step, drop any
    // line with no pipe that reads like a question rather than a title.
    .filter(l=>l && !(!l.includes('|') && /\?$/.test(l)))
    .join('\n') : '';
  return { title:titleM?titleM[1].trim():'', why:whyM?whyM[1].trim():'', category, steps };
}
async function draftCourseFromGoal(goal, opts){
  const reply=await AI.chat(
    [{role:'system',content:courseDraftSystemPrompt()},{role:'user',content:goal}], {long:true, ...opts});
  const draft=parseAIDraftedCourse(reply);
  return (draft.title && draft.steps) ? draft : null;
}
export async function draftCourseWithAI(){
  const goal=document.getElementById('ncGoal').value.trim();
  const msg=document.getElementById('ncDraftMsg');
  if(!goal){ msg.textContent='Describe a goal first.'; return; }
  msg.textContent='Drafting…';
  try{
    const draft=await draftCourseFromGoal(goal);
    if(!draft){
      msg.textContent="Couldn't quite parse a course from that reply — try rephrasing the goal, or write it by hand instead.";
      return;
    }
    state.courseView={mode:'new', draftTitle:draft.title, draftWhy:draft.why, draftCat:draft.category, draftSteps:draft.steps};
    renderCourses(); blip(784,.09);
  }catch(e){
    msg.textContent="The connection flickered — no draft this time. Check that your AI connection is still running.";
  }
}
/* ----- Drafting a plan from mid-conversation with Quill — reuses the
   exact same drafting engine as the Course Board's own "Draft with AI"
   form, just seeded from the conversation instead of a typed goal. Lands
   on the same review-before-pinning screen; nothing is saved without the
   visitor choosing to pin it. Lives on Quill, not the Monk — 2026-07-09
   direct instruction: the Monk is a chat-only resident for spiritual
   questions and helping visitors find their own intentions; turning a
   conversation into an actual saved plan is Quill's work, alongside the
   Library and daily-life help she already does. */
export async function draftTrainingPlanFromChat(){
  const d=state.dialog; if(!d||!d.chat) return;
  const btn=document.getElementById('chatTrainBtn');
  if(btn){ btn.disabled=true; btn.textContent='Drafting…'; }
  const convo=d.transcript.map(m=>(m.from==='user'?'Visitor':d.name)+': '+m.text).join('\n');
  const goal="A visitor has been talking with "+d.name+" at the Sand Pavilion. Based on this real "
    +"conversation, draft a plan — a course, a study plan, or a practice, whichever actually matches "
    +"what they asked about or seem to need — ground it in the specifics discussed, don't invent a "
    +"generic plan unrelated to it:"
    +"\n\n"+convo;
  try{
    const draft=await draftCourseFromGoal(goal, chatOptsFor(d.agent));
    if(btn){ btn.disabled=false; btn.textContent='📋 Draft a plan from this conversation'; }
    if(!draft) return;
    closeDialog();
    openCourses();
    state.courseView={mode:'new', draftTitle:draft.title, draftWhy:draft.why, draftCat:draft.category, draftSteps:draft.steps};
    renderCourses(); blip(784,.09);
  }catch(e){
    if(btn){ btn.disabled=false; btn.textContent='📋 Draft a plan from this conversation'; }
  }
}
export function createCourse(){
  const title=document.getElementById('ncTitle').value.trim();
  const why=document.getElementById('ncWhy').value.trim();
  const category=document.getElementById('ncCat')?.value||'personal';
  const due=document.getElementById('ncDue')?.value||null;
  const steps=document.getElementById('ncSteps').value.split('\n').map(l=>l.trim()).filter(Boolean)
    .map(l=>{ const [t,p,u]=l.split('|').map(s=>s.trim()); return {title:t,practice:p||'',url:safeUrl(u),done:false}; });
  if(!title||!steps.length) return;
  addCourse({ id:Date.now(), title, why, category, due, steps, begun:todayKey(), archived:false });
  persist(); logActivity('Pinned a new course: "'+title+'".'); awardBadge('first-course'); blip(784,.09); setHud();
  /* ★ SOMEONE NOTICES. Sebastian offers to keep a daily goal; Quill counts the
     texts it reads that are not on your shelf. Both fire from THIS press —
     yours — which is what keeps them the right side of rule 9. */

  state.courseView={mode:'list'}; renderCourses();
}
export function toggleStep(id,i){
  const c=data.courses.find(x=>x.id===id); if(!c) return;
  c.steps[i].done=!c.steps[i].done; persist();
  blip(c.steps[i].done?740:440,.05,'square',.035);
  /* ---- TWO MARKS OF PROGRESS, and both come off THIS press.

     "acknowledging progress not as a mission but as like a badge system to
     support them" — so they hang off the button a person actually pushes to
     say they finished something, never off a save or a timer. Nothing is
     revoked when a module is un-ticked; a thing you once did, you did.

     `first-artifact` is deliberately narrow: the module has to have ASKED you
     to make something, and you have to have written an attempt at it. Ticking
     a box you never worked is not making a thing, and a badge that fires for
     it would be exactly the empty encouragement rule 9 keeps out. */
  if(c.steps[i].done){
    if(moduleParts(c.steps[i].body).artifact && attemptsFor(c.id, i).length) awardBadge('first-artifact');
    if(courseStanding(c).full && c.steps.every(s=>s.done)) awardBadge('course-walked');
    /* ...and Sebastian says so on the phone. Off THIS press — the one that
       ticked the last module — never from a sweep. */
    if(courseStanding(c).full && c.steps.every(s=>s.done)){
      notice('course-finished', { course:c, modules:c.steps.length });
    }
  }
  renderCourses();
}
export function removeCourse(id){
  data.courses=data.courses.filter(c=>c.id!==id); persist();
  state.courseView={mode:'list'}; renderCourses();
}
