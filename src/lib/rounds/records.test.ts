import { describe, expect, it } from 'vitest'
import { emptyState, getWorkout, type Session } from '@/lib/shared'
import type { RoundData } from './roundReport'
import {
  bestSet,
  earlierValue,
  lastSetsBefore,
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
  suite: 'liift4' | 'body-beast' | 'max-built',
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

describe('lastSetsBefore', () => {
  const press = exercise('l4-w1d1', 'chest-press')

  it('finds the newest session before the day, in any program', () => {
    const history = moveHistory([liift4])
    expect(lastSetsBefore(history, press, '2026-03-01')?.date).toBe('2026-01-05')
    expect(lastSetsBefore(history, press, '2026-01-05')).toBeNull()
  })

  it('is null for a move never logged', () => {
    expect(lastSetsBefore(new Map(), press, '2026-03-01')).toBeNull()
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
  const earlier = lastSetsBefore(moveHistory([liift4]), press, '2026-03-01')

  it('gives the weight of the same round, or of the last logged round after that', () => {
    expect(earlierValue(earlier, press, 'mb-chest-1', 0, 'assist')).toBe(20)
    expect(earlierValue(earlier, press, 'mb-chest-1', 1, 'assist')).toBe(22.5)
    expect(earlierValue(earlier, press, 'mb-chest-1', 5, 'assist')).toBe(22.5)
  })

  it('gives reps only from an earlier run of the same workout — another one plans other reps', () => {
    expect(earlierValue(earlier, press, 'mb-chest-1', 0, 'reps')).toBeNull()
    expect(earlierValue(earlier, press, 'l4-w1d1', 0, 'reps')).toBe(10)
    expect(earlierValue(earlier, press, 'l4-w1d1', 5, 'reps')).toBeNull()
  })

  it('is null without an earlier session', () => {
    expect(earlierValue(null, press, 'l4-w1d1', 0, 'assist')).toBeNull()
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
