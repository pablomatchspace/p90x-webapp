import { describe, expect, it } from 'vitest'
import { emptyState, getTemplate, getWorkout, workouts, type Session } from '@/lib/shared'
import type { RoundData } from './roundReport'
import {
  bestSet,
  earlierSessions,
  earlierValue,
  joinHistories,
  maxOutTimes,
  moveHistory,
  moveKey,
  newBests,
  type MoveHistory,
} from './records'

/** E46 US-196/197: one move, every program. */
const { scoring } = emptyState().settings
const snapshot = {
  age: null,
  height: null,
  startWeight: null,
  startBodyFat: null,
  limits: { weight: null, bodyFat: null, bmi: null },
  targets: { leanMassIncrease: null, bodyFat: null, ffmi: null },
  scoring,
}

function run(
  suite: 'liift4' | 'body-beast' | 'max-built' | 'insanity-max-30',
  startDate: string,
  workoutLogs: RoundData['workoutLogs'],
): RoundData {
  return {
    program: { suite, variant: 'standard' },
    startDate,
    scheduleOps: [],
    workoutLogs,
    bodyLog: [],
    snapshot,
  }
}

const session = (
  programDayId: string,
  exerciseId: string,
  ...sets: [number | null, number | null][]
): Session => ({
  programDayId,
  entries: { [exerciseId]: { rounds: sets.map(([reps, assist]) => ({ reps, assist })) } },
})

const exercise = (workoutKey: string, id: string) => {
  const found = getWorkout(workoutKey).exercises?.find((e) => e.id === id)
  if (found === undefined) throw new Error(`${id} is not in ${workoutKey}`)
  return found
}

/** the first day of a program that has the workout */
const dayOf = (suite: 'liift4' | 'body-beast', workoutKey: string) => {
  const day = getTemplate({ suite, variant: 'standard' }).find((d) =>
    d.workouts.includes(workoutKey),
  )
  if (day === undefined) throw new Error(`${workoutKey} is not in ${suite}`)
  return `d${String(day.day).padStart(3, '0')}`
}

const liift4 = run('liift4', '2026-01-05', {
  'l4-w1d1': {
    sessions: [session('d001', 'chest-press', [10, 20], [10, 22.5], [8, 22.5])],
  },
})

const sets = (h: MoveHistory, key: string) => h.get(key)?.sessions ?? []

describe('moveKey', () => {
  it('reads the same move in two programs as one', () => {
    const key = moveKey({ name: 'Chest Press', secondary: 'weight' })
    expect(moveKey({ name: 'Chest Presses', secondary: 'weight' })).toBe(key)
    expect(moveKey({ name: 'chest-press', secondary: 'weight' })).toBe(key)
    expect(moveKey({ name: 'Chest Press (2)', secondary: 'weight' })).toBe(key)
  })

  it('keeps weights, reps and holds of the same name apart', () => {
    const keys = [
      moveKey({ name: 'Squat', secondary: 'weight' }),
      moveKey({ name: 'Squat', secondary: 'mod' }),
      moveKey({ name: 'Squat (sec)' }),
    ]
    expect(new Set(keys).size).toBe(3)
  })

  it('does not merge different moves', () => {
    expect(moveKey({ name: 'Incline Chest Press', secondary: 'weight' })).not.toBe(
      moveKey({ name: 'Chest Press', secondary: 'weight' }),
    )
  })

  it('reads one word and two words, and two spellings, as the same move', () => {
    expect(moveKey({ name: 'Dumbbell Pull-Over', secondary: 'weight' })).toBe(
      moveKey({ name: 'Dumbbell Pullover', secondary: 'weight' }),
    )
    expect(moveKey({ name: 'Curtsey Lunges' })).toBe(moveKey({ name: 'Curtsy Lunge' }))
    // over the whole catalog nothing else becomes one move by that
    const spaced = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, ' ')
    const names = new Map<string, Set<string>>()
    for (const move of workouts.flatMap((w) => w.exercises ?? [])) {
      const key = moveKey(move)
      const plain = spaced(move.name.replace(/ \((\d+|sec)\)/g, ''))
        .split(' ')
        .map((w) => w.replace(/(?<=ss|ch|sh|x)es$|(?<=[^s])s$/, ''))
        .join(' ')
      names.set(key, (names.get(key) ?? new Set()).add(plain))
    }
    const joined = [...names.values()].filter((set) => set.size > 1).map((set) => [...set].sort())
    expect(joined).toMatchInlineSnapshot(`
      [
        [
          "curtsey lunge",
          "curtsy lunge",
        ],
        [
          "pull over",
          "pullover",
        ],
      ]
    `)
  })
})

describe('moveHistory', () => {
  const key = moveKey({ name: 'Chest Press', secondary: 'weight' })

  it('dates each logged set by the calendar of its own program', () => {
    const [only] = sets(moveHistory([liift4]), key)
    expect(only).toMatchObject({
      date: '2026-01-05',
      workoutKey: 'l4-w1d1',
      program: 'LIIFT4',
    })
    expect(only.sets).toEqual([
      { reps: 10, assist: 20 },
      { reps: 10, assist: 22.5 },
      { reps: 8, assist: 22.5 },
    ])
  })

  it('orders sessions by date, whatever order the programs come in', () => {
    const later = run('liift4', '2026-06-01', {
      'l4-w1d1': { sessions: [session('d001', 'chest-press', [10, 30])] },
    })
    expect(sets(moveHistory([later, liift4]), key).map((s) => s.date)).toEqual([
      '2026-01-05',
      '2026-06-01',
    ])
  })

  it('skips empty rows, unknown workouts and sessions off the calendar', () => {
    const odd = run('liift4', '2026-01-05', {
      'l4-w1d1': {
        sessions: [
          session('d001', 'chest-press', [null, null]),
          session('d999', 'chest-press', [5, 5]),
        ],
      },
      'no-such-workout': { sessions: [session('d001', 'chest-press', [5, 5])] },
    })
    expect(moveHistory([odd]).size).toBe(0)
  })
})

describe('joinHistories', () => {
  const key = moveKey({ name: 'Chest Press', secondary: 'weight' })
  const later = run('liift4', '2026-06-01', {
    'l4-w1d1': { sessions: [session('d001', 'chest-press', [10, 30])] },
  })

  it('is the history of both, and leaves the two as they were', () => {
    const [first, second] = [moveHistory([liift4]), moveHistory([later])]
    expect(joinHistories(second, first)).toEqual(moveHistory([liift4, later]))
    expect(sets(first, key)).toHaveLength(1)
    expect(sets(second, key)).toHaveLength(1)
  })
})

describe('earlierSessions', () => {
  const press = exercise('l4-w1d1', 'chest-press')

  it('finds the newest session before the day, in any program', () => {
    const history = moveHistory([liift4])
    expect(earlierSessions(history, 'mb-chest-1', press, '2026-03-01')?.last.date).toBe(
      '2026-01-05',
    )
    expect(earlierSessions(history, 'l4-w1d1', press, '2026-01-05')).toBeNull()
  })

  it('is null for a move never logged', () => {
    expect(earlierSessions(new Map(), 'l4-w1d1', press, '2026-03-01')).toBeNull()
  })

  it('keeps two rows of one move in a workout apart', () => {
    const beast = run('body-beast', '2026-01-05', {
      'bb-bulk-chest': {
        sessions: [
          {
            programDayId: dayOf('body-beast', 'bb-bulk-chest'),
            entries: {
              'incline-press': { rounds: [{ reps: 15, assist: 20 }] },
              'incline-press-2': { rounds: [{ reps: 6, assist: 40 }] },
            },
          },
        ],
      },
    })
    const hint = (id: string) => {
      const row = exercise('bb-bulk-chest', id)
      const earlier = earlierSessions(moveHistory([beast]), 'bb-bulk-chest', row, '2026-12-01')
      return (['reps', 'assist'] as const).map((field) => earlierValue(earlier, row, 0, field))
    }
    expect(hint('incline-press')).toEqual([15, 20])
    expect(hint('incline-press-2')).toEqual([6, 40])
  })

  it('a row without a weight of its own hints at the other row of the move', () => {
    const beast = run('body-beast', '2026-01-05', {
      'bb-bulk-chest': {
        sessions: [
          {
            programDayId: dayOf('body-beast', 'bb-bulk-chest'),
            entries: {
              'incline-press': { rounds: [{ reps: 15, assist: 25 }] },
              'incline-press-2': { rounds: [{ reps: 6, assist: null }] },
            },
          },
        ],
      },
    })
    const row = exercise('bb-bulk-chest', 'incline-press-2')
    const earlier = earlierSessions(moveHistory([beast]), 'bb-bulk-chest', row, '2026-12-01')
    expect(earlierValue(earlier, row, 0, 'assist')).toBe(25)
    expect(earlierValue(earlier, row, 0, 'reps')).toBe(6)
  })
})

describe('bestSet', () => {
  const key = moveKey({ name: 'Chest Press', secondary: 'weight' })

  it('is the heaviest set; more reps win at the same weight', () => {
    const history = moveHistory([
      run('liift4', '2026-01-05', {
        'l4-w1d1': { sessions: [session('d001', 'chest-press', [8, 22.5], [12, 20], [9, 22.5])] },
      }),
    ])
    const record = history.get(key)
    expect(record && bestSet(record)).toMatchObject({ reps: 9, weight: 22.5, program: 'LIIFT4' })
  })

  it('a weight without reps, or reps without a weight, is no lifting record', () => {
    const history = moveHistory([
      run('liift4', '2026-01-05', {
        'l4-w1d1': { sessions: [session('d001', 'chest-press', [null, 50], [12, null])] },
      }),
    ])
    const record = history.get(key)
    expect(record && bestSet(record)).toBeNull()
  })

  it('counts only reps for moves without weight', () => {
    const history = moveHistory([
      run('liift4', '2026-01-05', {
        'l4-w1d1': {
          sessions: [session('d001', 'triceps-push-up', [10, 5], [14, 0], [12, 0])],
        },
      }),
    ])
    const record = history.get(moveKey(exercise('l4-w1d1', 'triceps-push-up')))
    expect(record && bestSet(record)).toMatchObject({ reps: 14, weight: null })
  })

  it('keeps the first date when a later set only equals it', () => {
    const again = run('liift4', '2026-06-01', {
      'l4-w1d1': { sessions: [session('d001', 'chest-press', [8, 22.5])] },
    })
    const first = run('liift4', '2026-01-05', {
      'l4-w1d1': { sessions: [session('d001', 'chest-press', [8, 22.5])] },
    })
    const record = moveHistory([again, first]).get(key)
    expect(record && bestSet(record)).toMatchObject({ date: '2026-01-05' })
  })
})

describe('earlierValue (ghost of a move from another workout or program)', () => {
  const press = exercise('l4-w1d1', 'chest-press')
  const history = moveHistory([liift4])
  const other = earlierSessions(history, 'mb-chest-1', press, '2026-03-01')
  const same = earlierSessions(history, 'l4-w1d1', press, '2026-03-01')

  it('gives the weight of the same round, or of the last logged round after that', () => {
    expect(earlierValue(other, press, 0, 'assist')).toBe(20)
    expect(earlierValue(other, press, 1, 'assist')).toBe(22.5)
    expect(earlierValue(other, press, 5, 'assist')).toBe(22.5)
  })

  it('gives reps only from an earlier run of the same workout — another one plans other reps', () => {
    expect(earlierValue(other, press, 0, 'reps')).toBeNull()
    expect(earlierValue(same, press, 0, 'reps')).toBe(10)
    expect(earlierValue(same, press, 5, 'reps')).toBeNull()
  })

  it('finds those reps even when the move was done in another workout since', () => {
    const week8 = session(dayOf('liift4', 'l4-w8d1'), 'chest-press', [6, 40])
    const since = run('liift4', '2026-01-05', { 'l4-w8d1': { sessions: [week8] } })
    const row = earlierSessions(moveHistory([liift4, since]), 'l4-w1d1', press, '2026-12-01')
    expect(row?.last.workoutKey).toBe('l4-w8d1')
    expect(earlierValue(row, press, 0, 'reps')).toBe(10)
    expect(earlierValue(row, press, 0, 'assist')).toBe(40)
  })

  it('takes the last session that has a weight, when the newest one has only reps', () => {
    const week8 = session(dayOf('liift4', 'l4-w8d1'), 'chest-press', [12, null])
    const since = run('liift4', '2026-01-05', { 'l4-w8d1': { sessions: [week8] } })
    const all = moveHistory([liift4, since])
    const row = earlierSessions(all, 'mb-chest-1', press, '2026-12-01')
    expect(row?.last.date).toBe('2026-01-05')
    expect(earlierValue(row, press, 0, 'assist')).toBe(20)
    // no weight at all so far: the newest session, for its reps
    const bare = earlierSessions(moveHistory([since]), 'mb-chest-1', press, '2026-12-01')
    expect(bare?.last.workoutKey).toBe('l4-w8d1')
  })

  it('is null without an earlier session', () => {
    expect(earlierValue(null, press, 0, 'assist')).toBeNull()
  })
})

describe('newBests', () => {
  const press = exercise('l4-w1d1', 'chest-press')
  const again = (...sets: [number | null, number | null][]) =>
    moveHistory([
      liift4,
      run('liift4', '2026-06-01', {
        'l4-w1d1': { sessions: [session('d001', 'chest-press', ...sets)] },
      }),
    ])

  it('names a move whose best set that day beats every earlier one', () => {
    expect(newBests(again([8, 25], [8, 20]), [press], '2026-06-01')).toMatchObject([
      { name: 'Chest Press', best: { reps: 8, weight: 25 } },
    ])
  })

  it('equal is not better, and a first log is a baseline, not a record', () => {
    expect(newBests(again([10, 22.5]), [press], '2026-06-01')).toEqual([])
    expect(newBests(moveHistory([liift4]), [press], '2026-01-05')).toEqual([])
  })
})

describe('maxOutTimes (E52)', () => {
  const key = 'm30-cardio-challenge'
  const first = run('insanity-max-30', '2026-01-05', {
    [key]: {
      sessions: [
        { programDayId: 'd008', maxOut: 700 },
        { programDayId: 'd001', maxOut: 754, completion: 'yes' },
        { programDayId: 'd015', completion: 'yes' },
      ],
    },
  })
  const second = run('insanity-max-30', '2026-06-01', {
    [key]: { sessions: [{ programDayId: 'd001', maxOut: 800 }] },
  })

  it('lists one workout over every round, by date', () => {
    expect(maxOutTimes([second, first], key)).toEqual([
      { date: '2026-01-05', seconds: 754 },
      { date: '2026-01-12', seconds: 700 },
      { date: '2026-06-01', seconds: 800 },
    ])
    expect(maxOutTimes([first], 'm30-tabata-power')).toEqual([])
  })
})
