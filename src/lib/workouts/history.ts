import { historyKeysFor } from '@/lib/shared'
import type { AppState, Session } from '@/lib/shared'
import { workoutOccurrences, type ProgramDay, type Schedule } from '@/lib/schedule'
import { sessionsByDay } from './sessions'

/**
 * Where "last time" comes from — ghost values, overload targets, sparklines and
 * PRs all read this. A program that repeats its workouts (P90X) looks back at
 * the same workout. A rolling library program (E43) shows most videos once, so
 * it looks back at the same exercise in any earlier workout of the program.
 */
export function exerciseHistory(
  schedule: Schedule,
  workoutKey: string,
  workoutLogs: AppState['workoutLogs'],
): { occurrences: ProgramDay[]; sessions: Map<string, Session> } {
  const keys = historyKeysFor(schedule.program.suite, workoutKey)
  return {
    occurrences: workoutOccurrences(schedule, keys),
    sessions: sessionsByDay(workoutLogs, keys),
  }
}
