# Epic E43 — BODi program library

> **Status:** delivered · **Stories:** US-187 → US-191
> **Ships as:** package **1.43.191**, displayed **`1.E43.U191`** · **Schema:** **v15 → v16** (library programs; up to 10 rounds per exercise)
> **One-liner:** start a round with any of seven more BODi programs (E44 adds two) — each with its own
> calendar, its own exercises to log weights for, and "last time" values that carry over
> from week to week.

---

## 1. Problem

E33 made the program selectable, but only P90X Classic, Lean and Generation Next exist.
The owner has nine more complete programs and wants to run any of them in the app, with
weight logging from the start.

## 2. Decisions (owner, 2026-12-31)

| Topic | Decision |
|---|---|
| Programs | All whose calendar workouts the owner has: P90X3, P90X2, Body Beast, MAX BUILT, 10 Minute MAX BUILT, LIIFT4 and 25 Minute Speed Train here; LIIFT MORE Super Block and 6 Weeks of THE WORK in E44 |
| Schedule | The main calendar only: P90X3 Classic, Body Beast HUGE; no Doubles, Lean or Mass variants |
| P90X2 length | 12 weeks, 4 per phase, as on the printed calendar |
| "Rest or X" days | Rest; X is an optional add-on that never counts toward adherence |
| Logging | Weights from the start, for every program |
| P90X booklet phases | Only for P90X and Generation Next (E42) |

## 3. Design

- **One file per program:** `src/data/programs/<id>.json` holds the label, calendar and
  workouts (blocks, sets, rep targets, moves). It is authored from the sources listed in
  [`docs/requirements/programs/`](../requirements/programs/) and checked by
  `programLibrary.test.ts`. `programLibrary.ts` expands it into the catalog and template
  shapes P90X uses. Adding a program = one file, one line in `LIBRARY_SUITES`, one import.
- **Persisted ids:** `program.suite` stores the file id and exercise ids come from move
  names. Both are in user data, so neither may be renamed later.
- **What is logged:** every weighted or counted move. Warm-ups, cool-downs, stretches and
  timed cardio without weights are not rows; pure cardio, yoga, mobility and HIIT days are
  done / not done. One-sided moves are one row, logged per side.
- **Rolling programs** (LIIFT4, Speed Train) show most videos once.
  There, "last time" (ghost values, overload targets, sparklines, PRs) is the same exercise
  in any earlier workout of the program, and progress is charted per group ("Legs") instead
  of per workout, as the average per exercise because the workouts differ in length. Programs that repeat their workouts look back at the same workout, as P90X does.
- **D11 — no drop penalty** for library exercises: their later sets are often planned with
  fewer reps (15/12/8/8), so a lower second set is not fatigue. Otherwise the Classic engine
  scores them (D9).
- **Energy:** a program file states minutes and an effort class per workout, mapped to the
  Compendium values E40 already uses.
- **Schema v16** only accepts more (new suites, up to 10 rounds, remaps past week 13), so
  the migration converts nothing. The bump makes an older app ask for an update.

## 4. Stories

### US-187 — Program files and expansion (L, P0)
- AC1 Seven program files; every scheduled workout exists, every required workout is scheduled, keys are unique across programs.
- AC2 Calendars are pinned against the official ones.
- AC3 Each file's sources, choices and open points are documented.

### US-188 — Program API and schema v16 (M, P0)
- AC1 A library program can be started, stored, exported, archived and restored; fixtures v1…v16 load.

### US-189 — Picker and program-aware screens (M, P0)
- AC1 `/start` lists every program with length, days a week, minutes, trainer and first workout.
- AC2 Calendar, Today, Workouts and Settings show the program's own phases, groups, rest days, optional workouts and gear.

### US-190 — Weights across weeks (M, P0)
- AC1 In a rolling program, the weight last used for an exercise shows up in the next workout that has it.
- AC2 Strength progress, round report and round comparison work per group for rolling programs.

### US-191 — E2E, baselines and release (S, P1)
- AC1 `e2e/library.spec.ts` on desktop and phone: weights carry over, rest day and optional workout, a 63-day round completes and another program starts.

## 5. Out of scope / follow-ups

- Weights on optional workouts (Body Beast Tempo, P90X3 Complex Upper/Lower): done / not done only.
- Play timelines for library cardio days; focus mode covers every workout with exercises.
- INSANITY: Unhinged and other programs whose videos are still arriving: one more file each.
