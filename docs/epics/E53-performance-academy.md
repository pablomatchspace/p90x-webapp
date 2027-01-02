# Epic E53 — Performance Academy

> **Status:** delivered · **Stories:** US-219 → US-220 · **Branch:** `claude/epic-e53-performance-academy`
> **Ships as:** package **1.53.220**, displayed **`1.E53.U220.B00`** · **Schema:** **v20 → v21** (program) · **Depends on:** E43, E49, E52
> **One-liner:** The seventeenth program: six athletic workouts by Amoila Cesar, repeated for four weeks.

---

## 1. Why

All six videos are available, so the program can join the library of [E43](E43-program-library.md).

## 2. Decisions

| Topic | Decision |
|---|---|
| Calendar | There is no official one; the program's page only says to repeat the series for several weeks. The app plans four weeks of six workouts in the order of the series and a rest day. Days can be swapped and skipped as in every program |
| Log or timeline | Full Body Strength 1 and 2 and Momentum & Control 1 and 2 are logged, because the same workout comes back every week and its weights and reps show progress. Speed & Power 1 and 2 are for time and get a guided timeline |
| "Last time" | The same workout of the week before, not rolling |

## 3. Design

Data only: `src/data/programs/performance-academy.json`, `src/data/timelines/performance-academy.json`, sources and open
points in [`performance-academy.md`](../requirements/programs/performance-academy.md).

## 4. Stories

### US-219 — Performance Academy (M, P0)
- AC1 28 days, pinned; the program is chosen, stored and labelled like every other.
- AC2 Four workouts have their moves, rounds and rep targets, two have a guided timeline.

### US-220 — E2E, visual baselines and release (S, P1)
- AC1 The start screen offers the program; a weight of week 1 comes back in week 2.

## 5. Out of scope

Guided timelines for the workouts with a log; a gear entry for the jump rope.
