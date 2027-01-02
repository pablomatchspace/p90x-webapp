# Changelog

One entry per merged epic. From E16 onward, package semver maps to the
`1.E{epic}.U{story}` display format; this supersedes E13's minor/patch rule.
The bump and its entry land inside the epic's own PR, so the deployed app
(More → Help) always names the last merged epic.

From the first post-1.E20.U128 hotfix onward, bug-fix-only releases (no new
story) append a bug-release counter: package `-bN` prerelease suffix →
display `1.E{epic}.U{story}.B{NN}` (zero-padded). A fresh story release
carries no suffix and displays `B00` — nothing's been fixed against it yet.
Each bug fix increments N from the last one merged against the _same_ story;
a new story resets it to B00. PRs #33 and #34 predate this convention and
didn't bump the package version — they're numbered B01/B02 here for a
continuous record; #33's package column is left at the un-suffixed version
that was actually shipped.

## 1.E53.U220.B01 (package 1.53.220-b1) — 2027-01-02

- P90X3 Accelerator: from 15:10 on, the guided timeline is 10 seconds later, as in the complete video that is available
  now. If its audio file is on your device, load it again.

## 1.E53.U220.B00 (package 1.53.220) — 2027-01-02

- **New: Performance Academy** by Amoila Cesar, the seventeenth program: six workouts for strength, speed and control, each
  once a week for four weeks. There is no official calendar, so this plan is the app's own.
- Full Body Strength and Momentum & Control log weights and reps; Speed & Power has guided timelines.
- Schema **v21**: the new program. Existing data is unchanged.

## 1.E52.U218.B00 (package 1.52.218) — 2027-01-02

- **New: three programs by Shaun T.** **INSANITY** (nine weeks, with its Fit Test five times), **INSANITY MAX:30** (eight
  weeks, main calendar or **Ab Maximizer** with Pulse and more abs) and **DIG IN** (30 days with dumbbells and a bench).
- **Max Out time** for INSANITY MAX:30: tap "I maxed out" at your first break during play, or enter minutes and seconds in
  the log. The day and the log show your last and your best time, the round report your first, last and best.
- **The play timer keeps up with the video.** When the phone slept or another app was open, play goes on where the video
  is now, and the moves in between count as done. A run that was left open for hours is paused where it was.
- DIG IN has the moves, rounds and rep targets of its 13 workouts for logging weights and reps. All INSANITY and MAX:30
  workouts on the calendars have a guided timeline; the Fit Test logs the reps of its eight moves.
- The start screen shows a second calendar right after the program's first one. Programs with many optional workouts keep
  them folded on the day.
- Audio files can carry the program's name in front ("DIG IN - Chest 1.mp3"), because MAX BUILT has a Chest 1 as well.
- THE WORK, week 1 day 7: the guided timeline now belongs to the right video. P90X3 Accelerator now has its cool-down.
- Schema **v20**: the new programs and the Max Out time. Existing data is unchanged.

## 1.E51.U213.B03 (package 1.51.213-b3) — 2027-01-01

Small points from a third review, which found nothing serious.

- Hearing a part of a workout again no longer takes saved moves back. Audio that is still open at its end leads to
  the summary.
- The weight hint stays when the last session of a move had reps but no weight.
- A round without a start date no longer offers today as its date, and two more screens lead to its date instead of
  to Import. Restoring a round keeps a height or age entered later.
- Personal records finds "push up" and "pushup" as well as "Push-Up".
- INSANITY: Unhinged Overdrive 4 to 6 ask for no dumbbells.

## 1.E51.U213.B02 (package 1.51.213-b2) — 2027-01-01

Fixes from a second review.

- **The timer and the audio play together again** on P90X and Generation Next: starting the timer no longer closes
  the audio.
- **After Stop or a reload, the done list no longer fills up with moves you did not do.** In Chrome it counted
  everything before the point where the audio went on.
- Stop, close or a reload in the last minute keeps the moves done so far.
- The audio counts for the day it was started for, so opening another day of the same workout no longer completes
  that one.
- A reload on the summary keeps your corrections.
- A round that only lost its start date can go on, but no other program can start on top of it. Every screen says
  so and leads to its date.
- A weigh-in on the day one program ends and the next one starts belongs to the new one. Body trends rates only
  weigh-ins of the running program, and a height entered later also counts for older weigh-ins.
- Yoga X reminders are 30 minutes long when Yoga X is set to the P90X3 version.

## 1.E51.U213.B01 (package 1.51.213-b1) — 2027-01-01

Fixes from a full review of the last six releases.

**Playing along with the audio**

- The list of done moves now follows what you really heard. It survives Stop, a reload and a locked phone; a
  jump, on any screen, marks nothing; and going **Back** takes a mistaken Skip back.
- The summary always comes: when the file ends a moment early, and with **Skip** after the last move. Leaving it
  puts the audio away, so opening the workout again no longer overwrites what was saved.
- Every workout keeps its own position, for up to three hours while the app stays open. After that it starts over.
- Dynamix can be played on P90X3 rest days. A move in the warm-up no longer counts for the same move in the main part.
- The player stops when you switch it off, and when its file is replaced or removed. If a file cannot be played,
  the Audio link comes back.

**One history across programs**

- Calories, FFMI and the body cards use the start weight and body fat of a new program until its first weigh-in,
  not the last one of an older program. Archiving takes start values only from the round itself.
- Each weigh-in in the Body history is measured against the start weight and targets of its own program.
- A restored round no longer counts the weigh-ins of a program that ran in between.
- Rep hints are back on a second run of a program, and a workout with the same move twice hints each row by itself.
  "Pull-Over" and "Pullover" are one move.
- Typing stays fast with many finished programs, and the Body history shows the newest 90 lines first.

**Programs**

- The planned program is offered only when no round is open. A round without a start date says so on Rounds, and
  restoring another round can no longer overwrite it.
- Calendar events have the real length of P90X and Generation Next workouts.
- P90X programs are called **P90X Classic** and **P90X Lean** everywhere.
- INSANITY: Unhinged asks for dumbbells only where the video uses them. Its two calendars are compared only where
  they can be.

## 1.E51.U213.B00 (package 1.51.213) — 2027-01-01

- **The app is called PowerTracker**, with a "PT" icon. Your data, backups and cloud sync stay as they are.
- New backup files are named `powertracker-data-YYYYMMDD.json`; older ones still import.

## 1.E50.U211.B00 (package 1.50.211) — 2027-01-01

- **New: plan your next program.** Rounds has an **Up next** card: pick the program and its start date while
  another one is running. When that one is finished, every screen offers the planned program and the start
  screen is filled in. Nothing starts by itself.
- **New: reminders.** Schedule → Reminders downloads your remaining workouts as a calendar file, at the time
  and with the reminder you choose, for the calendar app on your phone.
- Schema **v19**: the planned program.

## 1.E49.U208.B00 (package 1.49.208) — 2027-01-01

- **Guided play for every cardio, yoga and mobility day** of the library programs: press **Play workout** and
  the app shows each move of the video in turn, with the time left, the next move and a short cue.
- **It can follow the workout's audio.** With the audio file on the device, **Start with audio** keeps the
  screen in step with the trainer, also when you pause or jump. Skip and Back move the audio.
- No schema change (v18).

## 1.E48.U205.B00 (package 1.48.205) — 2027-01-01

- **New: play workout audio inside the app.** Settings → Workout audio has **Load audio files…**. Pick the
  MP3s of your program once; they are copied into this browser and play offline and with the screen off.
- **Controls stay with you.** Play/pause, 15 seconds back or forward and a position bar sit above the
  navigation on every screen, and on the phone's lock screen. Beeps and spoken cues turn the audio down.
- Stored audio takes the place of the Audio link. The files stay on this device: backup and cloud sync do not
  include them. It can be switched off in More → Features. No schema change (v18).

## 1.E47.U201.B00 (package 1.47.201) — 2027-01-01

- **New: INSANITY: Unhinged**, the thirteenth program, on its official **50-day** or **100-day** calendar. Both are
  choices on the start screen and share one history.
- 28 of its 45 workouts have their moves, rounds and rep targets for logging weights and reps, in the order of
  the video. The conditioning and recovery days are done / not done.
- Schema **v18**: the new program. Existing data is unchanged.

## 1.E46.U198.B00 (package 1.46.198) — 2027-01-01

- **New: one history across programs.** Your weigh-ins stay in one body log when you finish, restore or
  delete a program. Body trends marks each program and can show just the running one.
- **Your last weight follows the move.** The first time a move comes up in a new program, Focus mode and
  the grid suggest the weight you last used for it, in whatever program that was.
- **New: Personal records** (More → Personal records): the best set of every move over all programs. Focus
  mode shows it while you train and the summary names new ones. It can be switched off in More → Features.
- **Fixed:** restoring a finished program no longer deletes the weigh-ins logged after it ended.
- Schema **v17**: the weigh-ins of finished programs move into the one body log.

## 1.E45.U194.B00 (package 1.45.194) — 2027-01-01

- **New: load all video and audio links from one file.** Settings → Workout links has a **Load links file…**
  button. One private JSON file fills in the Video and Audio buttons of every workout in every program. Its
  links replace the stored ones for the same workout; every other link stays. The app still ships no media
  links. No schema change (v16).

## 1.E44.U193.B00 (package 1.44.193) — 2026-12-31

- **New: LIIFT MORE Super Block and 6 Weeks of THE WORK.** The start screen now offers twelve programs.
- **P90X3 follows the official calendar.** "Rest or Dynamix" days are rest days that offer Dynamix as an
  option, instead of required workouts, and week 13 is no longer marked as a recovery week.
- Beast: Abs shows the 20-rep target of its weighted Russian Twist.

## 1.E43.U191.B00 (package 1.43.191) — 2026-12-31

- **New: seven more programs.** Start a round with P90X3, P90X2, Body Beast, MAX BUILT, 10 Minute MAX
  BUILT, LIIFT4 or 25 Minute Speed Train. The start screen lists every program with its length, days a
  week, minutes, trainer and first workout.
- **Weights from day one.** Every lifting workout has its real exercises, sets and rep targets, in the
  order of the video. In programs where each video comes up once, the app still shows the weight you last
  used for an exercise, whichever workout it was in, and charts progress per body part.
- Rest days, phases, optional extras and gear follow the program. The P90X booklet's macro phases show only
  for P90X and Generation Next; the goal-tuned calorie target works for all.
- Library exercises have no round-2 drop penalty (D11), because their later sets are planned with fewer reps.
- Schema **v16**: library programs and up to 10 sets per exercise. Existing data is unchanged.

## 1.E42.U186.B00 (package 1.42.186) — 2026-12-31

- **Programs of any length.** The schedule, the weekly editor, adherence, "day X of N", the planning
  window for calorie targets and the round screens now read their length, weeks, phases and recovery
  weeks from the program itself instead of assuming 90 days, 13 weeks and three phases. Groundwork for
  the BODi program library (E43); P90X Classic, Lean and Generation Next behave exactly as before. No
  schema change (v15).

## 1.E41.U184.B01 (package 1.41.184-b1) — 2026-10-28

Voice entry, voice cues and hands-free review (E30/E38):

- **Hands-free no longer logs gym talk.** Recognition is strict: an utterance with any word outside
  the grammar ("one more!", "next one", "come on") is ignored with a note. The accident-prone aliases
  "done", "back" and bare "finish" are gone — use "finish workout" and "previous".
- **The mic no longer listens to the app.** Tapping the mic while a cue is speaking now waits for the
  cue to end; one cue replacing another no longer releases and re-grabs the mic between them.
- **Phone lock / app switch.** Hands-free pauses while the page is hidden and resumes on return;
  push-to-talk simply stops. A denied mic can be retried, and a failed start no longer leaves a dead
  "Listening…" button.
- **Clearer feedback.** Quiet gaps no longer replace the last result with "try again" in hands-free;
  ignored commands say why ("Previous is off while the timer runs", "Last exercise — say finish
  workout"); the hands-free hint says a tap starts it; "22,knee 8" parses. No schema change (v15).

## 1.E41.U184.B00 (package 1.41.184) — 2026-10-28

- **New: More → Features.** Switch 13 optional parts of the app on or off — rest timer, motivation
  quotes, notes, body-fat calculators, trends & strength progress, FFMI, nutrition, gear lists, workout
  links, the adherence card, overload targets, voice entry, and beeps & spoken cues. A switch only
  hides the feature; its data (notes, links, targets, logs) is kept and pages stay reachable by URL.
  Everything is on by default. Cloud sync and Rounds are not switchable.
- Schema **v15**: `settings.disabledFeatures` (only the keys switched off are stored); existing
  documents migrate with everything on, and the choice travels with export, backup and cloud sync.

## 1.E40.U179.B00 (package 1.40.179) — 2026-10-28

- **Settings: explanations behind ⓘ.** Static how-it-works text on the Settings page (section intros,
  row hints, the Reality-check legends, the nutrition sources footnote) now sits behind a small tappable
  ⓘ next to its label; press to expand inline, press again or Escape to close. Warnings, the lock notice,
  live values, empty-state prompts and the "not medical advice" disclaimers stay visible. Wording is
  unchanged. New shared `InfoTip` component (`src/components/`). No schema change (v14).

## 1.E40.U178.B02 (package 1.40.178-b2) — 2026-10-27

- **Change — BMR is Katch–McArdle.** The nutrition target's BMR uses Katch–McArdle alone instead of
  the mean with Cunningham; Cunningham and Mifflin–St Jeor stay as cross-check figures in Settings.
  Sample persona: BMR 1 745, TDEE 2 797 kcal (likely 2 521–3 074), daily target 2 373. No schema change (v14).

## 1.E40.U178.B01 (package 1.40.178-b1) — 2026-10-27

- **Fix — FFMI scale in Settings.** The Settings → "Estimate from FFMI" target picker now shows the
  FFMI reference scale with your start, current and (typed) target FFMI, so you can see which band a
  goal lands in. It was left off the E40 release. No schema change (v14).

## 1.E40.U178 (package 1.40.178) — 2026-10-27

- **E40 — FFMI statistic and scale (U177).** Body page and dashboard get an **FFMI** card: start →
  current → change → target with a visual reference scale (Low / Below average / Above average /
  Athletic / Above the usual natural range). The bands are anchored to published values (ESPEN 17,
  population median ≈ 19, top decile ≈ 21, Kouri 25) instead of the workbook's category names — an
  intentional deviation, FFMI itself is unchanged. Normalization stays at Kouri's 1.80 m.
- **E40 — Validated TDEE (U178).** TDEE is now BMR × 1.4 plus the workout energy of your actual program
  schedule (net Compendium METs), with a likely range; BMR is the mean of Katch–McArdle and Cunningham.
  Replaces the flat × 1.55 (sample persona: 2 705 → 2 906 kcal — higher, not lower). No schema change (v14).

## 1.E39.U176 (package 1.39.176) — 2026-10-27

- **E39 — Check for updates (U176).** Help → About has a **Check for updates**
  button: it asks the server for the newest build and, if there is one, installs
  it and reloads; otherwise it says you're on the latest version (or that you're
  offline). No more waiting for the browser's own update check. No schema change (v14).

## 1.E38.U175 (package 1.38.175) — 2026-10-26

- **E38 — Audio & voice reliability (U175).** Play/focus beeps were silent on many
  devices (a fresh, suspended AudioContext per cue); they now share one context
  unlocked by the Start tap, are louder, and are pre-scheduled on the audio clock so
  they keep sounding with the screen off. Spoken cues follow the beep instead of
  talking over it, always use an English voice, no longer get dropped after a cancel,
  and stop when you stop or leave. Hands-free voice entry no longer loops on
  network/mic errors, ignores stale recognizer events, and mutes the mic while the
  app speaks. No schema change (v14). Spoken cues still need the screen on.

## 1.E37.U174 (package 1.37.174) — 2026-10-26

- **E37 — Workout gear (U174).** Every workout now says what gear it needs:
  a "Gear" line on Today's workout cards, a gear row on each workout's page
  and the Workouts list, the same before Play starts and on every Focus step, and a
  "Gear for the next 7 days" roll-up on Today. Display only — no gear-owned
  tracking, no schema change (v14). Generation Next gear comes from the
  requirements doc; Classic/Lean gear is authored from the catalog and is not
  workbook-verified.

## 1.E36.U173.B02 (package 1.36.173-b2) — 2026-10-26

- **fix(workouts): bonus detail copy & voice round feedback.** A bonus fiver's
  detail page no longer says it's "logged from rest days" — it points to Today,
  where bonuses are added. Voice entry on a single-round card (E36) now says
  "this card is round N, nothing logged" when you name another round, instead
  of the generic "no matching field" message (wording later settled on "round N isn’t on this card") (`mismatchedRound`). Bonus on a
  rest day via URL is intentionally left as is. Summary checklist labels
  (B01) now stay unique across every timeline and name two-direction moves by
  their shared base (`loggedLabels`).

## 1.E36.U173.B01 (package 1.36.173-b1) — 2026-10-26

- **fix(play): summary checklist labels.** The guided-play summary built each
  row's label by truncating the exercise id to four words, so left/right pairs
  (Kenpo X, Cardio X, Generation Next bonus Glutes) rendered as identical rows
  and long ids lost their tail ("squat hand release in"). Rows now use the
  timeline's own move name (`loggedLabels`), keeping "— Left" / "— Right".

## 1.E36.U173 (package 1.36.173) — 2026-10-26

- **E36 — Generation Next video-faithful logging (U171–U173).** Strength days now
  log every move the video does, in video order: bodyweight moves (push-ups,
  pull-ups, jump squats, burpees, planks…) log reps + modified reps, scored like
  Classic knee/chair rows; holds log seconds; finisher rounds follow the video
  (EMOMs 3 rounds, Push/Pull ladders 5 rungs, Full Body Power's accumulator one
  lap per round, Full Body Strength's buy-in/cash-out as one AMRAP row). Focus mode
  now shows one card per round and walks each block round by round — every move
  once, then again — with Full Body Power's clusters and the buy-in/cash-out
  bookends in place (decision D10). Core Circuit is rebuilt from its video (two
  4-move blocks and an AMRAP finisher). Voice entry understands "modified reps".
  Tracker moves keep their ids, so logged sessions are untouched; schema unchanged
  (v14). E35 (Portion Fix) stays reserved and blocked on BODi's container-plan PDFs.

## 1.E34.U170 (package 1.34.170) — 2026-10-26

- **E34 — P90X Generation Next Focus Play (U167–U170).** Guided Play timelines
  for every Generation Next completion workout — Plyometrix, Speed and Agility,
  Accel/Decel, Cardio Boxing, Active Mobility, Active Flexibility, Myofascial
  Release — and the five bonus fivers, authored from the E33 oracle through a
  small builder (`timelines/gennext/build.ts`: blocks × rounds with work/rest
  breaks, timed flows, rep-target tests). Bonus fivers can be played on any
  program day. Golden tests pin each timeline's structure and keep its timed
  total within the video length; `e2e/gennext-play.spec.ts` plays a scheduled
  day and a bonus on desktop and realme. Strength days keep focus mode; Core
  Circuit has no video, so no timeline.

## 1.E33.U166 (package 1.33.166) — 2026-10-26

- **E33 — P90X Generation Next program, story U166: journey E2E, oracle doc &
  release.** `e2e/gennext.spec.ts` (desktop + realme 16 Pro+) runs start
  Generation Next → bonus add-on → log a 5-round Squat Thruster finisher (score
  R×W/10) → pillar-grouped Workouts → complete the round → start Classic (no
  cross-suite comparison), plus the Settings lock. New oracle
  `docs/requirements/gennext-workouts.md`: calendar, Dumbbell Tracker, and every
  workout's warm-up / blocks / rounds / timing / finisher with video timestamps,
  the video↔tracker differences and open questions. Visual baselines updated for
  the 3-option start screen and the locked Settings program row.
  Review fixes: workout, focus and play routes only accept the active suite's
  workouts (`hasWorkoutIn`), and bonus fivers are managed from Today only.

## 1.E33.U165 (package 1.33.165) — 2026-10-26

- **E33 — P90X Generation Next program, story U165: 5-minute bonus add-ons.** On
  any Generation Next day (Today and day detail), "Add a 5-minute bonus" offers
  the five fivers (Abs, Arms, Classic Push-Pull, Glutes, Shoulders). Adding one
  logs it done in its own session on that program day; its card then shows the
  usual completion buttons. Bonuses never change day status or adherence — a
  test pins that a done bonus on an undone day leaves both unchanged.

## 1.E33.U164 (package 1.33.164) — 2026-10-26

- **E33 — P90X Generation Next program, story U164: program-aware UI.** Workouts
  lists only the active suite — Generation Next grouped by pillar (Metabolic
  Overload, Neuro-Performance, Active Recovery) plus the 5-minute bonus fivers —
  under a "<program> — every workout" subtitle. Workout links in Settings cover
  the active suite only; the Yoga timeline setting shows only for P90X. Calendar
  cells get short codes for every `gn-*` workout.

## 1.E33.U163 (package 1.33.163) — 2026-10-26

- **E33 — P90X Generation Next program, story U163: start choice & program lock.**
  `/start` offers Classic, Lean and Generation Next ("Which program?"). Once a
  round runs, the program is locked: Settings shows it read-only with a link to
  Rounds (the Classic↔Lean switch and its confirm dialog are gone — amends D8).
  Round-over-round comparisons only list rounds of the same program suite.
  `e2e/lean.spec.ts` now covers choosing Lean at start, the lock, and a Lean v1
  backup importing as Lean; the Cardio X play test imports a Lean copy of the
  sample instead of switching variants.

## 1.E33.U162 (package 1.33.162) — 2026-10-26

- **E33 — P90X Generation Next program, story U162: dumbbell logging & D9 scoring.**
  The strength grid groups Generation Next rows under Block 1 / Block 2 / Finisher
  headings (Dumbbell Tracker layout); finishers log 5 rounds of reps × weight.
  Scoring is the unchanged Classic engine (decision D9): R×W/rwDivisor averaged
  over entered rounds, no 2-round drop penalty. Pinned by tests, as is
  Myofascial Release counting as a required completion workout.

## 1.E33.U161 (package 1.33.161) — 2026-10-26

- **E33 — P90X Generation Next program, story U161: generated program data.**
  `tools/gen_gennext.py` transcribes the BODi Workout Calendar (90 cells, week 13
  six days, recovery weeks 4/8/13) and the Dumbbell Tracker (7 workouts, Block 1 /
  Block 2 / Finisher, 5-round finishers) into `src/data/gennext.json` and
  self-verifies before writing. `programData` serves it behind the same
  `ProgramRef` API: 14 `gn-*` workouts with a `pillar` (MOT / NPT / ART), 5 `bonus`
  fivers, and `block` on every dumbbell exercise. Golden-master tests pin day 1,
  the week-6 Wednesday cell (Push Strength), every Myofascial Sunday and the
  tracker layouts.

## 1.E33.U160 (package 1.33.160) — 2026-10-25

- **E33 — P90X Generation Next program, story U160: program suites & variants
  (schema v14).** A program is now a suite plus a variant — `ProgramRef`
  `{ suite: 'p90x', variant: 'classic' | 'lean' }`, with `gennext` reserved for
  Generation Next — replacing `ProgramKey`. `settings.program` and every
  `archivedRounds[].program` hold the ref; `MIGRATIONS[13]` maps old Classic/Lean
  strings (live and archived) and leaves anything else for validation to reject.
  Exercise entries now allow 5 rounds (Generation Next finishers).
  `programLabel`, `workoutsFor(suite)` and `loggableWorkoutsFor(suite)` replace
  hardcoded labels and the global loggable list; a `v14` schema fixture joins
  the historical set and the unmapped-key check rejects leftover program strings.

## 1.E32.U159 (package 1.32.159) — 2026-07-17

- **E32 — Schema migration safety, story U159: pre-migration safety backups & snapshot validation.** Adds automated safety backups prior to schema migration, isolates historical test data into static JSON fixtures, and validates that migrated historical formats are free from unmapped outdated fields.
  - **Pre-Migration safety backups**: When the application boots and detects an older schema version, `loadState()` automatically writes a copy of the raw stored document to a dedicated `p90x.backup.pre-migration.v{version}` key in `localStorage` before executing the migration pipeline.
  - **Static JSON snapshots**: Frozen JSON mocks for schemas v1 to v13 are saved as fixtures under `src/test/fixtures/schema/` to decouple historical validation from code changes.
  - **Unmapped key auditor**: `migrations.test.ts` dynamically loads all 13 snapshot JSON files and runs a recursive key checking suite ensuring no unmapped keys (`rounds` at root, `status` inside session, or `main`/`secondary` inside exercise rounds) remain after migrating.

## 1.E31.U158.B02 (package 1.31.158-b2) — 2026-07-17

Second bugfix batch. Resolves functional and state-management discrepancies discovered during validation.

- **Fix: Workout session and log residue database bloat.** Clearing all round values, notes, annotations, completion markers, or completion status from a workout session now completely garbage-collects the empty session and empty log from state, preventing sync and export payload database bloat.
- **Fix: Weight loss color thresholds for gaining targets.** Configures `lossThreshold` to detect if target weight >= start weight. Evaluates boundaries correctly based on weight gain relative to target gain instead of assuming only weight loss, resolving target coloring mismatches for muscle building / FFMI goals.
- **Fix: Navy body fat height parameter initialization.** Pre-fills the height input in the Navy body fat calculator directly from settings, converting automatically to the active unit.
- **Fix: Custom quote blank editor onBlur desync.** Restores the original quote text visually in the motivation editor if the user blurs the input while empty.
- **Fix: Rest timer custom input preset reset.** Ensures clicking preset options completely clears custom draft buffers.

## 1.E31.U158.B01 (package 1.31.158-b1) — 2026-07-16

Adversarial re-review of E31 (8 independent finder passes: line-by-line diff,
removed-behavior audit, cross-file trace, reuse, simplification, efficiency,
altitude, CLAUDE.md conventions). Two real bugs and several completeness gaps
confirmed and fixed; findings that turned out to be deliberate, already-made
architecture decisions (barrel-granularity vs. bundle size; the migration
walker's hand-enumerated call sites) are left as documented tradeoffs, not
re-litigated.

- **Fix: migration could crash the app on boot instead of degrading
  gracefully.** The v12→v13 migration step (U156) assumed every renamed
  container was an array, and — one level deeper — that every _element_
  inside an otherwise-valid array was itself a plain object. A hand-edited or
  partially-corrupted-but-valid-JSON document (`"rounds": {}` instead of an
  array; or a well-formed `sessions` array containing a `null` element; same
  for `entries` and `rounds`) threw an uncaught `TypeError` during the rename
  walk. `loadState()` runs at module-load time, so this crashed the entire
  app at boot instead of showing the documented corrupt-storage recovery
  banner (CLAUDE.md: "loading an old/corrupt document must degrade to a clean
  empty state with a recovery offer, never a crash"). Fixed with an
  `isRecord` guard at every level of the walk (container _and_ element), so a
  malformed value is skipped rather than dereferenced; the archive is still
  moved to its new field name without reshaping it, so Zod's validation at
  the end of `migrateToCurrent` continues to correctly reject a malformed
  document as corrupt — matching the pre-refactor behavior exactly, just
  under the renamed field. Seven new failing-test-first cases cover both the
  container-shape and element-shape scenarios at each depth.
- **Fix: `ScheduleOp.createdAt` bypassed the U158 clock port.** `newSkipOp`/
  `newSwapOp`/`newRemapOp` (`lib/schedule/ops.ts`, unrelated to this epic's
  own commits but audited as part of verifying the clock port's completeness)
  stamped `createdAt` via a direct `new Date()` call inside otherwise-pure
  domain code — the one remaining persisted timestamp that didn't go through
  `clock.nowISO()`, contradicting the U158 CHANGELOG's own claim. `createdAt`
  is now a required parameter, supplied by the two call sites
  (`RescheduleSection.tsx`, `WeeklyEditorPage.tsx`) from the clock port.
- **Fix: `Sex` type still duplicated after U154.** U154's commit explicitly
  said it unified the duplicate `Sex` type, but only `feasibility.ts` was
  updated — `nutrition.ts` still declared two inline `'male' | 'female'`
  unions. Now imports `Sex` from `@/lib/body` like `feasibility.ts` does.
- **Fix: dead `PersistencePort`/`SyncPort` conformance scaffolding.** U158
  added `persistencePort`/`syncPort` consts described as "the seam main.tsx
  plugs in," but `main.tsx` still called `attachPersistence()`/`attachSync()`
  directly — nothing consumed the ports. `main.tsx` now goes through
  `persistencePort.attach()` / `syncPort.attach()`, making the seam real.
- **Fix: `restoreBackup` didn't emit `documentReplaced`.** It performs the
  same wholesale document swap as `replaceData`, which does emit the event —
  the omission was a live inconsistency in the store's own lifecycle-event
  contract (no current subscriber, but the next one to rely on
  `documentReplaced` firing for "every full replacement" would have silently
  missed backup restores).
- **Simplify:** removed the redundant `active`/`clock` indirection in
  `state/ports.ts` (no caller destructures `clock`, so a live `let` binding
  reassigned by `setClock`/`resetClock` is equivalent and simpler).
- **Efficiency:** `architecture.test.ts`'s `importSpecifiers` is now memoized
  — it was re-parsing every file in `src/lib` from disk up to 4× per test
  run, once per `it()` block that scans the same file list.
- Also strengthened `architecture.test.ts` to scan `vi.mock`/`require`
  specifiers and reject `zustand`/`immer` imports from the domain layer, and
  refreshed `docs/PRD.md`'s document-shape example and `docs/CONTEXT-MAP.md`
  /`CLAUDE.md`'s module lists, which had drifted from the finished U157/U158
  layout.

## 1.E31.U158 (package 1.31.158) — 2026-07-16

- **E31 — Domain-driven design alignment, story U158: ports & typed store
  events.** The application layer's impure dependencies now sit behind
  `state/ports.ts`: actions stamp `loggedAt`/`createdAt`/`archivedAt` through
  an injected `clock.nowISO()` (swappable in tests), and the persistence and
  sync wirings are declared as `PersistencePort`/`SyncPort` contracts. The
  store emits typed lifecycle events — `reset` and `documentReplaced` — and
  the sync engine subscribes to `reset` like any other consumer, replacing
  the bespoke mutable `setResetListener` hook. Behavior identical (reset
  still pauses sync before the debounced push can clobber the cloud copy);
  journeys + sync e2e green.

## 1.E31.U157 (package 1.31.157) — 2026-07-16

- **E31 — Domain-driven design alignment, story U157: application layer &
  domain invariants.** Every business rule that lived in the 500-line
  `actions.ts` (or implicitly in the UI) is now a named, unit-tested pure
  function in its bounded context: session upsert & the lazy-create/prune
  entry rule (`workouts/sessions`), timer/player/scoring guards
  (`workouts/playerSettings`, `applyScoringPatch`), the sorted/prune body-log
  upsert (`body/bodyLog`), the never-overwrite program-start guard
  (`schedule/program`), the round freeze/seed/restore rules
  (`rounds/archive`), nutrition-override and media-link guards, and the
  custom-quote list rules. `actions.ts` is now a barrel over six thin
  per-context use-case modules (`src/state/actions/*`) — call sites are
  unchanged. The architecture test gains a layering rule: UI components never
  touch the store's `mutate`/`getState` — writes go through the application
  layer. Behavior identical; 28 new domain tests pin the extracted rules.

## 1.E31.U156 (package 1.31.156) — 2026-07-16

- **E31 — Domain-driven design alignment, story U156: persisted-field renames
  (schema v13).** The document now speaks the glossary's language: the
  top-level `rounds` archive is `archivedRounds` (no longer colliding with an
  entry's exercise rounds), the cardio COMPLETED? dropdown is
  `session.completion` (no longer shadowing the `completed` boolean), and the
  exercise-round pair `main`/`secondary` is `reps`/`assist` (`assist` holds
  knee/chair reps, the R×W weight, or the other-side count — and no longer
  collides with the catalog's `exercise.secondary` row kind). Migration
  12→13 renames in place — live logs and every archived round's logs — with
  values untouched; older exports (including the shipped v1
  `sample-data.json`) still import through the full chain. Display labels,
  scoring, and all derived numbers are unchanged.

## 1.E31.U155 (package 1.31.155) — 2026-07-16

- **E31 — Domain-driven design alignment, story U155: branded unit value
  objects.** The canonical metric storage units are now branded types in
  `shared/units.ts` — `Kg`, `Meters`, and `BodyFraction` (a 0–1 composition
  fraction covering body fat, water and bone) — applied to every
  unit-carrying schema field (settings height/startWeight/startBodyFat,
  limits, targets, body-log entries, round snapshots). Assigning a raw or
  wrongly-converted number to a canonical field is now a compile error;
  values are constructed at the existing conversion boundary (`unitToKg`,
  `unitToM`, `percentToFraction`, the body-fat calculators, `planFromFfmi`).
  Brands are compile-time only: constructors are pure casts and the schema's
  runtime validation is byte-for-byte unchanged, so no document, import, or
  formula behaves differently.

## 1.E31.U154 (package 1.31.154) — 2026-07-16

- **E31 — Domain-driven design alignment, story U154: physical bounded
  contexts.** `src/lib` is reorganized into the seven context directories the
  context map named — `schedule/`, `workouts/`, `body/`, `nutrition/`,
  `rounds/`, `sync/`, `shared/` — each publishing its API through an
  `index.ts` barrel. A new `architecture.test.ts` enforces the rules in
  `npm run test`: every module lives in a context, cross-context imports go
  through the barrel and respect the allowed-dependency DAG, contexts never
  import their own barrel, and the domain layer never imports state or UI.
  Two identical `Sex` types (bodyFat, feasibility) are unified. Pure
  restructure: no behavior, formula, or persisted-schema changes — the full
  suite runs unchanged.

## 1.E31.U153 (package 1.31.153) — 2026-07-16

- **E31 — Domain-driven design alignment, story U153: ubiquitous language.**
  New [`docs/GLOSSARY.md`](docs/GLOSSARY.md) pins the app's vocabulary to the
  workbook's (term → schema field → code identifier), and
  [`docs/CONTEXT-MAP.md`](docs/CONTEXT-MAP.md) names the seven bounded
  contexts of `src/lib` (schedule, workouts, body, nutrition, rounds, sync,
  shared) with their allowed-dependency matrix — the map U154 will make
  physical. One code-internal rename resolves the glossary's worst collision:
  the `Round` type (an exercise's attempt column) is now `ExerciseRound`,
  distinct from a 90-day round (`ArchivedRound`). No persisted-schema or
  behavior changes.

## 1.E30.U152 (package 1.30.152) — 2026-07-16

- **E30 — Voice rep entry in focus mode.** The focus card grows a
  **push-to-talk mic** (Web Speech recognition, pinned en-US,
  feature-detected — browsers without it simply don't render the button).
  Say **"reps 22, knee 8"** and the values land in the named fields through
  the ordinary `setRoundValue` pipeline, so ghosts, drop verdicts and E29
  targets react as if typed; bare numbers fill the card's fields positionally
  from the first empty one, "round 2 …" scopes values on multi-round cards,
  and numbers work as digits or words ("twenty-two", "a hundred and five",
  "and a half"). Whole-utterance **"next" / "previous" / "finish workout"**
  drive the card buttons (U150 pure parser, U151 mic UI). An opt-in
  **Hands-free** toggle (persisted `player.voiceHandsFree`, **schema v11 →
  v12** with migration, default off) re-arms the mic after every utterance —
  a whole strength session logs without touching the screen; arming always
  requires a tap and no audio or transcript is ever stored. `aria-live`
  feedback echoes what was heard; denied mics degrade to a message. Help
  gains an **Audio & voice** guide — the E26 cues explained plus a voice
  phrasebook. New `e2e/voice.spec.ts` journey (stubbed recognizer, incl. an
  unsupported-browser case) and refreshed linux visual baselines for the
  focus cards and Help (U152).

## 1.E30.U152.B01 (package 1.30.152-b1) — 2026-07-16

- **Working agreement: TDD + decision gate (CLAUDE.md, no app code).** Agent
  instructions now mandate test-driven development — red-green-refactor for
  `src/lib`/`src/state`/`worker`, a failing reproduction test before any bug
  fix, and behavior-focused test discipline — plus a new non-negotiable rule 6:
  every product-scope, ambiguity, requirement, or trade-off decision (features
  and bug fixes alike, however small) is batched and put to the user as options
  with a recommendation before any code is written.

## 1.E29.U149 (package 1.29.149) — 2026-07-16

- **E29 — Progressive-overload targets in focus mode.** Focus mode now states
  the goal before the set instead of only judging it afterwards. Each exercise
  card shows **`Target: beat N`** — the latest earlier logged net score in
  this round (U147, same walk-back as ghost prefill so skipped weeks don't
  blank it), falling back per exercise to the **newest archived round that
  logged it** (E28) with that round's frozen scoring snapshot, so day 1
  of round 2 still has a number to chase. The line tints live as entries land
  (U148): emerald when beaten, amber when matched/behind. The finish summary
  adds **`Targets beaten: X of Y`** alongside the PR line — target = beat
  _last time_, PR = beat _all_ history. Nothing stored (rule 2); new
  `e2e/overload.spec.ts` journey and refreshed linux focus-mode visual
  baselines (U149).

## 1.E28.U146 (package 1.28.146) — 2026-07-15

- **E28 — Round lifecycle: archive, end-of-round report & round-over-round
  comparison.** A 90-day round can now end without export-and-reset. Schema
  v11 adds a top-level `rounds` archive (U143): **More → Rounds** completes
  the running round with a guarded flow — label, an opt-in that seeds the
  next round's SETUP start stats from the latest weigh-in, an export nudge —
  moving its ops/logs/weigh-ins plus a frozen snapshot of the round-scoped
  SETUP inputs (scoring params, height, start stats, targets, limits) inside
  the document, then resetting the app for round 2; archives restore (while
  no round runs), rename and delete (U145). The **round report** (U144,
  `/rounds/live` + `/rounds/:id`) turns day 90 into a deliverable: adherence
  headline, body first→last deltas against targets, per-workout net-score
  first→last and cross-workout top movers — all recomputed by the existing
  engines from the frozen raw inputs, so an archived report never shifts when
  later rounds retune Settings; the Dashboard gains a round-complete card
  once the last program day is reached. **Round-over-round** (U146) overlays
  any other round on the report: body metrics aligned by day-of-round,
  workout net totals by occurrence index (reschedule-tolerant), plus
  adherence side by side — the other round always dashed grey.

## 1.E27.U142.B02 (package 1.27.142-b2) — 2026-07-15

- **Bug fix**: the Today nutrition card showed the P90X booklet's daily calories
  (1,800) and the evidence-based target (2,400) as two same-weight numbers with no
  explanation, reading as contradictory instructions. `Your target` — the
  goal-tuned, evidence-based recommendation — now leads the card with a one-line
  explainer ("aim for one daily intake, not both"); the booklet's plan is tucked
  behind a `P90X booklet plan` disclosure (auto-expanded only when no personal
  target exists yet, so a number always shows).

## 1.E27.U142.B01 (package 1.27.142-b1) — 2026-07-15

- **Body-trends chart legibility (bug fix).** Two follow-up fixes to the E25
  charts after real-data feedback:
  - The 7-day trend overlay now draws in a neutral grey instead of the metric's
    own colour. On a sparse chart the blue metric line, its dotted
    carried-forward span, and the blue dashed trend were three near-identical
    blue strokes; the grey trend now reads clearly as a separate, derived line.
  - The body-composition chart plots fat on its own right-hand y-axis (`LineChart`
    gains an opt-in `axis: 'left' | 'right'` per series). Lean (~57 kg) and fat
    (~11 kg) no longer share one scale that flattened both lines against the
    edges — each axis auto-scales to its series and is tinted to match it, so the
    recomposition (lean up, fat down) is actually visible. Single-axis charts are
    byte-identical (visual baselines unchanged).

## 1.E27.U142 (package 1.27.142) — 2026-07-14

- **E27 — Workout media deeplinks in focus & play mode.** Focus mode and guided
  play mode now render the same E23 `MediaLinks` launch buttons as the Today
  card and workout detail screen (U142): a workout's configured video/audio
  deeplinks open in a new tab right next to the step/idle controls, so the
  session video can be launched — or relaunched mid-session, since play mode
  keeps the buttons visible during playback too — without leaving the play
  flow. Renders nothing until a link is configured in Settings, exactly like
  the other surfaces.

## 1.E26.U141 (package 1.26.141) — 2026-07-14

- **E26 — Audible play-mode coaching: distinct rest beep & spoken exercises.**
  Rest phases now sound different from work phases (U140): a work/next-step
  switch keeps the brisk double 880 Hz chirp, a rest start plays a lower
  falling 660→440 Hz two-tone — `beep(kind)` in `timerUtils`. Play mode and
  focus-mode playback also speak the workout aloud (U141) via the Web Speech
  API: the opening exercise at Start, an up-next announcement when a
  get-ready/rest begins (worded to match each screen's own heading —
  "Get ready. Up next: <exercise>" in play mode, "Rest. Up next: <exercise>"
  in focus mode), the next exercise's name when its work slot starts,
  and a completion line at the end. Announcements are governed by a new
  persisted `player.voiceCues` preference (schema v10 + migration, default
  **on**) toggled next to Auto-mark on the play screen and, for focus-only
  strength workouts that never reach play mode, on the focus screen too;
  `speak()` no-ops where speechSynthesis is unavailable, and beeps/vibration
  are unchanged.

## 1.E25.U139 (package 1.25.139) — 2026-07-14

- **E25 — Body-trend continuity, composition units & motivation-first dashboard.**
  Trend lines no longer break on days without a weigh-in: `fillForward`
  (U138) carries the last measurement across gaps as flagged `filled` points,
  so the metric chart and the composition chart draw one unbroken line while
  markers and the crosshair still snap only to real logged days. The
  carried-forward (assumed) spans render **dashed and faded** so a flat
  "same as last weigh-in" stretch never reads as observed data, with a
  "┈ assumed (no weigh-in)" legend note; the 7-day trend is averaged from
  the real samples only, so carried-forward copies never drag it. The
  body-composition chart gains a unit toggle (U137) between absolute mass
  (kg/lb) and percent of body weight — lean % derives as 100 − BF %, so it
  works even on weigh-ins without a weight reading, and the chart defaults to
  whichever mode actually has data. The daily-motivation quote card moves to
  the top of the Dashboard (U139), the first widget below the title.

## 1.E24.U136 (package 1.24.136) — 2026-07-13

- **E24 — Recomposition-aware targets & low-carb diet style.** The target-based
  layer now honors _all_ the stored body targets instead of collapsing them
  into one scale-weight number. `targetComposition` resolves lean-mass
  increase, body-fat % and FFMI targets (any one is enough — previously the
  layer needed every input and ignored FFMI entirely) into a target lean/fat
  pair anchored to the latest weigh-in, and the energy budget prices each
  delta at its own tissue density (adipose ~7700, lean ~1800 kcal/kg — netting
  both at 7700 understated a recomp's deficit by the planned lean gain). A
  fat-loss-plus-lean-gain target now reads as a **Recomp** goal with protein
  held at 2.2 g/kg and both weekly paces shown, each clamped to its own
  muscle-sparing band. New **Diet style** setting
  (`settings.nutrition.dietStyle`, schema v9 + migration): _Low-carb_ caps the
  carb fill at the <130 g/day consensus threshold and moves the spare
  calories into fat; calories and protein are unchanged. Sources added to
  `docs/requirements/nutrition-targets.md` (Hall 2008, Barakat 2020, Feinman
  2015). The workbook's own quirky `targetWeight` formula is untouched — it
  still anchors the body-chart color scales (rule 1) but no longer leaks into
  the evidence-based layer.

## 1.E23.U135.B00 (package 1.23.135) — 2026-07-12

- **E23 — Workout media deeplinks**: each routine can carry a personal video
  and/or audio link, entered in the new **Workout links** card in Settings
  (`settings.workoutLinks`, schema v8, v7→v8 migration). Configured links
  surface as Video/Audio launch buttons on the Today/day workout cards and the
  workout detail header, opening the session media in a new tab
  (`noopener noreferrer`). Only absolute http(s) URLs are accepted — the
  schema, the input parser and the store action all reject
  `javascript:`/`data:`/relative input, so a pasted link can never inject
  script; invalid input is flagged inline and never stored, and blanking a
  field removes the link and its buttons.

## 1.E22.U132 (package 1.22.132) — 2026-07-12

- **E22 — Nutrition targets.** The app now tells you how many calories and
  which macro split to aim for. A pure engine (`src/lib/nutrition.ts`) encodes
  the published P90X Nutrition Plan guide verbatim — RMR = weight (lb) × 10,
  - 20% daily activity, + 600 kcal workout → energy amount → level chart
    (I/II/III = 1800/2400/3000 kcal), split into protein/carb/fat grams by the
    day's nutrition phase (Fat Shredder 50/30/20, Energy Booster 40/40/20,
    Endurance Maximizer 20/60/20). The workbook's nutrition tabs were excluded
    from the port, so the guide — not the sheet — is the oracle here, sourced in
    `docs/requirements/nutrition-targets.md`. Today/day pages get a **Nutrition**
    card showing the day's kcal and macro grams, following the materialized day's
    training phase so skips/remaps move the nutrition phase with the workouts.
    Settings gains a **Nutrition** section: derived energy amount / level / daily
    target (from the latest weigh-in, start weight as fallback), a phase override
    (Auto follows the training blocks), a custom daily-calorie override, and the
    three-phase split table. New `settings.nutrition` (schema v7, v6→v7
    migration); every target number stays derived (rule 2).
- **Evidence-based target layer.** Because the boxed guide is goal-blind,
  each surface also shows a **target-based** recommendation next to the program
  numbers: calories from an estimated TDEE (Katch–McArdle when lean mass is
  known, else Mifflin–St Jeor; ×1.55) plus the surplus/deficit needed to reach
  the stored target weight over the remaining program window (~7700 kcal/kg),
  clamped to muscle-sparing rate bands (Helms ≤1%/wk loss, ~0.5%/wk usable
  gain) and floored at BMR; protein 1.6–2.2 g/kg (raised in a deficit), fat
  0.8 g/kg (0.5 floor), carbs as the remainder. Reuses E20's horizon; tier-
  labelled and sourced in `docs/requirements/nutrition-targets.md`. Not medical
  advice.

## 1.E21.U129.B00 (package 1.21.129) — 2026-07-12

- **E21 — Charting upgrades.** The hand-rolled SVG charts get a crosshair
  read-out (hover/tap snaps to the nearest logged point and prints each
  series' value + date), point markers (which also make isolated entries
  between gaps visible), program-phase shading, and a dashed moving-average
  trend overlay. New charts: **Body composition** (lean mass vs fat mass —
  recomp made visible) on Body trends, **Session total** (whole-workout net
  score per session with a 3-session trend) on Strength progression, and a
  cumulative **Adherence trend** line on the dashboard's Adherence & pace
  card. All chart math stays in pure `src/lib` functions (`movingAverage`,
  `nearestX`, `adherenceTrend`, `workoutTotalTrend`) with unit tests.

## 1.E20.U128.B03 (package 1.20.128-b3) — 2026-07-12

- **Bug fix**: the grid view's round row (main reps field + secondary field,
  e.g. knee reps) didn't wrap on narrower phones, so the secondary field's
  +/− buttons rendered outside the card frame instead of stacking below the
  main field. `RoundInputs` row now wraps.

## 1.E20.U128.B02 (package 1.20.128) — 2026-07-12

- **Bug fix** (PR #34): the rest timer's custom-seconds field couldn't take
  multi-digit values (45, 100, 120, 300...); fixed three related races in the
  cloud-sync engine (an after-reset safety pause cleared before its
  restore/upload finished, an in-flight pull silently discarding a concurrent
  local edit, a debounced push dropped mid-cycle), plus a follow-up for a
  conflict the pause fix itself left behind.

## 1.E20.U128.B01 (package 1.20.128) — 2026-07-12

- **Bug fix** (PR #33): the Reality check panel paced fat-loss verdicts off
  fat-mass lost instead of scale-weight lost, wrongly flagging sound recomp
  plans as unrealistic — now paces against actual weight change and explains
  recomp cases. Also fixed a hard-coded "kg" unit ignoring the units setting,
  and Row crushing labels into an unreadable one-word-per-line column next to
  wide controls on mobile.

## 1.E20.U128 (package 1.20.128) — 2026-07-11

- **E20 — FFMI target feasibility** (PR #<N>): the estimator now rubs the target
  against reality — remaining-horizon fat-loss and muscle-gain pace verdicts
  (fat-loss first) from two published rate models shown side by side, a recomp
  flag, an approximate natural-FFMI ceiling, and a suggested achievable target,
  plus an on-pace chip on the dashboard FFMI tile. New `settings.training`
  (schema v6). Evidence-tiered and cited in `docs/requirements/ffmi-feasibility.md`;
  gain-rate models are practitioner heuristics, not RCTs — labelled as such.

## 1.E19.U121 (package 1.19.121) — 2026-07-11

- **E19 — Yoga play variants** (PR #<N>): Yoga X days play the classic timeline
  (transcript-faithful, truncated where the transcript ends) or the P90X3
  30-minute timeline — persisted preference in Settings (schema v5) with a
  per-launch override on the play screen.

## 1.E18.U118 (package 1.18.118) — 2026-07-11

- **E18 — X Stretch + Cardio X play** (PR #<N>): both workouts join play mode as
  data-only timelines — timed holds, Done-to-advance flows and rep drills;
  Cardio X logs its 12 drills done/skipped. No engine or schema changes.

## 1.E17.U115 (package 1.17.115) — 2026-07-11

- **E17 — Kenpo X play** (PR #<N>): 93-segment Kenpo timeline — timed stretch/
  cardio intervals count down; rep drills wait for a Done tap and log done/
  skipped per drill. Engine gains untimed-wait support; strength play unchanged.

## 1.E16.U112 (package 1.16.112) — 2026-07-11

- **E16 — Plyometrics play** (PR #<N>): “Play workout” runs the full Plyo video
  timeline — 76 segments (flattened splits, water breaks), authored 5s get-ready
  gaps, beep at every switch, per-jump done/skipped log (schema v4), optional
  auto-mark-done setting. Playback engine generalized; strength focus play
  unchanged. Versioning convention now `1.E{epic}.U{story}` (supersedes E13's
  minor/patch rule).

## 1.5.1 — 2026-07-11

- **E15 — Playwright test device replacement & UI validation** (PR #26): Replace emulated test
  device Pixel 7 with custom realme 16 Pro+ profile (RMX5131 specs), ensuring Playwright
  also verifies UI issues visible in screens for both desktop and the specific mobile device.
  - _Hardening pass (same PR):_ per-platform visual baselines (`-win32` committed from the dev
    machine, `-linux` from CI) so the diff threshold could tighten from 15% to **1%**; full-page
    captures instead of viewport-only; deterministic timer states (`clock.fastForward`) and a
    pinned timezone; soft, stepped assertions so all 31 comparisons run and report.

## 1.5.0 — 2026-07-11

- **E14 — FFMI target estimator** (PR #<N>): Settings → Targets & limits can now
  derive your targets from a normalized-FFMI goal (workbook 6.1 normalization) —
  implied lean mass, lean gain and weight shown live, applied behind a confirm as
  the honest lean-mass increase + target body-fat + a stored FFMI target
  (schema v3) that the dashboard KPI and trends track.

## 1.4.0 — 2026-07-11

- **E12 — Focus play timer** (PR #24): press Play and focus mode runs itself —
  work slot per step (default 60 s, adjustable), cue, rest at your configured
  duration with inputs still on the step you just did, auto-advance to the end.
  Pause / resume, +10 s, skip. Durations persist (schema v2 with a stepwise
  migration pipeline; old exports and the v1 sample import cleanly).

## 1.3.0 — 2026-07-11

- **E11 — Chest & Back focus sequence** (PR #23): focus mode plays Chest & Back
  as 24 single-round steps — round 1 in sheet order, round 2 with each push/pull
  pair swapped, matching the video. Grid, storage and scoring unchanged.

## 1.2.0 — 2026-07-10

- **E10 — Cloud sync** (PR #21): opt-in, end-to-end-encrypted cross-device sync
  against a self-hosted Cloudflare Worker + KV. D3 amended to "local-only by
  default; cloud strictly opt-in".
- Docs refresh chore (PR #19).

## 1.1.0 — 2026-07-10

- **E9 — Fresh-start onboarding** (PR #18): the `/start` route — begin a program
  by picking a date, no import needed.

## 1.0.0 — 2026-07-09

- **E0–E8 — the full v1.0.0 PRD scope** (PRs #8–#17): schedule + reschedule
  engine, workout logging with workbook-exact scoring, body log and derived
  metrics, dashboard / trends / strength progression, quotes, settings and
  body-fat calculators, hardening & release (error boundaries, a11y sweep,
  Lighthouse gates).
