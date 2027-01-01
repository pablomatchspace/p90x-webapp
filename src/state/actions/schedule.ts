import { clock } from '@/state/ports'
import { beginProgram } from '@/lib/schedule'
import {
  isISODate,
  type ISODate,
  type ProgramRef,
  type ScheduleOp,
  type Settings,
} from '@/lib/shared'
import { useStore } from '@/state/store'

/** Schedule & program-lifecycle use-cases — invariants in `@/lib/schedule`. */

/** Append a reschedule op (validate upstream with `previewOp` first). */
export function addScheduleOp(op: ScheduleOp): void {
  useStore.getState().mutate((draft) => {
    draft.scheduleOps.push(op)
  })
}

/** Soft-delete: the op stays in the audit trail but stops applying. */
export function revertScheduleOp(opId: string): void {
  useStore.getState().mutate((draft) => {
    const op = draft.scheduleOps.find((o) => o.id === opId)
    if (op !== undefined && op.revertedAt === undefined) op.revertedAt = clock.nowISO()
  })
}

/**
 * Begin a program on a fresh document (US-084) — the no-import entry path.
 * Refuses to overwrite an existing program or an open round (beginProgram's invariant):
 * re-anchoring day 1 goes through `setStartDate` on the Settings screen.
 */
export function startProgram(startDate: ISODate, program: ProgramRef): void {
  if (!isISODate(startDate)) return
  useStore.getState().mutate((draft) => {
    beginProgram(draft, startDate, program)
  })
}

/** Plan what to start after the running program, or remove the plan (E50). */
export function setNextProgram(next: Settings['nextProgram']): void {
  if (next !== null && !isISODate(next.startDate)) return
  useStore.getState().mutate((draft) => {
    draft.settings.nextProgram = next
  })
}

/**
 * Re-anchor the whole schedule to a new day 1 (US-070). The materializer
 * derives every calendar date from this; the UI gates the change behind a
 * confirm when logged data already exists.
 */
export function setStartDate(date: ISODate | null): void {
  if (date !== null && !isISODate(date)) return
  useStore.getState().mutate((draft) => {
    draft.settings.startDate = date
  })
}
