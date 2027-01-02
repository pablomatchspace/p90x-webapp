// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  addDays,
  emptyState,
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
