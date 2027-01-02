import { Link, Navigate, useParams } from 'react-router-dom'
import { NoProgramCard } from '@/components/NoProgramCard'
import { Card, Page } from '@/components/Page'
import { getWorkout, hasWorkoutIn, isLibrarySuite, LIBRARY, todayISO } from '@/lib/shared'
import { workoutOccurrences } from '@/lib/schedule'
import { useSchedule, useSettings } from '@/state/selectors'
import { CompletionLog } from './CompletionLog'
import { MediaLinks } from './MediaLinks'
import { GearList } from './GearList'
import { StrengthGrid } from './StrengthGrid'

const STYLE_LABELS = {
  strength: 'Strength log — reps, weights, live scores',
  arx: 'Reps per session',
  completion: 'Completion log',
  rest: 'Completion log',
  bonus: 'Bonus add-on — done / not done',
} as const

export function WorkoutDetailPage() {
  const params = useParams<{ key: string }>()
  const schedule = useSchedule()
  const key = params.key ?? ''
  const suite = useSettings().program.suite
  if (!hasWorkoutIn(suite, key)) return <Navigate to="/workouts" replace />
  const def = getWorkout(key)
  // MAX:30's abs are on its Ab Maximizer calendar only (E52)
  const otherCalendar =
    isLibrarySuite(suite) && def.style === 'completion' && !LIBRARY[suite].restOptions.includes(key)
  const occurrences = schedule === null ? [] : workoutOccurrences(schedule, key)
  const today = todayISO()

  const backLink = (
    <>
      {/* E23: open the session video/audio deeplink in a new tab */}
      <MediaLinks
        workoutKey={key}
        workoutName={def.name}
        programDayId={occurrences.find((d) => d.date === today)?.programDayId}
      />
      <Link
        to="/workouts"
        className="flex h-9 items-center rounded-lg border border-zinc-300 px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        All workouts
      </Link>
    </>
  )

  if (schedule === null) {
    return (
      <Page title={def.name} subtitle={STYLE_LABELS[def.style]} actions={backLink}>
        <NoProgramCard hint="The log needs a program with a start date." />
      </Page>
    )
  }

  return (
    <Page title={def.name} subtitle={STYLE_LABELS[def.style]} actions={backLink}>
      {def.style === 'rest' ? null : <GearList workoutKey={key} />}
      {occurrences.length === 0 ? (
        <Card>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {def.style === 'bonus' ? (
              <>
                {suite === 'gennext' ? 'Bonus fivers' : 'Optional workouts'} aren't scheduled — add
                one from any program day on{' '}
                <Link to="/today" className="underline">
                  Today
                </Link>
                .
              </>
            ) : otherCalendar ? (
              "This workout is on the program's other calendar only, so it isn't scheduled in this round."
            ) : (
              "This routine isn't on the program calendar — it's logged from rest days on the Today page."
            )}
          </p>
        </Card>
      ) : def.style === 'completion' || def.style === 'rest' || def.style === 'bonus' ? (
        <CompletionLog def={def} occurrences={occurrences} />
      ) : (
        <StrengthGrid def={def} occurrences={occurrences} />
      )}
    </Page>
  )
}
