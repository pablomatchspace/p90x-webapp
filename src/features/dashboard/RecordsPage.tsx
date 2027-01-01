import { useMemo, useState } from 'react'
import { Card, Page } from '@/components/Page'
import { formatDate } from '@/lib/shared'
import { bestSet, type BestSet, type MoveKind, type MoveRecord } from '@/lib/rounds'
import { formatSet } from '@/features/workouts/entryLabels'
import { useMoveHistory } from '@/state/selectors'

/**
 * Personal records (E46): the best set of every move over all programs, the
 * archived ones and the running one. Derived on the fly, never stored.
 */

const KINDS: { kind: MoveKind; title: string; hint: string }[] = [
  { kind: 'weight', title: 'Weights', hint: 'Heaviest set; more reps win at the same weight.' },
  { kind: 'reps', title: 'Reps', hint: 'Most reps in one set.' },
  { kind: 'seconds', title: 'Holds', hint: 'Longest hold in seconds.' },
]

export function RecordsPage() {
  const history = useMoveHistory()
  const [query, setQuery] = useState('')
  const records = useMemo(
    () =>
      [...history.values()]
        .map((record) => ({
          record,
          best: bestSet(record),
          // a workout can have the move in two rows
          times: new Set(record.sessions.map((s) => s.date + s.workoutKey)).size,
        }))
        .filter((r): r is { record: MoveRecord; best: BestSet; times: number } => r.best !== null)
        .sort((a, b) => a.record.name.localeCompare(b.record.name)),
    [history],
  )
  // "push up", "pushup" and "Push-Up" are the same to whoever types it
  const letters = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '')
  const shown = records.filter(({ record }) => letters(record.name).includes(letters(query)))

  return (
    <Page title="Personal records" subtitle="Your best set of every move, across all programs">
      {records.length === 0 ? (
        <Card>
          <h2 className="font-semibold">No records yet</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Log a workout with reps or weights and your best sets show up here. They stay when you
            finish a program and start the next one.
          </p>
        </Card>
      ) : (
        <>
          <input
            type="search"
            aria-label="Find a move"
            placeholder="Find a move"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
          {shown.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">No move matches that name.</p>
          ) : null}
          {KINDS.map(({ kind, title, hint }) => {
            const rows = shown.filter((r) => r.record.kind === kind)
            if (rows.length === 0) return null
            return (
              <Card key={kind}>
                <h2 className="font-semibold">{title}</h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
                <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {rows.map(({ record, best, times }) => (
                    <li key={record.key} className="flex items-baseline gap-3 py-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{record.name}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {best.program} · {formatDate(best.date)} ·{' '}
                          {times === 1 ? 'logged once' : `logged ${times} times`}
                        </p>
                      </div>
                      <span className="font-semibold whitespace-nowrap tabular-nums">
                        {formatSet(best, kind)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )
          })}
        </>
      )}
    </Page>
  )
}
