import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { NoProgramCard } from '@/components/NoProgramCard'
import { Card, Page } from '@/components/Page'
import { addDays, compareISO, formatLong, isISODate, todayISO, type ISODate } from '@/lib/shared'
import {
  getWorkout,
  isLibrarySuite,
  LIBRARY,
  phaseLabel,
  REST_DAY,
  workoutsFor,
  type ProgramSuite,
} from '@/lib/shared'
import { p90xPlanPhase } from '@/lib/nutrition'
import { gearForWorkouts, hasTimeline } from '@/lib/workouts'
import type { ProgramDay } from '@/lib/schedule'
import { dayStatus, workoutState } from '@/lib/schedule'
import { BodyQuickAdd } from '@/features/body/BodyQuickAdd'
import { NutritionCard } from '@/features/today/NutritionCard'
import { GearList } from '@/features/workouts/GearList'
import { Chip } from '@/features/schedule/Chip'
import { ProgramStatusBar } from '@/features/schedule/ProgramStatusBar'
import { RescheduleSection } from '@/features/schedule/RescheduleSection'
import { CompletionButtons } from '@/features/workouts/CompletionButtons'
import { MaxOutField } from '@/features/workouts/MaxOutField'
import { MediaLinks } from '@/features/workouts/MediaLinks'
import {
  DAY_STATUS_LABELS,
  DAY_STATUS_TONES,
  WORKOUT_STATE_LABELS,
  WORKOUT_STATE_TONES,
} from '@/features/schedule/scheduleUi'
import { setCompletionStatus, setWorkoutCompleted } from '@/state/actions'
import { useSchedule, useSessionIndex } from '@/state/selectors'

/**
 * E33 U165: optional add-ons — Generation Next's 5-minute fivers and the
 * library programs' extras (E43). Adding one logs it done on this program day
 * (its own session, never part of adherence); its card then offers the usual
 * completion buttons to undo.
 */
function BonusAddOns({ day, suite }: { day: ProgramDay; suite: ProgramSuite }) {
  // "Rest or Dynamix": the calendar's own choice for its rest days (E44)
  const restOptions =
    isLibrarySuite(suite) && day.workouts.includes(REST_DAY.key) ? LIBRARY[suite].restOptions : []
  const index = useSessionIndex()
  const sessions = index.get(day.programDayId)
  const bonuses = [
    ...restOptions.map(getWorkout),
    ...workoutsFor(suite).filter((w) => w.style === 'bonus'),
  ]
  // "Not yet" takes an extra off the day again, also when a play run left its done list (E52)
  const isAdded = ({ key }: { key: string }) => {
    const s = sessions?.get(key)
    return s !== undefined && !(s.completion === 'not-yet' && s.maxOut === undefined && !s.notes)
  }
  const added = bonuses.filter(isAdded)
  const available = bonuses.filter((w) => !isAdded(w))
  const heading = suite === 'gennext' ? 'Add a 5-minute bonus' : 'Add an optional workout'
  const choices = (
    <div className="mt-2 flex flex-wrap gap-2">
      {available.map((w) => (
        <button
          key={w.key}
          type="button"
          onClick={() => setCompletionStatus(w.key, day.programDayId, 'yes')}
          className="min-h-11 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          + {w.name.replace('Bonus: ', '')}
        </button>
      ))}
    </div>
  )
  // INSANITY has eighteen extras: a list that long stays folded (E52)
  return (
    <>
      {added.map((w) => (
        <WorkoutCard
          key={w.key}
          day={day}
          workoutKey={w.key}
          intro="Optional bonus — never counts toward adherence."
        />
      ))}
      {available.length > 0 ? (
        <Card>
          {bonuses.length > 12 ? (
            <details>
              <summary className="text-sm font-semibold">{heading}</summary>
              {choices}
            </details>
          ) : (
            <>
              <h2 className="text-sm font-semibold">{heading}</h2>
              {choices}
            </>
          )}
        </Card>
      ) : null}
    </>
  )
}

/**
 * E37: gear to have ready for the next seven days of the schedule (today
 * included), so the week can be prepped ahead. Bonus fivers are optional
 * add-ons and are left out.
 */
const GEAR_HORIZON_DAYS = 7

function WeekGear({ from }: { from: ISODate }) {
  const schedule = useSchedule()
  const index = useSessionIndex()
  if (schedule === null) return null
  const keys: string[] = []
  for (let i = 0; i < GEAR_HORIZON_DAYS; i++) {
    const day = schedule.byDate.get(addDays(from, i))
    if (day?.kind !== 'program') continue
    // a workout already finished today is no longer something to prep for
    for (const key of day.workouts) {
      if (i > 0 || workoutState(key, index.get(day.programDayId)?.get(key)) !== 'done') {
        keys.push(key)
      }
    }
  }
  const gear = gearForWorkouts(keys)
  if (gear.length === 0) return null
  return (
    <Card>
      <h2 className="text-sm font-semibold">Gear for the next 7 days</h2>
      <div className="mt-2">
        <GearList gear={gear} lead="Have ready" />
      </div>
    </Card>
  )
}

function WorkoutCard({
  day,
  workoutKey,
  title,
  intro,
}: {
  day: ProgramDay
  workoutKey: string
  title?: string
  intro?: string
}) {
  const index = useSessionIndex()
  const def = getWorkout(workoutKey)
  const session = index.get(day.programDayId)?.get(workoutKey)
  const state = workoutState(workoutKey, session)
  const entered = Object.keys(session?.entries ?? {}).length
  const total = def.exercises?.length ?? 0

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title ?? def.name}</h2>
        <Chip tone={WORKOUT_STATE_TONES[state]}>{WORKOUT_STATE_LABELS[state]}</Chip>
      </div>
      {session?.annotation ? (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{session.annotation}</p>
      ) : null}
      {intro ? <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{intro}</p> : null}
      {def.style === 'rest' ? null : (
        <div className="mt-1">
          <GearList workoutKey={workoutKey} inline />
        </div>
      )}

      {def.style === 'completion' || def.style === 'bonus' ? (
        <div className="mt-3">
          <CompletionButtons
            workoutKey={workoutKey}
            programDayId={day.programDayId}
            session={session}
          />
          {def.maxOut ? (
            <MaxOutField
              workoutKey={workoutKey}
              programDayId={day.programDayId}
              date={day.date}
              session={session}
            />
          ) : null}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {/* E16: guided play for completion workouts with an authored timeline */}
            {hasTimeline(workoutKey) ? (
              <Link
                to={`/workouts/${workoutKey}/play/${day.programDayId}`}
                className="inline-block rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700"
              >
                Play workout
              </Link>
            ) : null}
            {/* E23: open the session video/audio deeplink in a new tab */}
            <MediaLinks
              workoutKey={workoutKey}
              workoutName={def.name}
              programDayId={day.programDayId}
            />
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {entered} of {total} exercises logged
          </p>
          {state === 'done' ? (
            <button
              type="button"
              onClick={() =>
                setWorkoutCompleted(
                  workoutKey,
                  day.programDayId,
                  session?.completed === true ? undefined : false,
                )
              }
              className="rounded-lg border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Mark not done
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setWorkoutCompleted(workoutKey, day.programDayId, true)}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Mark done
            </button>
          )}
          <Link
            to={`/workouts/${workoutKey}/focus/${day.programDayId}`}
            className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700"
          >
            Log in focus mode
          </Link>
          <Link
            to={`/workouts/${workoutKey}?day=${day.programDayId}`}
            className="rounded-lg border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Open grid
          </Link>
          {/* E23: open the session video/audio deeplink in a new tab */}
          <MediaLinks
            workoutKey={workoutKey}
            workoutName={def.name}
            programDayId={day.programDayId}
          />
        </div>
      )}
    </Card>
  )
}

export function TodayPage() {
  const params = useParams<{ date?: string }>()
  const schedule = useSchedule()
  const index = useSessionIndex()
  const today = todayISO()
  const date: ISODate = params.date !== undefined && isISODate(params.date) ? params.date : today
  const isToday = date === today

  if (schedule === null) {
    return (
      <Page title="Today" subtitle="What's on the plan">
        <NoProgramCard hint="Set a start date and today's workout shows up here — or import your existing data." />
      </Page>
    )
  }

  const day = schedule.byDate.get(date)
  const status = day === undefined ? null : dayStatus(day, index, today)

  const navButton =
    'flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'

  return (
    <Page
      title={isToday ? 'Today' : formatLong(date)}
      subtitle={
        day?.kind === 'program'
          ? [
              `Day ${day.day} of ${schedule.programDays}`,
              `Week ${day.week}`,
              phaseLabel(schedule.program, day.phase),
              day.recovery ? 'Recovery week' : null,
            ]
              .filter(Boolean)
              .join(' · ')
          : isToday
            ? formatLong(date)
            : undefined
      }
      actions={
        <>
          <Link to={`/day/${addDays(date, -1)}`} aria-label="Previous day" className={navButton}>
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Link>
          {!isToday ? (
            <Link
              to="/today"
              className="flex h-9 items-center rounded-lg border border-zinc-300 px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Today
            </Link>
          ) : null}
          <Link to={`/day/${addDays(date, 1)}`} aria-label="Next day" className={navButton}>
            <ChevronRight className="h-5 w-5" aria-hidden />
          </Link>
        </>
      }
    >
      {isToday ? <ProgramStatusBar /> : null}

      {day === undefined ? (
        <Card>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {compareISO(date, schedule.startDate) < 0
              ? `Nothing scheduled — the program starts ${formatLong(schedule.startDate)}.`
              : `Nothing scheduled — the program ended ${formatLong(schedule.lastProgramDate)}.`}
          </p>
        </Card>
      ) : day.kind === 'gap' ? (
        <Card>
          <div className="flex items-center gap-2">
            <h2 className="font-semibold">Skipped day</h2>
            <Chip tone={DAY_STATUS_TONES.gap}>{DAY_STATUS_LABELS.gap}</Chip>
          </div>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            The schedule shifted forward here — nothing to do. The rest of the program moved one day
            later.
          </p>
        </Card>
      ) : day.workouts.includes(REST_DAY.key) ? (
        <>
          <Card>
            <h2 className="font-semibold">Rest day</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Nothing scheduled — recover for the next workout.
            </p>
          </Card>
          <BonusAddOns day={day} suite={schedule.program.suite} />
        </>
      ) : day.workouts.every((k) => getWorkout(k).style === 'rest') ? (
        <WorkoutCard
          day={day}
          workoutKey="x-stretch"
          title="Rest or X Stretch"
          intro="Recovery day — nothing required. Did you do an X Stretch anyway?"
        />
      ) : (
        <>
          {status !== null && (status === 'done' || status === 'missed') ? (
            <div>
              <Chip tone={DAY_STATUS_TONES[status]}>
                Day {DAY_STATUS_LABELS[status].toLowerCase()}
              </Chip>
            </div>
          ) : null}
          {day.workouts.map((key) => (
            <WorkoutCard key={key} day={day} workoutKey={key} />
          ))}
          <BonusAddOns day={day} suite={schedule.program.suite} />
        </>
      )}

      {/* E22: the day's calorie/macro target follows the day's training phase.
          Today-only (like the quick-add): the target-based layer's horizon is
          anchored to today, and keeping the card off browsed days leaves the
          reschedule controls clear of the fixed offline/update toast on mobile. */}
      {isToday && day !== undefined && day.kind === 'program' ? (
        <NutritionCard schedulePhase={p90xPlanPhase(schedule.program, day.phase)} />
      ) : null}

      {isToday && day?.kind === 'program' ? <WeekGear from={date} /> : null}

      {isToday ? <BodyQuickAdd /> : null}

      {day !== undefined ? <RescheduleSection day={day} /> : null}
    </Page>
  )
}
