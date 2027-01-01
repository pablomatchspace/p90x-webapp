import { Link } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import { Card } from '@/components/Page'
import { formatLong, programLabel } from '@/lib/shared'
import { setNextProgram } from '@/state/actions'
import { useReadyPlan, useSettings } from '@/state/selectors'

const secondaryButton =
  'rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800'

/** E50: the program planned after the running one. */
export function UpNextCard() {
  const { nextProgram } = useSettings()
  const ready = useReadyPlan() !== null
  return (
    <Card>
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <CalendarPlus className="h-4 w-4 text-red-600" aria-hidden /> Up next
      </h2>
      {nextProgram === null ? (
        <>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Nothing planned yet. Pick the program you want to do after this one.
          </p>
          <Link to="/next" className={`mt-3 inline-block ${secondaryButton}`}>
            Plan the next program
          </Link>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm">
            <span className="font-medium">{programLabel(nextProgram.program)}</span>
            <span className="text-zinc-500 dark:text-zinc-400">
              {' '}
              · starts {formatLong(nextProgram.startDate)}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ready ? (
              <Link
                to="/start"
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Start {programLabel(nextProgram.program)}
              </Link>
            ) : null}
            <Link to="/next" className={secondaryButton}>
              Change
            </Link>
            <button type="button" onClick={() => setNextProgram(null)} className={secondaryButton}>
              Remove
            </button>
          </div>
        </>
      )}
    </Card>
  )
}
