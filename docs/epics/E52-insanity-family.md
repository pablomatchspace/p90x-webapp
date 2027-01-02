# Epic E52 — INSANITY, INSANITY MAX:30 and DIG IN

> **Status:** delivered · **Stories:** US-214 → US-218 · **Branch:** `claude/epic-e52-insanity-family`
> **Ships as:** package **1.52.218**, displayed **`1.E52.U218.B00`** · **Schema:** **v19 → v20** (three programs, `session.maxOut`) · **Depends on:** E43, E47, E49
> **One-liner:** Three more programs by Shaun T on their official calendars, and a log for the Max Out time.

---

## 1. Why

All workout videos of the three programs are available, so they can join the library of
[E43](E43-program-library.md).

## 2. Decisions

| Topic | Decision |
|---|---|
| INSANITY calendar | The official "60-day" calendar, which is nine weeks (63 days) with the Recovery Week as week 5. The app counts that week, so the booklet's week 5 is the app's week 6 |
| INSANITY Fit Test | A workout with a log: eight moves, the reps of one minute each. It is on the calendar five times and is the program's own measure. This differs from P90X, whose fit test is not on the calendar (PRD §3) |
| INSANITY extras | The Deluxe and PRO Team workouts are optional: done / not done, never scheduled. The booklet allows Insane Abs instead of Cardio Abs and MAX Interval Sports Training instead of Core Cardio & Balance; both can be added on the day. Eighteen extras would fill the day screen, so a list that long is folded |
| INSANITY: THE ASYLUM hybrid calendar | Left out: its other workouts are not available |
| MAX:30 calendars | Two, as in the booklet: the main one and Ab Maximizer, which makes Pulse a fixed day and adds abs on up to three days a week (none in the first week of a month). They are two variants of one program, as for INSANITY: Unhinged |
| MAX:30 rest days | The main calendar says "Rest or Pulse (optional)", so Pulse is offered on rest days. The Cardio Challenge on the last Saturday is optional in the booklet; it is scheduled here, because it repeats day 1 and shows the progress |
| Max Out time | The time on the clock in the video at the first break, stored in seconds, one per session. That clock starts some seconds into the file, so each timeline says where. The play screen takes it with one tap, the log has minutes and seconds like the booklet, and the log and the summary after play show the last and the best time |
| DIG IN phases | Three phases of ten days. They do not follow the weeks, so a week can belong to two phases |
| "Last time" in DIG IN | Rolling (E43): a move comes back in other workouts |

## 3. Design

- `ProgramWeek.phase` can hold one phase per day; the schedule names every phase of a week.
- `catchUpPlayback` (workouts): the play timer starts each move when the one before it ended, so late ticks and a sleeping
  page cause no delay. The Max Out time depends on it.
- `WorkoutDef.maxOut` switches the field on; `session.maxOut` holds the time; `maxOutTimes` (rounds) reads it over all
  rounds. Nothing derived is stored.
- Data and sources: `src/data/programs/{insanity,insanity-max-30,dig-in}.json`, timelines under `src/data/timelines/`,
  and [`insanity.md`](../requirements/programs/insanity.md), [`insanity-max-30.md`](../requirements/programs/insanity-max-30.md),
  [`dig-in.md`](../requirements/programs/dig-in.md).

## 4. Stories

### US-214 — DIG IN (L, P0)
- AC1 30 days in three phases, pinned against the official calendar; a week with two phases names both.
- AC2 Every workout with dumbbells has its moves, rounds and rep targets; each move has one name.
- AC3 An audio file with the program's name in front goes to that program: DIG IN and MAX BUILT share workout names.

### US-215 — INSANITY (L, P0)
- AC1 63 days pinned against the official calendar, Fit Test on days 1, 15, 36, 50 and 63.
- AC2 The Fit Test logs reps per move; every other scheduled workout has a guided timeline.

### US-216 — INSANITY MAX:30 (L, P0)
- AC1 The main and the Ab Maximizer calendar are two choices, pinned against the booklet.
- AC2 Every scheduled workout has a guided timeline.

### US-217 — Max Out time (M, P1)
- AC1 One tap during play stores the time on the video's clock; it can be undone, and corrected in the log.
- AC2 The day, the log and the play summary show the last and the best time from earlier days, also of earlier rounds.
- AC3 The round report lists the first, last and best time per workout.

### US-218 — E2E, visual baselines and release (S, P1)
- AC1 The start screen offers each program; a second calendar stands next to the first.
- AC2 THE WORK W1D7 and P90X3 Accelerator get timelines from the complete videos that are available now.

## 5. Out of scope

Guided timelines for the optional workouts; the nutrition guides; the "No Music" copies of the INSANITY videos.
