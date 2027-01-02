// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  addDays,
  emptyState,
  kg,
  LIBRARY_SUITES,
  LONG_SUITES,
  programLabel,
  todayISO,
  type ProgramRef,
} from '@/lib/shared'
import { useStore } from '@/state/store'
import { BodyTrendsPage } from './dashboard/BodyTrendsPage'
import { DashboardPage } from './dashboard/DashboardPage'
import { StrengthProgressPage } from './dashboard/StrengthProgressPage'
import { RoundsPage } from './rounds/RoundsPage'
import { RemindersPage } from './schedule/RemindersPage'
import { SchedulePage } from './schedule/SchedulePage'
import { TodayPage } from './today/TodayPage'
import { WorkoutsPage } from './workouts/WorkoutsPage'

/** E52: MAX:30 was the first program without a strength log, and the strength page broke on it. */
const PROGRAMS: ProgramRef[] = [
  { suite: 'p90x', variant: 'classic' },
  { suite: 'p90x', variant: 'lean' },
  { suite: 'gennext', variant: 'standard' },
  ...LIBRARY_SUITES.map((suite): ProgramRef => ({ suite, variant: 'standard' })),
  ...LONG_SUITES.map((suite): ProgramRef => ({ suite, variant: 'long' })),
]
const PAGES = {
  DashboardPage,
  TodayPage,
  SchedulePage,
  RemindersPage,
  WorkoutsPage,
  StrengthProgressPage,
  BodyTrendsPage,
  RoundsPage,
}

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {}
})
afterEach(cleanup)

describe.each(PROGRAMS.map((p) => [programLabel(p), p] as const))('%s', (_label, program) => {
  it.each(Object.entries(PAGES))('opens %s', (_name, PageUnderTest) => {
    const data = emptyState()
    data.settings.program = program
    data.settings.startDate = addDays(todayISO(), -8)
    useStore.setState((s) => ({ ...s, data }))
    render(
      <MemoryRouter>
        <PageUnderTest />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe('')
  })
})

describe('INSANITY MAX:30 and INSANITY on single screens (E52)', () => {
  const open = (
    PageUnderTest: () => React.ReactNode,
    change: (data: ReturnType<typeof emptyState>) => void,
  ) => {
    const data = emptyState()
    data.settings.program = { suite: 'insanity-max-30', variant: 'standard' }
    change(data)
    useStore.setState((s) => ({ ...s, data }))
    render(
      <MemoryRouter>
        <PageUnderTest />
      </MemoryRouter>,
    )
  }

  it('"Not yet" takes a played extra off the day, its time keeps it there', () => {
    const played = {
      programDayId: 'd006',
      completion: 'not-yet' as const,
      exerciseDone: { a: true },
    }
    const restDay = (session: typeof played & { maxOut?: number }) =>
      open(TodayPage, (data) => {
        data.settings.startDate = addDays(todayISO(), -5)
        data.workoutLogs['m30-pulse'] = { sessions: [session] }
      })
    restDay(played)
    expect(screen.queryByRole('button', { name: '+ Pulse' })).not.toBeNull()
    cleanup()
    restDay({ ...played, maxOut: 300 })
    expect(screen.queryByRole('button', { name: '+ Pulse' })).toBeNull()
  })

  it('without a running program the strength page offers a start, not an explanation', () => {
    open(StrengthProgressPage, () => {})
    expect(screen.queryByText(/no reps or weights/)).toBeNull()
  })

  it('body trends keep the phase window in the week between two phases', () => {
    open(BodyTrendsPage, (data) => {
      data.settings.program = { suite: 'insanity', variant: 'standard' }
      data.settings.startDate = addDays(todayISO(), -30)
      data.bodyLog = [
        { date: addDays(todayISO(), -20), weight: kg(80) },
        { date: addDays(todayISO(), -10), weight: kg(79) },
      ]
    })
    expect(screen.queryByRole('button', { name: 'This phase' })).not.toBeNull()
  })
})
