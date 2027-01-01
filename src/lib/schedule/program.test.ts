import { describe, expect, it } from 'vitest'
import { emptyState } from '@/lib/shared'
import { beginProgram, readyPlan, suggestedNextStart } from './program'

/**
 * Program-lifecycle invariant (US-084), extracted from the application layer:
 * a program exists exactly when startDate is non-null, and starting never
 * overwrites an existing program — re-anchoring goes through setStartDate.
 */

describe('beginProgram', () => {
  const classic = { suite: 'p90x', variant: 'classic' } as const
  const lean = { suite: 'p90x', variant: 'lean' } as const

  it('sets program and day 1 on a fresh document', () => {
    const doc = emptyState()
    expect(beginProgram(doc, '2026-01-05', lean)).toBe(true)
    expect(doc.settings.startDate).toBe('2026-01-05')
    expect(doc.settings.program).toEqual(lean)
  })

  it('refuses to overwrite an existing program', () => {
    const doc = emptyState()
    beginProgram(doc, '2026-01-05', classic)
    expect(beginProgram(doc, '2026-02-02', lean)).toBe(false)
    expect(doc.settings.startDate).toBe('2026-01-05')
    expect(doc.settings.program).toEqual(classic)
  })

  it('a round that only lost its start date can go on, but not as another program', () => {
    const doc = emptyState()
    beginProgram(doc, '2026-01-05', classic)
    doc.workoutLogs = { 'chest-back': { sessions: [{ programDayId: 'd001' }] } }
    doc.settings.startDate = null
    expect(beginProgram(doc, '2026-02-02', lean)).toBe(false)
    expect(doc.settings).toMatchObject({ startDate: null, program: classic })
    expect(beginProgram(doc, '2026-02-02', classic)).toBe(true)
    expect(doc.settings.startDate).toBe('2026-02-02')
  })
})

describe('the planned next program (E50)', () => {
  const plan = {
    program: { suite: 'liift4', variant: 'standard' },
    startDate: '2026-04-13',
  } as const
  const planned = () => {
    const doc = emptyState()
    doc.settings.nextProgram = plan
    return doc
  }

  it('is offered once no round is open', () => {
    expect(readyPlan(emptyState())).toBeNull()
    expect(readyPlan(planned())).toEqual(plan)
    const running = planned()
    running.settings.startDate = '2026-01-05'
    expect(readyPlan(running)).toBeNull()
  })

  it('is not offered on top of a round whose start date was only cleared', () => {
    const logged = planned()
    logged.workoutLogs = { 'chest-back': { sessions: [{ programDayId: 'd001' }] } }
    expect(readyPlan(logged)).toBeNull()
    const moved = planned()
    moved.scheduleOps = [{ kind: 'skip', id: 'op1', createdAt: 't', date: '2026-01-14' }]
    expect(readyPlan(moved)).toBeNull()
  })

  it('is used up by starting it, not by starting another one or going on with a round', () => {
    const doc = planned()
    beginProgram(doc, '2026-01-05', { suite: 'p90x', variant: 'classic' })
    expect(doc.settings.nextProgram).toEqual(plan)
    doc.settings.startDate = null
    beginProgram(doc, '2026-04-20', plan.program)
    expect(doc.settings.nextProgram).toBeNull()

    const again = planned() // the same program once more, planned during its first round
    again.settings.program = plan.program
    again.workoutLogs = { 'l4-w1d1': { sessions: [{ programDayId: 'd001' }] } }
    beginProgram(again, '2026-01-05', plan.program)
    expect(again.settings.nextProgram).toEqual(plan)
  })
})

describe('suggestedNextStart (E50)', () => {
  it('is the Monday after the last program day', () => {
    expect(suggestedNextStart('2026-04-05', '2026-04-01')).toBe('2026-04-06') // ends on a Sunday
    expect(suggestedNextStart('2026-04-06', '2026-04-01')).toBe('2026-04-13') // ends on a Monday
    expect(suggestedNextStart('2026-04-08', '2026-04-01')).toBe('2026-04-13')
  })

  it('is never in the past: a program that ended long ago is followed by the next Monday', () => {
    expect(suggestedNextStart('2026-04-05', '2026-04-06')).toBe('2026-04-06')
    expect(suggestedNextStart('2026-04-05', '2026-04-07')).toBe('2026-04-13')
    expect(suggestedNextStart('2026-04-05', '2026-06-29')).toBe('2026-06-29') // a Monday
  })
})
