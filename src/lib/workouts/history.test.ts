import { describe, expect, it } from 'vitest'
import {
  getWorkout,
  progressTracksFor,
  type AppState,
  type ArchivedRound,
  type ProgramRef,
} from '@/lib/shared'
import { materialize, previousValue } from '@/lib/schedule'
import { exerciseHistory } from './history'
import { archiveLatestNets, overloadTarget } from './overload'
import { workoutProgression, workoutTotalTrend } from './progression'
import { sessionsByDay } from './sessions'

const START = '2026-01-05'
const SCORING = { penaltyDivisor: 2, penaltyOn: true, chairFactor: 2, rwDivisor: 10 }
const LIIFT4: ProgramRef = { suite: 'liift4', variant: 'standard' }

const set = (reps: number, weight: number) => ({
  rounds: Array.from({ length: 3 }, () => ({ reps, assist: weight })),
})

/** LIIFT4: Chest Press in week 1 day 1 (d001) and again in week 2 day 1 (d008). */
const logs: AppState['workoutLogs'] = {
  'l4-w1d1': { sessions: [{ programDayId: 'd001', entries: { 'chest-press': set(10, 30) } }] },
  'l4-w2d1': { sessions: [{ programDayId: 'd008', entries: { 'chest-press': set(10, 35) } }] },
}

describe('exerciseHistory (E43)', () => {
  it('finds the last weight in another workout when every video appears once', () => {
    const schedule = materialize(LIIFT4, START, [])
    const { occurrences, sessions } = exerciseHistory(schedule, 'l4-w3d1', logs)
    const at = occurrences.findIndex((d) => d.workouts.includes('l4-w3d1'))
    expect(previousValue(occurrences, sessions, at, 'chest-press', 0, 'assist')).toBe(35)
    const chestPress = getWorkout('l4-w3d1').exercises!.find((e) => e.id === 'chest-press')!
    expect(overloadTarget(occurrences, sessions, at, chestPress, SCORING)).toEqual({
      net: 35,
      source: 'round',
      week: 2,
    })
  })

  it('chases the last weight of the previous round, whichever workout it was in', () => {
    const round: ArchivedRound = {
      id: 'r1',
      archivedAt: '2026-03-03T00:00:00Z',
      label: 'Round 1',
      program: LIIFT4,
      startDate: START,
      scheduleOps: [],
      workoutLogs: logs,
      bodyLog: [],
      snapshot: { limits: {}, targets: {}, scoring: SCORING },
    }
    expect(archiveLatestNets([round], 'l4-w1d1')?.get('chest-press')).toBe(
      35, // week 2's 35, not week 1's 30
    )
  })

  it('stays within the workout for programs that repeat their workouts', () => {
    const schedule = materialize({ suite: 'p90x', variant: 'classic' }, START, [])
    const { occurrences } = exerciseHistory(schedule, 'chest-back', {})
    expect(occurrences.length).toBeGreaterThan(1)
    expect(occurrences.every((d) => d.workouts.includes('chest-back'))).toBe(true)
  })
})

describe('progress tracks (E43)', () => {
  it('charts a rolling program per group, one point per session of that group', () => {
    const schedule = materialize(LIIFT4, START, [])
    const track = progressTracksFor('liift4').find((t) => t.name === 'Chest/Triceps')!
    const { occurrences, series, topMovers } = workoutProgression(
      schedule,
      track,
      sessionsByDay(logs, track.members!),
      SCORING,
    )
    expect(occurrences.map((d) => d.week)).toEqual([1, 2, 3, 4, 5, 6])
    expect(series.find((s) => s.exerciseId === 'chest-press')!.points.slice(0, 3)).toEqual([
      30,
      35,
      null,
    ])
    expect(topMovers[0]).toMatchObject({ exerciseId: 'chest-press', delta: 5 })
  })

  it('averages a session over its exercises, so a short workout is not a step back', () => {
    const track = progressTracksFor('liift4').find((t) => t.name === 'Chest/Triceps')!
    const longThenShort: AppState['workoutLogs'] = {
      'l4-w1d1': {
        sessions: [
          {
            programDayId: 'd001',
            entries: { 'chest-press': set(10, 30), 'skull-crusher': set(10, 10) },
          },
        ],
      },
      'l4-w2d1': { sessions: [{ programDayId: 'd008', entries: { 'chest-press': set(10, 35) } }] },
    }
    const { totals } = workoutTotalTrend(
      materialize(LIIFT4, START, []),
      track,
      sessionsByDay(longThenShort, track.members!),
      SCORING,
    )
    expect(totals.slice(0, 2)).toEqual([20, 35]) // (30 + 10) / 2, then 35 / 1
  })

  it('is the plain workout list for programs that repeat their workouts', () => {
    expect(progressTracksFor('p90x').map((t) => t.key)).toContain('chest-back')
    expect(progressTracksFor('max-built').map((t) => t.key)).toContain('mb-chest-1')
    expect(progressTracksFor('p90x').every((t) => t.members === undefined)).toBe(true)
  })
})
