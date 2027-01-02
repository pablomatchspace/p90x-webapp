import { clock } from '@/state/ports'
import { cleanupSession, upsertSession, writeRoundValue } from '@/lib/workouts'
import { useStore } from '@/state/store'

/**
 * Workout-session use-cases (E2/E4/E16). Thin wrappers: the invariants live
 * in `@/lib/workouts` (sessions.ts); these only bind them to the store.
 */

/** Cardio-style workouts: the Excel COMPLETED? dropdown. */
export function setCompletionStatus(
  workoutKey: string,
  programDayId: string,
  completion: 'yes' | 'no' | 'not-yet',
): void {
  useStore.getState().mutate((draft) => {
    const session = upsertSession(draft.workoutLogs, workoutKey, programDayId)
    session.completion = completion
    session.loggedAt = clock.nowISO()
    cleanupSession(draft.workoutLogs, workoutKey, programDayId)
  })
}

/** E52: the Max Out time in seconds; null or zero takes it away. */
export function setMaxOutTime(
  workoutKey: string,
  programDayId: string,
  seconds: number | null,
): void {
  useStore.getState().mutate((draft) => {
    const session = upsertSession(draft.workoutLogs, workoutKey, programDayId)
    const whole = Math.round(seconds ?? 0)
    if (whole > 0) session.maxOut = whole
    else delete session.maxOut
    session.loggedAt = clock.nowISO()
    cleanupSession(draft.workoutLogs, workoutKey, programDayId)
  })
}

/** Set one raw round value (US-041/042) — see writeRoundValue for the rules. */
export function setRoundValue(
  workoutKey: string,
  programDayId: string,
  exerciseId: string,
  round: number,
  field: 'reps' | 'assist',
  value: number | null,
): void {
  useStore.getState().mutate((draft) => {
    writeRoundValue(
      draft.workoutLogs,
      workoutKey,
      programDayId,
      exerciseId,
      round,
      field,
      value,
      clock.nowISO(),
    )
  })
}

/** Week-header annotation, e.g. "2 with chestweight". */
export function setSessionAnnotation(
  workoutKey: string,
  programDayId: string,
  annotation: string,
): void {
  useStore.getState().mutate((draft) => {
    const session = upsertSession(draft.workoutLogs, workoutKey, programDayId)
    session.annotation = annotation
    cleanupSession(draft.workoutLogs, workoutKey, programDayId)
  })
}

/** Free-text notes on a session (all log styles). */
export function setSessionNotes(workoutKey: string, programDayId: string, notes: string): void {
  useStore.getState().mutate((draft) => {
    const session = upsertSession(draft.workoutLogs, workoutKey, programDayId)
    session.notes = notes
    cleanupSession(draft.workoutLogs, workoutKey, programDayId)
  })
}

/** Strength/ARX explicit done override; `undefined` clears it. */
export function setWorkoutCompleted(
  workoutKey: string,
  programDayId: string,
  completed: boolean | undefined,
): void {
  useStore.getState().mutate((draft) => {
    const session = upsertSession(draft.workoutLogs, workoutKey, programDayId)
    session.completed = completed
    session.loggedAt = clock.nowISO()
    cleanupSession(draft.workoutLogs, workoutKey, programDayId)
  })
}

/**
 * E16 (Q21c): merge per-exercise done/skipped flags into a session's play log.
 * Raw user input (done/skipped taps), not derived. The Q21c log keeps explicit
 * true/false — dropping keys flipped back to default would lose information.
 */
export function setExerciseDone(
  workoutKey: string,
  programDayId: string,
  patch: Record<string, boolean>,
): void {
  useStore.getState().mutate((draft) => {
    const session = upsertSession(draft.workoutLogs, workoutKey, programDayId)
    session.exerciseDone = { ...(session.exerciseDone ?? {}), ...patch }
    session.loggedAt = clock.nowISO()
  })
}
