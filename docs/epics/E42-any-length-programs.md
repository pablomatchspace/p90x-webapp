# Epic E42 — Programs of any length

> **Status:** delivered · **Stories:** US-185 → US-186
> **Ships as:** package **1.42.186**, displayed **`1.E42.U186`** · **Schema:** unchanged (v15)
> **One-liner:** the schedule takes its length, weeks, phases and recovery weeks from the
> program's own template, so a 4-week program works exactly like a 13-week one.

---

## 1. Problem

E33 made the program selectable, but the engine still assumed P90X's shape: 90 days,
13 weeks, three phases cut at weeks 4 and 8, recovery in weeks 4, 8 and 13. The nine
BODi programs of E43 run from 4 to 13 weeks, and some have no phases at all.

## 2. Decisions (owner, 2026-12-31)

| Topic | Decision |
|---|---|
| Existing programs | P90X Classic/Lean and Generation Next must not change in any way |
| Program lock | Stays as in E33: a program is locked until its round is completed or deleted |
| Booklet macro phases | The P90X nutrition booklet's phases show only for P90X and Generation Next; the goal-tuned calorie target works for every program |

## 3. Design

- `TemplateDay.phase` is `number | null` (null = the program has no phases). `materialize`
  reads week, phase and recovery from the template day at the same **position**, which is
  what the hard-coded formula computed; the three existing templates agree with that
  formula on all 270 days.
- `Schedule` carries `programDays` and `weeks`. Remaps, adherence weeks, the planned
  finish and every "day X of N" read those.
- `remainingProgramDays` and the Settings reality check plan over the program's length.
- `phaseLabel(phase)` returns null for a program without phases, and the screens leave the
  phase out. `p90xPlanPhase(program, phase)` is null for programs the booklet plan was not
  written for, and the Nutrition card then hides that section.

## 4. Stories

### US-185 — Engine of any length (M, P0)
- AC1 A 26-day template without phases materializes, remaps, finishes and counts adherence over its own days.
- AC2 The golden-master tests for Classic, Lean and Generation Next pass unchanged.

### US-186 — Screens of any length (S, P0)
- AC1 No screen shows a fixed 90 days, 13 weeks or three phases.
- AC2 The visual baselines of P90X screens do not change.
