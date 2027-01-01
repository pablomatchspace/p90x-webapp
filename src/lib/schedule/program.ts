import type { Settings } from '@/lib/shared'
import type { ProgramRef } from '@/lib/shared'
import { addDays, fromISO, type ISODate } from '@/lib/shared'

/**
 * Program-lifecycle invariant (US-084): a program exists exactly when
 * `settings.startDate` is non-null, and starting never overwrites an existing
 * program — re-anchoring day 1 is `setStartDate`, which the Settings UI gates
 * behind a confirm when logged data exists.
 */

export function canStartProgram(settings: Settings): boolean {
  return settings.startDate === null
}

/** Begin a program on a fresh document; returns false (unchanged) if one exists. */
export function beginProgram(settings: Settings, startDate: ISODate, program: ProgramRef): boolean {
  if (!canStartProgram(settings)) return false
  settings.program = program
  settings.startDate = startDate
  settings.nextProgram = null // the plan for what comes next is used up (E50)
  return true
}

/** The Monday after the last day of a program — every calendar here starts its weeks on one. */
export function suggestedNextStart(lastDay: ISODate): ISODate {
  const daysToMonday = (8 - fromISO(lastDay).getDay()) % 7 || 7
  return addDays(lastDay, daysToMonday)
}
