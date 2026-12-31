import { describe, expect, it, vi } from 'vitest'
import type { ProgramRef, ScheduleOp, TemplateDay } from '@/lib/shared'

/** E42: a 26-day program without phases — 3 full weeks plus a 5-day one, week 2 is recovery. */
const SHORT: TemplateDay[] = Array.from({ length: 26 }, (_, i) => {
  const week = Math.floor(i / 7) + 1
  return {
    day: i + 1,
    week,
    phase: null,
    recovery: week === 2,
    workouts: [i % 7 === 6 ? 'rest' : 'chest-back'],
  }
})

vi.mock('@/lib/shared', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/shared')>()),
  getTemplate: () => SHORT,
}))

const { addDays } = await import('@/lib/shared')
const { computeAdherence } = await import('./adherence')
const { groupByWeek, materialize } = await import('./materialize')
const { opEffect, remapBaseWeek } = await import('./ops')
const { indexSessions } = await import('./status')

const START = '2026-05-25'
const PROGRAM: ProgramRef = { suite: 'p90x', variant: 'classic' }
const base = { id: 'op', createdAt: '2026-01-01T00:00:00' }

describe('materialize — a program that is not 90 days (E42)', () => {
  const schedule = materialize(PROGRAM, START, [])

  it('has the length of its template and finishes that many days after the start', () => {
    expect(schedule.programDays).toBe(26)
    expect(schedule.weeks).toBe(4)
    expect(schedule.days).toHaveLength(26)
    expect(schedule.lastProgramDate).toBe(addDays(START, 25))
    expect(schedule.plannedCompletion).toBe(addDays(START, 26))
    expect(schedule.projectedCompletion).toBe(schedule.plannedCompletion)
  })

  it('takes phase and recovery from the template', () => {
    expect(groupByWeek(schedule.days).map((w) => [w.week, w.phase, w.recovery])).toEqual([
      [1, null, false],
      [2, null, true],
      [3, null, false],
      [4, null, false],
    ])
  })

  it('remaps every week up to the last one and no further', () => {
    const op: ScheduleOp = { ...base, kind: 'remap', fromWeek: 3, order: [6, 0, 1, 2, 3, 4, 5] }
    const remapped = materialize(PROGRAM, START, [op])
    const restDays = remapped.days.flatMap((d) =>
      d.kind === 'program' && d.workouts[0] === 'rest' ? [d.day] : [],
    )
    expect(restDays).toEqual([7, 14, 15]) // week 4 has no slot 7 to pull forward
    expect(remapped.days).toHaveLength(26)
    expect(remapBaseWeek(PROGRAM, START, [], 4)).toHaveLength(5)
    expect(opEffect(op, schedule.weeks)).toContain('weeks 3–4')
  })

  it('counts adherence over its own days and weeks', () => {
    const a = computeAdherence(schedule, indexSessions({}), [], addDays(START, 25))
    expect(a.programDays).toBe(26)
    expect(a.progress).toBe(1)
    expect(a.weeks.map((w) => w.week)).toEqual([1, 2, 3, 4])
  })
})
