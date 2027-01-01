import { Link } from 'react-router-dom'
import { NoProgramCard } from '@/components/NoProgramCard'
import { Card, Page } from '@/components/Page'
import { todayISO } from '@/lib/shared'
import { getWorkout, programLabel } from '@/lib/shared'
import { BodyQuickAdd } from '@/features/body/BodyQuickAdd'
import { AdherenceCard } from '@/features/dashboard/AdherenceCard'
import { FfmiCard } from '@/features/body/FfmiCard'
import { KpiCards } from '@/features/dashboard/KpiCards'
import { QuoteCard } from '@/features/dashboard/QuoteCard'
import { ProgramStatusBar } from '@/features/schedule/ProgramStatusBar'
import { useAdherence, useSchedule } from '@/state/selectors'
import { useStore } from '@/state/store'

/** Today's workout(s) with a one-tap route into the day (US-060 next-workout). */
function NextUp() {
  const schedule = useSchedule()
  if (schedule === null) return null
  const day = schedule.byDate.get(todayISO())
  if (day === undefined || day.kind === 'gap') return null

  const workouts = day.workouts.map((k) => getWorkout(k))
  const isRest = workouts.every((w) => w.style === 'rest')
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            Today
          </h2>
          <p className="mt-0.5 truncate font-semibold">
            {isRest ? 'Rest & recovery' : workouts.map((w) => w.name).join(' + ')}
          </p>
        </div>
        <Link
          to="/today"
          className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          {isRest ? 'Open' : 'Log today'}
        </Link>
      </div>
    </Card>
  )
}

/**
 * E28 (US-144): once the last program day is reached, it gets its moment —
 * and the path to the report + archive flow is one tap away.
 */
function RoundCompleteCard() {
  const a = useAdherence()
  const next = useStore((s) => s.data.settings.nextProgram)
  if (a === null || a.programDays === 0 || a.dayReached < a.programDays) return null
  return (
    <Card className="border-emerald-300 dark:border-emerald-700">
      <h2 className="font-semibold">Round complete — {a.programDays} days in the books</h2>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Every program day has been reached. See how the round went, then archive it to start the
        next one with your history intact.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          to="/rounds/live"
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          View round report
        </Link>
        <Link
          to="/rounds"
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Archive &amp; start {next === null ? 'next' : programLabel(next.program)}
        </Link>
      </div>
    </Card>
  )
}

export function DashboardPage() {
  const startDate = useStore((s) => s.data.settings.startDate)
  const adherence = useAdherence()

  if (startDate === null) {
    return (
      <Page title="Dashboard" subtitle="Your program at a glance">
        <NoProgramCard hint="Set a start date to begin, or import your converted Excel data — the app never loads anything by itself." />
      </Page>
    )
  }

  return (
    <Page title="Dashboard" subtitle="Your program at a glance">
      {/* E25: daily motivation leads the page — first widget below the title */}
      <QuoteCard seed={adherence?.dayReached ?? 0} />
      <RoundCompleteCard />
      <ProgramStatusBar />
      <NextUp />
      <KpiCards />
      <FfmiCard compact />
      <AdherenceCard />
      <BodyQuickAdd />
    </Page>
  )
}
