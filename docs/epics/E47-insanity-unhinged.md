# Epic E47 — INSANITY: Unhinged

> **Status:** delivered · **Stories:** US-199 → US-201 · **Branch:** `claude/epic-e47-insanity-unhinged`
> **Ships as:** package **1.47.201**, displayed **`1.E47.U201.B00`** · **Schema:** **v17 → v18** (program and second calendar) · **Depends on:** E43
> **One-liner:** The thirteenth program, on its official 50-day or 100-day calendar.

---

## 1. Why

All 45 workout videos of INSANITY: Unhinged are available, so the program can join the library of
[E43](E43-program-library.md).

## 2. Decisions

| Topic | Decision |
|---|---|
| Two calendars | Both official ones. They are two choices on the start screen and two variants of one program, so they share history. Comparing the two shows adherence and body; their strength tracks repeat the videos in a different order, so those are left out |
| "Last time" | Rolling (E43): most videos come up once or twice, so the app looks back at the same move in any earlier workout |
| What is logged | Moves with dumbbells and moves done for counted or maximum reps. Warm-ups, stretches and bodyweight cardio for time are not rows |
| Primer Weeks | Marked as recovery weeks; the official text calls them time to recover and rebuild |
| Fit Test | Left out, as for P90X (PRD §3) |

## 3. Design

- `ProgramFile.long` holds a second calendar; `ProgramRef` gains the variant `long` for programs in `LONG_SUITES`.
- `src/data/programs/insanity-unhinged.json`, sources and open points in
  [`docs/requirements/programs/insanity-unhinged.md`](../requirements/programs/insanity-unhinged.md).

## 4. Stories

### US-199 — Two calendars (M, P0)
- AC1 50 and 100 days, pinned against the official calendars; the long one is stored, labelled and restored as its own variant.

### US-200 — Workouts from the videos (L, P0)
- AC1 Every workout with dumbbells or counted reps has its moves, rounds and rep targets; each move has one name.

### US-201 — E2E, visual baselines and release (S, P1)
- AC1 The start screen offers both calendars; a weight logged in week 1 comes back in week 2.

## 5. Out of scope

The Fit Test; the nutrition guides; guided timelines for the workouts without a log ([E49](E49-guided-player.md)).
