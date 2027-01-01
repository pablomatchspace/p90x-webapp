import { formatDate, type CatalogExercise, type ISODate } from '@/lib/shared'
import {
  bestSet,
  moveKey,
  type BestSet,
  type EarlierSessions,
  type MoveHistory,
} from '@/lib/rounds'
import { formatSet } from './entryLabels'

/**
 * E46: what the athlete did with this move before, in any program. "Last time"
 * appears only while the running program has no value of its own to show.
 */
export function MoveHints({
  history,
  earlier,
  exercise,
  date,
  showLast,
}: {
  history: MoveHistory
  earlier: EarlierSessions | null
  exercise: CatalogExercise
  /** day being logged — only sessions before it count */
  date: ISODate
  showLast: boolean
}) {
  const record = history.get(moveKey(exercise))
  if (record === undefined) return null
  const { kind } = record
  const last = showLast && earlier !== null ? bestSet({ kind, sessions: [earlier.last] }) : null
  const best = bestSet({ kind, sessions: record.sessions.filter((s) => s.date < date) })
  const line = (label: string, set: BestSet) => (
    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
      {label}: <strong className="font-semibold tabular-nums">{formatSet(set, kind)}</strong> ·{' '}
      {set.program}, {formatDate(set.date)}
    </p>
  )
  if (last !== null && best !== null && last.date === best.date) {
    return line('Last time, and your best', best)
  }
  return (
    <>
      {last !== null ? line('Last time', last) : null}
      {best !== null ? line('All-time best', best) : null}
    </>
  )
}
