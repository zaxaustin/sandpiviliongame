/* ================================================================
   [PLACES] — every room in the Pavilion, and the one keystroke to it.

   THE STANDING DECISION THIS FILE EXISTS TO KEEP:

     "nothing may be a dead end ... ONE KEYSTROKE TO ANYWHERE beats a
      beautiful room you must walk to (built and unreachable is the same
      as unbuilt — learned with the Lab)."

   MEASURED 2026-08-10, BEFORE THIS FILE EXISTED: the pause menu reached
   about twenty-five PANELS and named NOT ONE ROOM. Eleven room openers
   were exported and listed nowhere —

     openCommonsTable  openInheritanceHall  openGrantDesk  openCoffee
     openIndex  openCatalog  openRequests  openScienceHall  openComputer
     openPlanner  openCalendar

   — so the Commons Table, the Inheritance Hall, the Science Hall, the
   Writing Desk, the Request Board and the pond were reachable ONLY by
   remembering where they are and walking there. That is the Lab's bug,
   eleven times over, and it had been true for months.

   A TWELFTH WAS WORSE. openArchive() is exported from overlays.js and is
   on NO window at all — the Archive Desk could not be opened by a click
   from anywhere in the application. Only main.js's keyboard handler could
   reach it. Found by building this table, which is the whole argument for
   having one.

   WHY A TABLE AND NOT A LIST IN THE MENU. A hand-written list that must
   match another file is CLAUDE.md rule 4, and it has drifted in this
   repository three separate times — hideAllOv(), the window exports, and
   the overlays map. So the menu is DERIVED from here, and test/smoke.mjs
   crosses this table against scenes.js in BOTH directions: a station in
   the world with no entry fails, and an entry naming a station that is not
   there fails too. The dead `mission` place in carrying.js sat unnoticed
   for weeks precisely because its guard only ever ran one way.

   PURE DATA. No imports, no DOM — the section headings come from
   scenes[key].name at render time rather than being spelled a second time
   here, which is the same reason there is no `label` for a room.
   ================================================================ */

/* Every place you can open, keyed by an id of its own.

     icon     what it shows in the menu
     label    what it is called there
     door     the window export a click calls — checked against the real
              export block by npm test, so a listed room cannot be a dud
              button (the project's oldest and most-repeated gotcha)
     scene    which room it physically stands in — the section it files
              under, and what makes moving a room to a second Grounds a
              one-field edit rather than a hunt
     station  the station KIND in that scene, when you can walk up to it
              and press E. null means it is a panel with no furniture, and
              then `note` has to say where it really is.
     ov       the overlay its door opens (an id in index.html), so "which
              room do you have open" is answered from this table and no list
              of its own (Sebastian's drift line, slice C2b). MEASURED in the
              built app, not read off the source: a scrape of the openers got
              three of them wrong (foldOv, intakeOv, and the Greenhouse, which
              shares the Course Board's overlay). npm test checks each names a
              real element; test/live/every-room.mjs presses every door and
              fails on any place whose panel is not the one it declares, or
              that opens one and declares none. Absent for a dialog place.
     alsoAt   other panels that count as being here: the Reader is where
              Your Shelf's books are read. */
export const PLACES = {
  /* `dialog: true` — this room is a scripted beat, not a workspace: it opens
     the world's dialog box rather than a panel. Marked because the difference
     is real and was invisible. Opening one from the pause menu showed the
     dialog UNDERNEATH the still-open menu, with state.ui stuck on 'menu' so E
     could not advance it — four menu buttons that appeared to do nothing. See
     openDialog() in ui/overlays.js; npm test now holds the fix. */
  hearth: { icon: '🔥', label: 'The Hearth', door: 'openHearth',
    scene: 'works', station: 'hearth', dialog: true },

  /* ★ THE MISSION BOARD, IN THE KEEP, 2026-09-04. The steward chose the room:
     F rank IS Right Livelihood held in line with the eight folds, and fold 5
     already stands a few tiles away as a sign you can read. It is the first
     station the Keep has ever had — see SCENE_WITHOUT_PLACES below, which
     used to excuse this whole room and no longer can. */
  missions: { icon: '🗺', label: 'The Mission Board', door: 'openMissions', ov: 'missionsOv',
    scene: 'keep', station: 'missions' },
  /* ★ THE EIGHTFOLD PATH, 2026-09-05. Eight real panels with a real store,
     reachable ONLY by walking up to a stone since the ladder was built in
     July — the Lab's scar, sitting in the temple. `station: null` because they
     are signs rather than furniture; the door opens the path at fold 1 and the
     rail inside reaches the other seven. */
  folds: { icon: '☸', label: 'The Eightfold Path', door: 'openEightfold', ov: 'foldOv',
    scene: 'keep', station: null,
    note: 'eight stones you can walk up to — and now also open from here, at the first' },

  yourshelf: { icon: '📕', label: 'Your Shelf', door: 'openMyLibrary', ov: 'myLibOv', alsoAt: ['readerOv'],
    scene: 'library', station: 'yourshelf' },
  intake: { icon: '📥', label: 'Bring a book in', door: 'openBookIntake', ov: 'intakeOv',
    scene: 'library', station: 'intake' },
  index: { icon: '🗂', label: 'The Index', door: 'openIndex', ov: 'indexOv',
    scene: 'library', station: null,
    note: 'the whole collection as one list — no desk, it is the shelves themselves' },
  catalog: { icon: '📇', label: 'The Catalogue', door: 'openCatalog', ov: 'catalogOv',
    scene: 'library', station: null,
    note: 'what each book actually is, shelf by shelf' },

  planner: { icon: '✍', label: 'The Writing Desk', door: 'openPlanner', ov: 'planOv',
    scene: 'study', station: 'planner' },
  /* The desk for DOING the work a course asks for — the practice written out
     by hand before anything helps you, and the record of what you actually
     managed. It also holds "work through a book", which used to be a tab
     inside the Writing Desk: the steward's line is that the writing table is
     for writing, so studying moved out of it. */
  learning: { icon: '🧠', label: 'The Learning Desk', door: 'openLearningDesk', ov: 'learnOv',
    scene: 'study', station: 'learning' },
  /* 🌳 since 2026-09-26, when the Board began opening on the course tree. It
     was 📋, which also meant Today's Tasks and Still Open. The Learning Tree
     gave up 🌳 the same day, so one icon means one room. */
  courses: { icon: '🌳', label: 'The Course Board', door: 'openCourses', ov: 'courseOv',
    scene: 'study', station: 'courses' },
  tree: { icon: '🛠', label: 'The Learning Tree', door: 'openLearningTree', ov: 'treeOv',
    scene: 'study', station: 'tree' },
  notes: { icon: '🗒️', label: 'Your Notes', door: 'openNotesLog', ov: 'notesLogOv',
    scene: 'study', station: 'notes' },
  computer: { icon: '🖥', label: 'The Computer', door: 'openComputer', ov: 'computerOv',
    scene: 'study', station: 'computer' },
  requests: { icon: '📌', label: 'The Request Board', door: 'openRequests', ov: 'requestsOv',
    scene: 'study', station: 'requests' },

  archive: { icon: '🗄', label: 'The Archive Desk', door: 'openArchive', ov: 'archiveOv',
    scene: 'workshop', station: 'archive' },
  research: { icon: '🔎', label: 'The Research Desk', door: 'openResearchDesk', ov: 'researchOv',
    scene: 'workshop', station: 'research' },
  review: { icon: '🐫', label: 'The Caravan Desk', door: 'openReviewQueue', ov: 'reviewOv',
    scene: 'workshop', station: 'review' },
  calendar: { icon: '📅', label: "Sebastian's Calendar", door: 'openCalendar', ov: 'calendarOv',
    scene: 'workshop', station: 'calendar' },

  records: { icon: '📜', label: 'The Records Hall', door: 'openRecordsHall', ov: 'recordsOv',
    scene: 'workshopfloor2', station: 'records' },

  lab: { icon: '🔬', label: 'The Lab', door: 'openLab', ov: 'labOv',
    scene: 'workshopfloor3', station: 'makersbench' },
  /* OPENED 2026-09-26. Its placeholder had promised since July "something
     that visibly grows over real calendar time, not game-time" — which is
     exactly what your tree is, so the promise is kept rather than a new
     room built beside it (the Lab's precedent, two stations along). */
  greenhouse: { icon: '🌱', label: 'The Greenhouse — your tree', door: 'openGreenhouse', ov: 'courseOv',
    scene: 'workshopfloor3', station: 'greenhouse' },
  hall: { icon: '🧪', label: 'The Science & Research Hall', door: 'openScienceHall', ov: 'hallOv',
    scene: 'workshopfloor3', station: null,
    note: 'the Lab’s larger room — the bench, the experiments and the investigations' },

  notice: { icon: '📰', label: 'The Notice Board', door: 'openNoticeBoard',
    scene: 'cafe', station: 'notice', dialog: true },
  residents: { icon: '👥', label: "The Residents' Board", door: 'openResidentsBoard',
    scene: 'cafe', station: 'residents', dialog: true },
  grantdesk: { icon: '💰', label: 'The Grant Desk', door: 'openGrantDesk', ov: 'grantOv',
    scene: 'cafe', station: 'grantdesk' },
  coffee: { icon: '☕', label: 'The Counter', door: 'openCoffee',
    scene: 'cafe', station: 'coffee', dialog: true },
  commons: { icon: '🏛', label: 'The Commons Table', door: 'openCommonsTable', ov: 'commonsOv',
    scene: 'cafe', station: 'commons' },

  inheritance: { icon: '🗿', label: 'The Record Stone', door: 'openInheritanceHall', ov: 'groveOv',
    scene: 'grove', station: 'inheritance' },
  alexandria: { icon: '🏚', label: 'The Alexandria Stone', door: 'openAlexandria', ov: 'alexandriaOv',
    scene: 'grove', station: 'alexandria' },
};

export const PLACE_KEYS = Object.keys(PLACES);

/* THE ORDER THE MENU LISTS ROOMS IN. Checked to cover exactly the scenes
   PLACES names — no more and no fewer — so a new room cannot be added to
   the table and then quietly not appear. */
export const SCENE_ORDER = [
  // THE PAVILION — where you study alone
  // `keep` joined this list on 2026-09-04, when the Mission Board became the
  // first thing in that room you open rather than walk up to and read.
  'keep', 'library', 'study',
  // THE WORKS — where you make, meet, give and rest (2026-08-10)
  'works', 'workshop', 'workshopfloor2', 'workshopfloor3', 'cafe', 'grove',
];

/* STATIONS THAT ARE DELIBERATELY NOT PLACES, each with the reason said
   out loud. Rule 6: a room that is absent says why, and does not simply
   go missing. npm test requires every station kind in scenes.js to be
   either a PLACES entry or named here — the direction that was never
   checked, and the direction the dead `mission` place hid in. */
export const NOT_A_PLACE = {
  lift: 'a way between floors, not a floor — it only means anything from inside the Workshop',
  ledger: 'framing, not open yet — a menu door onto "not open yet" is a dead end with a button on it',
  roundtable: 'framing, not open yet',
  mailroom: 'framing, not open yet',
};

/* SCENES WITH NO PANEL AT ALL, same rule. A room is allowed to be a room
   you sit in rather than a thing you open — but it has to say so here,
   so that a real room going doorless can never pass as one of these. */
export const SCENE_WITHOUT_PLACES = {
  overworld: 'the Pavilion Grounds are the road between the Keep, the Library and the Study, '
    + 'and each of those has its own heading — the hearth moved to the Works with the Cafe it belongs to',
  /* ⚠ `keep` WAS HERE UNTIL 2026-09-04, excused as "people and the eight
     folds, not furniture". That stopped being true the moment the Mission
     Board stood in it, and leaving the excuse would have meant the one room
     with a panel in it was still listed as a room with none. It is in
     SCENE_ORDER now, which is the honest change rather than the cheap one. */
  libraryfloor2: 'shelves you face and press E; the Index and the Catalogue are the panel version of them',
  librarybasement: 'the Pavilion’s one real secret — a menu door would be a spoiler, not a fix',
};

/* The menu, grouped, ready to render. Takes the scene table so the room
   headings are the rooms’ own names rather than a second spelling of
   them, and so a scene that has quietly stopped existing shows up as a
   heading of "???" instead of being silently dropped. */
export function placesByScene(scenes) {
  return SCENE_ORDER.map(key => ({
    scene: key,
    name: (scenes && scenes[key] && scenes[key].name) || '???',
    items: PLACE_KEYS.filter(k => PLACES[k].scene === key).map(k => ({ id: k, ...PLACES[k] })),
  })).filter(g => g.items.length);
}

/* Every door the menu will call, for the export check. */
export function placeDoors() {
  return PLACE_KEYS.map(k => PLACES[k].door);
}
