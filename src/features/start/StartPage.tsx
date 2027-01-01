import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card, Page } from '@/components/Page'
import { formatLong, isISODate, todayISO } from '@/lib/shared'
import {
  getTemplate,
  getWorkout,
  LIBRARY,
  LIBRARY_SUITES,
  LONG_SUITES,
  programLabel,
  type LibrarySuite,
  type ProgramRef,
} from '@/lib/shared'
import { startProgram } from '@/state/actions'
import { useSettings } from '@/state/selectors'

interface ProgramOption {
  value: ProgramRef
  label: string
  hint: string
}

function libraryOption(value: Extract<ProgramRef, { suite: LibrarySuite }>): ProgramOption {
  const { trainer, hint } = LIBRARY[value.suite]
  return { value, label: programLabel(value), hint: `${trainer} — ${hint}` }
}

const PROGRAMS: ProgramOption[] = [
  {
    value: { suite: 'p90x', variant: 'classic' },
    label: 'P90X Classic',
    hint: 'The standard rotation — resistance-heavy.',
  },
  {
    value: { suite: 'p90x', variant: 'lean' },
    label: 'P90X Lean',
    hint: 'More cardio, less resistance.',
  },
  {
    value: { suite: 'gennext', variant: 'standard' },
    label: 'P90X Generation Next',
    hint: 'BODi 2026 — strength, athletic and recovery pillars, 7 days a week. Dumbbells, bench, foam roller.',
  },
  // E43: every program of the library, with the facts from its own file
  ...LIBRARY_SUITES.map((suite) => libraryOption({ suite, variant: 'standard' })),
  // E47: a longer calendar of the same program is a choice of its own
  ...LONG_SUITES.map((suite) => libraryOption({ suite, variant: 'long' })),
]

const isSame = (a: ProgramRef, b: ProgramRef) => a.suite === b.suite && a.variant === b.variant

/** "8 weeks · 4 days a week · 31–42 min" — session length only where the program file has it. */
function factsOf(program: ProgramRef): string {
  const template = getTemplate(program)
  const scheduled = template
    .flatMap((d) => d.workouts.map(getWorkout))
    .filter((w) => w.style !== 'rest')
  const week1 = template.filter((d) => d.week === 1)
  const active = week1.filter((d) => d.workouts.some((k) => getWorkout(k).style !== 'rest')).length
  const minutes = scheduled.flatMap((w) => w.minutes ?? [])
  const [min, max] = [Math.min(...minutes), Math.max(...minutes)]
  return [
    `${Math.ceil(template.length / 7)} weeks`,
    `${active} days a week`,
    minutes.length > 0 ? (min === max ? `${min} min` : `${min}–${max} min`) : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** The workouts scheduled on day 1, so the choice is concrete. */
function day1Of(program: ProgramRef): string {
  return getTemplate(program)[0]
    .workouts.map((key) => getWorkout(key).name)
    .join(' + ')
}

const primaryButton =
  'inline-flex min-h-11 items-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton =
  'inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'

/**
 * The no-import entry path (US-085): pick a start date, pick a program, go. Body
 * stats and targets stay optional — the schedule only needs the date, and Settings
 * covers the rest whenever the user gets to it.
 */
export function StartPage() {
  const settings = useSettings()
  const navigate = useNavigate()
  const [date, setDate] = useState(todayISO())
  const [program, setProgram] = useState<ProgramRef>(settings.program)

  // Landing here with a program already running (typed URL, back button): never
  // clobber it. Changing day 1 belongs in Settings, which confirms the shift.
  if (settings.startDate !== null) {
    return (
      <Page title="Start a program" subtitle="You already have one running">
        <Card>
          <h2 className="font-semibold">Program already started</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Day 1 is {formatLong(settings.startDate)}. You can move the start date in Settings, or
            clear everything from More &rarr; Data.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/today" className={primaryButton}>
              Go to Today
            </Link>
            <Link to="/more/settings" className={secondaryButton}>
              Open Settings
            </Link>
          </div>
        </Card>
      </Page>
    )
  }

  const valid = date !== '' && isISODate(date)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!valid) return
    startProgram(date, program)
    navigate('/today')
  }

  return (
    <Page title="Start a program" subtitle="One date is all it takes">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Card>
          <h2 className="text-base font-semibold">When is day 1?</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Pick the date of your first workout. Past dates are fine — you&rsquo;ll land
            mid-program.
          </p>
          <input
            type="date"
            aria-label="Start date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-3 min-h-11 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
          {valid ? (
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Day 1 lands on <span className="font-medium">{formatLong(date)}</span>.
            </p>
          ) : (
            <p className="mt-2 text-sm text-amber-700 dark:text-amber-500">
              Pick a valid date to continue.
            </p>
          )}
        </Card>

        <Card>
          <h2 className="text-base font-semibold">Which program?</h2>
          <div
            role="radiogroup"
            aria-label="Program"
            className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
          >
            {PROGRAMS.map((option) => (
              <label
                key={`${option.value.suite}:${option.value.variant}`}
                className={`relative flex flex-col rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-600 ${
                  isSame(program, option.value)
                    ? 'border-red-600 bg-red-50 dark:bg-red-950/30'
                    : 'border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800'
                }`}
              >
                <input
                  type="radio"
                  name="program"
                  checked={isSame(program, option.value)}
                  onChange={() => setProgram(option.value)}
                  className="absolute inset-0 cursor-pointer appearance-none"
                />
                <span className="text-sm font-semibold">{option.label}</span>
                <span className="mt-0.5 block text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  {factsOf(option.value)}
                </span>
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  {option.hint}
                </span>
                <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">
                  Day 1: {day1Of(option.value)}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            The program is locked for the round — to change it later, complete or delete the round
            on Rounds.
          </p>
        </Card>

        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={!valid} className={primaryButton}>
              Start program
            </button>
            <Link to="/more/data" className={secondaryButton}>
              Import data instead
            </Link>
          </div>
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            Height, weight and targets are optional — add them any time under More &rarr; Settings.
            Everything stays on this device.
          </p>
        </Card>
      </form>
    </Page>
  )
}
