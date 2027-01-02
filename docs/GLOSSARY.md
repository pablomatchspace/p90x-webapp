# Glossary — ubiquitous language

The single vocabulary for this app. Terms come from the P90X workbook
(`P90Xcel v2.05`, the oracle — CLAUDE.md rule 1); each row maps the workbook
term to its schema/code identifiers so conversation, docs, code and tests all
use the same words. When adding code, use these terms — if a concept isn't
here, add it in the same PR that introduces it.

Bounded-context column refers to [`docs/CONTEXT-MAP.md`](CONTEXT-MAP.md).

## Program & schedule (context: schedule)

| Term            | In code                                                | Meaning                                                                                                                                                                                                                     |
| --------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Program         | `settings.program` (`ProgramRef`)                      | Which program is being followed: a **suite** plus a **variant**. A program exists exactly when `settings.startDate` is non-null, and is locked until the round is completed or deleted (E33).                               |
| Program suite   | `ProgramSuite` (`'p90x' \| 'gennext'` or a library id) | The program family: P90X Classic (workbook catalog), P90X Generation Next (BODi 2026, `gn-*` workout keys) or a library program (E43, `src/data/programs/<id>.json`). Round comparisons only pair rounds of the same suite. |
| Program variant | `ProgramVariant` (`classic · lean · standard · long`)  | The schedule within a suite: `p90x` → Classic / Lean; `gennext` and the library → Standard; a program with a second calendar also → Long: INSANITY: Unhinged its 100 days (E47), INSANITY MAX:30 its Ab Maximizer (E52).    |
| Round           | `ArchivedRound`, `archivedRounds[]`                    | One full run of a program. Completed rounds are archived (raw inputs + a frozen SETUP snapshot); the current round is the live state. Distinct from an exercise round.                                                      |
| Program day     | `ProgramDay`, `programDayId` (`d001`…)                 | One slot of the program template (90 for P90X; E42 allows any length). Logs attach to the slot id, so they travel with the slot when rescheduled.                                                                           |
| Schedule        | `materialize(program, startDate, ops)`                 | The calendar mapping of program days to dates. Never stored — always recomputed from the start date and the op log (rule 2).                                                                                                |
| Start date      | `settings.startDate`                                   | Local-calendar ISO date of day 1. `startProgram` sets it once; moving it afterwards is `setStartDate` (guarded by a confirm).                                                                                               |
| Schedule op     | `ScheduleOp` (`skip` / `swap` / `remap`)               | An append-only reschedule event. Reverted ops stay in the list for the audit trail (`revertedAt`) but are ignored when materializing.                                                                                       |
| Open round      | `roundOpen`                                            | A round that is running, or has logs but no start date at the moment. Without a start date it can only go on as the program it is (`beginProgram`), and nothing can be restored on top of it (`restoreRound`).              |
| Next program    | `settings.nextProgram`, `readyPlan`                    | The program planned after the running one, with its start date (E50). Offered once no round is open; never starts by itself.                                                                                                |
| Calendar file   | `calendarFile`                                         | The remaining training days as iCalendar events with reminders, for the phone's own calendar app (E50).                                                                                                                     |
| Gap day         | `GapDay`                                               | A calendar day the schedule skips over (created by `skip` ops) — no program day lands on it.                                                                                                                                |
| Week            | `fromWeek`, `WeekSection`                              | One of the 13 program weeks (7 slots each). `remap` permutes slot order within remaining weeks.                                                                                                                             |
| Adherence       | `computeAdherence`, `Adherence`                        | Derived done/missed/pace statistics over the materialized schedule and session index. Never stored.                                                                                                                         |
| Day status      | `DayStatus`                                            | Derived per-day state: `gap · rest · done · partial · missed · pending`.                                                                                                                                                    |

## Workout logging & playback (context: workouts)

| Term            | In code                                               | Meaning                                                                                                                                                                                   |
| --------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workout         | catalog key, e.g. `chestBack` (`getWorkout`)          | One of the named P90X routines from the workbook catalog. Reference data, generated by `tools/` — never hand-edited.                                                                      |
| Pillar          | `WorkoutDef.pillar` (`MOT · NPT · ART`)               | Generation Next's training pillars: Metabolic Overload, Neuro-Performance, Active Recovery Training.                                                                                      |
| Block           | `CatalogExercise.block`                               | Generation Next grouping inside a dumbbell workout: Block 1, Block 2, Finisher (Dumbbell Tracker layout).                                                                                 |
| Bonus workout   | `style: 'bonus'` (`gn-bonus-*`)                       | Optional 5-minute Generation Next add-on attached to any program day; done/not done, never counted in day status or adherence.                                                            |
| Session         | `Session`                                             | One logged performance of a workout on a program day. One session per (workout, program day); repeat edits update it in place.                                                            |
| Exercise        | catalog `exercises[]`, `exerciseId`                   | One movement inside a strength/ARX workout (e.g. Standard Push-Ups).                                                                                                                      |
| Exercise round  | `ExerciseRound` (`exerciseRoundSchema`)               | One attempt column for an exercise — round 1, round 2 (Strip-Set Curls has 4). The workbook's paired entry cells. Distinct from a 90-day round.                                           |
| Reps / assist   | `ExerciseRound.reps` / `.assist`                      | The raw pair per exercise round: reps / assisted (knee-chair) reps for rep rows; reps / weight for R×W rows; count / other-side count for two-sided rows.                                 |
| R×W             | `rw` row type                                         | Reps-times-weight exercise rows; charted as `reps × weight ÷ rwDivisor` (SETUP!C49).                                                                                                      |
| Completed?      | `Session.completion` (`yes / no / not-yet`)           | The Excel COMPLETED? dropdown on cardio-style sheets. Strength/ARX sessions use the boolean `completed` instead.                                                                          |
| Max Out time    | `Session.maxOut`, `WorkoutDef.maxOut`                 | INSANITY MAX:30's own measure: the video's clock at the first break, in seconds (E52). Last and best come from `maxOutTimes`, never stored.                                               |
| Score           | `scoreExercise`, `sessionTotals`                      | Derived workbook score for an exercise/session, penalty included. Never stored.                                                                                                           |
| Penalty         | `penaltyDivisor` (SETUP!C44), `penaltyOn` (SETUP!C45) | Round-1→2 drop penalty: the drop divided by the divisor, subtracted when enabled. Canonical rule B3 (PRD §6.4) is the one documented workbook deviation.                                  |
| Chair factor    | `chairFactor` (SETUP!C47)                             | Chair-assisted / knee reps count as `1/factor` of a rep.                                                                                                                                  |
| Focus steps     | `focusSteps`                                          | The derived play-mode step list (exercise → rest → …) for a session.                                                                                                                      |
| Timeline        | `timelines/*`                                         | The fixed segment list of a workout without a log (Cardio X, Kenpo X, the library's cardio, yoga and mobility days) used by play mode. Library timelines know their video times (E49).    |
| Workout audio   | `audioLibrary`, `workoutAudio` (`src/state`)          | Audio files the athlete copied into this browser (IndexedDB), and the one player for them (E48). Not part of the document: no export, backup or sync.                                     |
| Audio run       | `AudioRun`, `heardMoves`                              | One workout's audio on one program day, as far as it was played: position and played stretches, kept for up to three hours while the app stays open. The done moves derive from it (E49). |
| Progression     | `progression`                                         | Derived exercise history across occurrences of a workout — the strength-progress charts.                                                                                                  |
| Overload target | `overload`                                            | Derived progressive-overload suggestion for the next session (E29).                                                                                                                       |
| Voice entry     | `voiceEntry`                                          | Parsing spoken reps/weight into raw entry values (E30). Only the parsed numbers are stored.                                                                                               |

## Body & setup (context: body)

| Term         | In code                                  | Meaning                                                                                                                                                                                          |
| ------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Body entry   | `BodyEntry`, `bodyLog[]`                 | One scale reading per date: weight, body-fat, water, bone, zone minutes. Missing days stay missing (honest gaps). One log spans every program (E46); a round reads the entries inside its dates. |
| SETUP inputs | `settings` (age, height, startWeight, …) | The workbook SETUP sheet's raw inputs. Canonical storage is metric: meters / kg / body-fat fraction 0–1.                                                                                         |
| Limits       | `settings.limits`                        | SETUP warning thresholds (weight / body-fat / BMI) — drive warnings, never block input.                                                                                                          |
| Targets      | `settings.targets`                       | SETUP goals: lean-mass increase, body-fat, FFMI.                                                                                                                                                 |
| BMI / FFMI   | `body.ts`, `ffmi.ts`                     | Derived body metrics per workbook formulas. Never stored.                                                                                                                                        |
| Body fat     | `bodyFat.ts`                             | Derived estimates (Navy et al. calculators) — inputs raw, results derived.                                                                                                                       |
| Feasibility  | `feasibility.ts`                         | Whether the lean-mass target is achievable at the experience tier's rate (`settings.training`, E20).                                                                                             |
| Snapshot     | `RoundSnapshot`                          | The round-scoped SETUP inputs frozen at archive time, so later Settings edits never rewrite history (E28).                                                                                       |

## Nutrition (context: nutrition)

| Term             | In code                              | Meaning                                                                                  |
| ---------------- | ------------------------------------ | ---------------------------------------------------------------------------------------- |
| Nutrition phase  | `phaseOverride` (1–3)                | P90X nutrition-plan phase; null follows the training blocks.                             |
| Diet style       | `dietStyle` (`balanced` / `lowCarb`) | Macro split of the target-based layer; low-carb caps carbs and shifts calories into fat. |
| Calorie override | `calorieOverride`                    | Custom daily kcal replacing the guide's level plan.                                      |

## Round reporting (context: rounds)

| Term              | In code                          | Meaning                                                                                                                                                                       |
| ----------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Round report      | `roundReport.ts`                 | End-of-round summary recomputed from an archived round's raw inputs + snapshot.                                                                                               |
| Round compare     | `roundCompare.ts`                | Round-over-round comparison; always recomputed from archives, never stored.                                                                                                   |
| Current weigh-ins | `currentWeighIns` (`archive.ts`) | The entries of the one body log that say how the athlete is now: after the last archived round, or in the running one. Until there is one, the SETUP start stats count (E46). |
| Move              | `moveKey` (`records.ts`)         | One exercise across all programs, joined by its name (E46). An `Exercise` is that move as one workout lists it.                                                               |
| Personal record   | `bestSet` (`records.ts`)         | The best single set of a move over all programs; derived, never stored.                                                                                                       |

## Cloud sync (context: sync)

| Term       | In code                     | Meaning                                                                                                                                |
| ---------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Sync       | `sync.ts`, `state/sync*.ts` | Opt-in E2E-encrypted replication of the document to a user-hosted backend (E10). Off by default; zero network calls when off.          |
| Passphrase | never persisted             | User secret deriving the AES key. The non-extractable key + auth token live in IndexedDB (`state/syncSecrets.ts`), never localStorage. |

## Document & shared kernel (context: shared)

| Term                | In code                                            | Meaning                                                                                                                                                                                                                                        |
| ------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document            | `AppState`, `appStateSchema`                       | The single versioned persisted JSON document. Raw inputs only — every derived number is a pure function.                                                                                                                                       |
| Schema version      | `SCHEMA_VERSION`, `migrations.ts`                  | Document shape version; old/corrupt documents migrate or degrade to a clean empty state with a recovery offer.                                                                                                                                 |
| ISO date            | `ISODate`, `isoDate`                               | Local-calendar `YYYY-MM-DD` string. Never `Date` UTC arithmetic (rule 5).                                                                                                                                                                      |
| Canonical units     | `Kg`, `Meters`, `BodyFraction` (`shared/units.ts`) | Branded types for the canonical metric storage (kg / meters / 0–1 composition fraction, the latter covering body fat, water and bone). Compile-time only; constructed at the conversion boundary (`unitToKg`, `unitToM`, `percentToFraction`). |
| Catalog / templates | `programData.ts` (`src/data/*.json`)               | Workbook-generated reference data: program templates (which workout on which day) and the workout catalog (exercises, row types, rounds). A published language shared by all contexts.                                                         |
| Quote               | `quotes.ts`, `customQuoteSchema`                   | Motivational quotes; built-ins unattributed unless verifiable (rule 4).                                                                                                                                                                        |
| Import/export       | `importExport.ts`                                  | Zod-validated document round-trip — the anti-corruption layer for anything entering state.                                                                                                                                                     |

## Terms that sound alike (watch out)

- **Round** (90-day program run, `ArchivedRound`) vs **exercise round**
  (`ExerciseRound`, an attempt column within an exercise). Say "exercise round"
  whenever there is any chance of confusion.
- **Session** (one logged workout performance) vs **workout** (the catalog
  routine itself). `workoutLogs[workoutKey].sessions[]` holds sessions.
- **completed** (strength/ARX boolean) vs **completion** (cardio `yes/no/not-yet`
  dropdown). `workoutState` in `schedule/status.ts` folds both into one derived
  `WorkoutState`.
- **reps/assist**: `assist` changes meaning by row type (assisted reps, R×W
  weight, or other-side count — see table above); the pair is the workbook's
  raw cell duo. Distinct from the catalog's `exercise.secondary`, which names
  the row _kind_ (`knee/chair/weight/extra`) in generated reference data.
