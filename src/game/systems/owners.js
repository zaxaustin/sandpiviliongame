/* ================================================================
   [SYSTEMS] owners: who may write each part of the save
   ================================================================
   ARCHITECTURE.md §4 rule 1: ONE OWNER PER FIELD. Every top-level field of
   the save (freshData() in entities.js) belongs to exactly one system, and
   only that system's files may write it. Everyone else asks the owner.

   This table is the code form of DATA-ARCHITECTURE.md §2. Change one and you
   change the other, in the same commit.

   `npm test` (test/architecture.mjs) holds it in four ways:
     1. every save field has exactly one owner, and every owner names a field
        that really exists (derived from freshData(), both directions);
     2. every data.settings key has an owner;
     3. every data.<field> the code mentions is a real field;
     4. THE WRITE RATCHET: writes to a field from outside its owner's files
        are counted, and the count may only go DOWN.

   Pure data. Imports nothing, so anything (including the tests) can read it.
   ================================================================ */

/* The nine systems (ARCHITECTURE.md §3), plus the storage service, which owns
   the two fields that describe the save itself. A file under
   src/game/services/<name>/ belongs to that service BY ITS PATH, exactly as a
   file under systems/<name>/ does. */
export const SYSTEMS = ['world', 'today', 'library', 'records', 'learning',
  'growth', 'residents', 'research', 'community'];
export const SERVICES = ['storage'];

/* Field → owner. Ordered as DATA-ARCHITECTURE.md §2 lists them. */
export const OWNERS = {
  // World
  pos: 'world', waypoints: 'world', fish: 'world', fishLog: 'world', seenWelcome: 'world',
  // Today
  planner: 'today', calendar: 'today', dailyTasks: 'today', taskStats: 'today',
  paths: 'today', ideas: 'today',
  // Library
  personalLibrary: 'library', myShelves: 'library', catalogEdits: 'library', read: 'library',
  readingPos: 'library', bookMarks: 'library', bookRequests: 'library', reviewQueue: 'library',
  // Records
  notes: 'records', noteMeta: 'records', noteReach: 'records', bookNotes: 'records',
  chatNotes: 'records', activityLog: 'records', carrying: 'records',
  inventory: 'records',   // VESTIGIAL: read once by carryMigrate(); kept past step 2, see DATA-ARCHITECTURE.md §5
  // Learning
  courses: 'learning', curriculum: 'learning', myLessons: 'learning', courseWork: 'learning',
  courseArtifacts: 'learning', study: 'learning', tutorial: 'learning', temple: 'learning',
  // Growth: everything else it shows is derived on read
  badges: 'growth',
  // Residents
  aiConnections: 'residents', agentMemory: 'residents', standing: 'residents',
  messages: 'residents', ttsSettings: 'residents', butlerLog: 'residents',
  // Research (Inner court)
  hall: 'research', workshop: 'research', grantProjects: 'research',
  // Community
  commons: 'community', grove: 'community', missions: 'community',
  // The storage service
  saveVersion: 'storage', settings: 'storage',
};

/* `settings` is a bag of keys owned by the storage service as a CONTAINER,
   but each key inside it belongs to one system (DATA-ARCHITECTURE.md §2). A
   new key names its owner here, or npm test fails. */
export const SETTINGS_OWNERS = {
  carryForwardSparks: 'today',
  localBookCap: 'library',
  sebMode: 'residents',
  showContextMeter: 'residents',
  showThinking: 'residents',
  sebPermissions: 'residents',
  sebWatch: 'residents',          // how Sebastian reaches you: Windows notifications, quiet for today (C1)
  direction: 'growth',            // one sentence, yours: where you are going (Your track record, B1/B2)
};

/* Read by the code but NOT in the save yet, each with the reason. A field
   listed here may be READ but never written; npm test fails on a write. Keep
   this list short. An entry belongs here only while the feature that will
   create the field is planned and named. */
export const NOT_YET_IN_SAVE = {
  profile: 'THE-TUTORIAL-AND-SIGNING-IN.md §3: initNoteAuthor() reads it and says "user 1" until a profile exists',
};

/* Which files belong to which system TODAY, before anything has moved. A write
   from a file listed under a field's owner is legal; a write from any other
   file counts against the ratchet. ui/overlays.js belongs to no system, so
   every write it makes counts, and that is the point: it is the number that
   has to fall.

   Files move into src/game/systems/<name>/ as ROADMAP step 3 onward extracts
   them; when one moves, its path changes here in the same commit. */
export const SYSTEM_FILES = {
  world:     ['main.js', 'scenes.js', 'render.js', 'data/places.js'],
  today:     ['ui/daily-tasks.js', 'data/daily-tasks.js', 'data/the-day.js', 'data/watch.js'],
  library:   ['ui/study-table.js', 'data/book-storage.js', 'data/chapters.js', 'data/marks.js',
              'data/shelf-rules.js', 'data/book-title.js', 'data/demo-shelf.js', 'data/reading-shelves.js', 'data/library-growth.js', 'data/shelf-share.js'],
  records:   ['data/carrying.js', 'data/note-reach.js', 'data/note-versions.js', 'data/records.js',
              'data/friction.js'],
  learning:  ['ui/course-board.js', 'ui/course-tree.js', 'ui/learning-desk.js', 'ui/lesson-tree.js',
              'ui/tutorial.js', 'data/course-format.js', 'data/course-tree.js', 'data/tutorial.js',
              'data/course-prompt.js', 'data/starter-courses.js', 'data/plan-to-lesson.js',
              'data/lesson-doc.js', 'data/course-folder.js', 'data/module-evidence.js'],
  growth:    ['data/growth.js', 'data/badges.js', 'data/track-record.js', 'data/schedule-mirror.js', 'ui/tree-canvas.js'],
  residents: ['ui/residents.js', 'ui/messages.js', 'data/messages.js', 'data/roles.js', 'data/memory.js',
              'data/intents.js', 'ui/butler-bar.js', 'ui/watch.js'],
  research:  [],
  community: ['ui/missions.js', 'data/missions.js', 'data/commons-packets.js', 'data/bequests.js',
              'data/sourcing.js'],
  storage:   ['data/store.js'],
};

/* The storage service performs MIGRATIONS, and a migration necessarily writes
   every field, so the lines between each pair of markers below are the storage
   service's whatever field they touch. Everything else, in the same files too,
   is held to the ratchet like any other code.

   Since ROADMAP step 2 (2026-12-20) the migrations live in the storage service
   proper (services/storage/, owned by path), and there are two zones, both
   narrow:
     1. the MIGRATIONS array itself: numbered, each runs once per save;
     2. the LOAD in entities.js: the one migrate() call, plus the fields that
        are NEVER trusted from a save and so are reset on every boot (the
        Kokoro voice says what was on ANOTHER machine's disk).
   A zone may sit only in a storage file or in that load; npm test fails on a
   zone anywhere else, because a zone is an exemption and an exemption anyone
   can draw is no ratchet at all. */
export const MIGRATION_ZONES = [
  { file: 'services/storage/migrations.js',
    from: 'export const MIGRATIONS = [',
    to: 'export const LATEST' },
  { file: 'entities.js',
    from: 'const loaded = Store.load();',
    to: 'export function persist(' },
];
