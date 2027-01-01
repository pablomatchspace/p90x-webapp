import { Link } from 'react-router-dom'
import { Card } from '@/components/Page'
import { programLabel } from '@/lib/shared'
import { useSettings } from '@/state/selectors'

/**
 * A round with logs but without a start date (cleared in Settings): nothing else
 * can start on top of it, so every screen leads back to its date.
 */
export function OpenRoundCard() {
  const { program } = useSettings()
  return (
    <Card>
      <h2 className="font-semibold">Your round has no start date</h2>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Its logs are still here ({programLabel(program)}). Set the start date again to go on with
        it, or to archive it before you start or restore another one.
      </p>
      <Link
        to="/start"
        className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
      >
        Set the start date
      </Link>
    </Card>
  )
}
