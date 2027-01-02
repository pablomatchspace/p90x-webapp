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

interface ProgramOption {
  value: ProgramRef
  label: string
  hint: string
}

function libraryOption(value: Extract<ProgramRef, { suite: LibrarySuite }>): ProgramOption {
  const { trainer, hint, long } = LIBRARY[value.suite]
  const own = value.variant === 'long' ? long?.hint : undefined
  return { value, label: programLabel(value), hint: `${trainer} — ${own ?? hint}` }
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
  // and right after it its second calendar, a choice of its own (E47)
  ...LIBRARY_SUITES.flatMap((suite) => [
    libraryOption({ suite, variant: 'standard' }),
    ...LONG_SUITES.filter((s) => s === suite).map((s) =>
      libraryOption({ suite: s, variant: 'long' }),
    ),
  ]),
]

const isSame = (a: ProgramRef, b: ProgramRef) => a.suite === b.suite && a.variant === b.variant

/** "8 weeks · 4 days a week · 31–42 min" — minutes a day, only where the program file has them. */
function factsOf(program: ProgramRef): string {
  const template = getTemplate(program)
  const week1 = template.filter((d) => d.week === 1)
  const active = week1.filter((d) => d.workouts.some((k) => getWorkout(k).style !== 'rest')).length
  const minutes = template
    .map((d) => d.workouts.reduce((sum, key) => sum + (getWorkout(key).minutes ?? 0), 0))
    .filter((sum) => sum > 0)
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

/** Every program to choose from, with its length, days a week and first workout. */
export function ProgramPicker({
  value,
  onChange,
}: {
  value: ProgramRef
  onChange: (program: ProgramRef) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Program"
      className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
    >
      {PROGRAMS.map((option) => (
        <label
          key={`${option.value.suite}:${option.value.variant}`}
          className={`relative flex flex-col rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-600 ${
            isSame(value, option.value)
              ? 'border-red-600 bg-red-50 dark:bg-red-950/30'
              : 'border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800'
          }`}
        >
          <input
            type="radio"
            name="program"
            checked={isSame(value, option.value)}
            onChange={() => onChange(option.value)}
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
  )
}
