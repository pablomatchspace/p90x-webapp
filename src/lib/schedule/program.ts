import type { AppState, Settings } from '@/lib/shared'
import type { ProgramRef } from '@/lib/shared'
import { addDays, compareISO, fromISO, type ISODate } from '@/lib/shared'

type Round = Pick<AppState, 'settings' | 'workoutLogs' | 'scheduleOps'>

const sameProgram = (a: ProgramRef, b: ProgramRef) => a.suite === b.suite && a.variant === b.variant

/**
 * A round is open until it is archived. Clearing its start date keeps its logs
 * and reschedules, and anything started or restored on top would take or lose them.
 */
export function roundOpen(state: Round): boolean {
  return (
    state.settings.startDate !== null ||
    state.scheduleOps.length > 0 ||
    Object.values(state.workoutLogs).some((log) => log.sessions.length > 0)
  )
}

/**
 * Program-lifecycle invariant (US-084): a program exists exactly when
 * `settings.startDate` is non-null, and starting never overwrites an existing
 * program — re-anchoring day 1 is `setStartDate`, which the Settings UI gates
 * behind a confirm when logged data exists. An open round without a start date
 * can only go on as the program it is. Returns false (unchanged) when refused.
 */
export function beginProgram(state: Round, startDate: ISODate, program: ProgramRef): boolean {
  const { settings } = state
  const open = roundOpen(state)
  if (settings.startDate !== null || (open && !sameProgram(program, settings.program))) return false
  settings.program = program
  settings.startDate = startDate
  const plan = settings.nextProgram
  if (!open && plan !== null && sameProgram(plan.program, program)) {
    settings.nextProgram = null // used up (E50)
  }
  return true
}

/** The planned program, once it can start (E50). */
export function readyPlan(state: Round): Settings['nextProgram'] {
  return roundOpen(state) ? null : state.settings.nextProgram
}

/** The first Monday after a day — every calendar here starts its weeks on one. */
function mondayAfter(date: ISODate): ISODate {
  return addDays(date, (8 - fromISO(date).getDay()) % 7 || 7)
}

/** The Monday after the last day of a program; the next one from today if that has passed. */
export function suggestedNextStart(lastDay: ISODate, today: ISODate): ISODate {
  const monday = mondayAfter(lastDay)
  return compareISO(monday, today) >= 0 ? monday : mondayAfter(addDays(today, -1))
}
