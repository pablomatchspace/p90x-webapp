# Epic E46 — One history across programs

> **Status:** delivered · **Stories:** US-195 → US-198 · **Branch:** `claude/epic-e46-one-history`
> **Ships as:** package **1.46.198**, displayed **`1.E46.U198.B00`** · **Schema:** **v16 → v17** (one body log) · **Depends on:** E28, E43
> **One-liner:** Weigh-ins, last weights and personal records follow the athlete from one program to the next.

---

## 1. Why

Most programs in the library last 4 to 9 weeks, so changing program is a normal event. Until now each change
started from zero: the body log emptied, the first workout had no "last time", and a best set was forgotten.
Restoring a finished round also replaced the body log, which lost every weigh-in made since.

## 2. Decisions

| Topic | Decision |
|---|---|
| Weigh-ins | They belong to the athlete, not to a round. There is one `bodyLog`; a round reads the entries inside its own dates |
| Early finish | A round's report stops at the day it was archived, so it never shows the next program's weigh-ins |
| Before the first weigh-in | A new program counts from its SETUP start weight and body fat, not from the last weigh-in of an older one. Archiving takes new start values only from the round's own weigh-ins |
| Judging a weigh-in | By the start weight, targets and limits of the round it was part of |
| Restored rounds | Leave out the weigh-ins of a program that ran in the middle |
| Deleting a round | Keeps its weigh-ins |
| Same move | Same name after ignoring case, punctuation, spaces, plurals and "(2)". Weights, reps and holds of one name stay apart |
| Hint values | The last **weight** comes from the newest session with a weight, in any workout of any program. **Reps** come only from an earlier run of the same workout, because another workout plans other reps |
| Best set | Heaviest weight, then more reps. Without weight: most reps, or longest hold. The first date it was reached keeps the record |
| First log | Sets the baseline; it is not announced as a record |

## 3. Design

- `migrations.ts` v17 moves each `archivedRounds[].bodyLog` into `bodyLog`. For two entries on one date the newer
  log's values win and the older one fills the gaps. A damaged log is rejected, not dropped.
- `src/lib/rounds/records.ts` joins the logs of all programs into one history per move (`moveHistory`, `moveKey`)
  and derives `earlierSessions`, `earlierValue`, `bestSet` and `newBests`. Nothing is stored (rule 2).
- `archive.ts` says which weigh-ins are current (`currentWeighIns`) and which round one belongs to (`roundOfWeighIn`).
- Dates come from each program's own calendar, so they follow reschedules.
- The **Personal records** switch in More → Features hides the page and the hints.

## 4. Stories

### US-195 — One body log (M, P0)
- AC1 Finishing, restoring or deleting a round never removes a weigh-in.
- AC2 Documents of every earlier version load with all weigh-ins in date order.
- AC3 Reports and comparisons of a finished round show the same numbers as before.

### US-196 — Last weight from any program (M, P0)
- AC1 A move logged for the first time in a program shows its last weight as the hint value in Focus mode and the grid, with date and program in Focus mode.

### US-197 — Personal records (M, P1)
- AC1 More → Personal records lists the best set of every move with program and date, and can be searched.
- AC2 Focus mode shows the all-time best of the move; the summary names new ones.

### US-198 — Body trends across programs, release (S, P1)
- AC1 The chart shows every program as a labelled band and can be limited to the running one.
- AC2 `e2e/history.spec.ts` on desktop and phone.

## 5. Out of scope

Estimated one-rep maximum; joining moves with different names; records for whole workouts.
