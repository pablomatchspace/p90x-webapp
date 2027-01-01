import { describe, expect, it } from 'vitest'
import { bodyFraction, emptyState, kg, meters } from '@/lib/shared'
import {
  applySnapshot,
  buildArchivedRound,
  currentWeighIns,
  defaultRoundLabel,
  latestStartStats,
  roundOfWeighIn,
} from './archive'

/**
 * Round-archive invariants (E28 US-143), extracted from the application
 * layer: the archive freezes raw inputs + the round-scoped SETUP snapshot so
 * reports recompute history exactly, whatever later Settings changes do.
 */

function liveDoc() {
  const doc = emptyState()
  doc.settings.startDate = '2026-01-05'
  doc.settings.program = { suite: 'p90x', variant: 'lean' }
  doc.settings.age = 40
  doc.settings.height = meters(1.8)
  doc.settings.startWeight = kg(82)
  doc.bodyLog.push(
    {
      date: '2026-01-06',
      weight: kg(81),
      bodyFat: null,
      water: null,
      bone: null,
      zoneMinutes: null,
    },
    {
      date: '2026-01-07',
      weight: null,
      bodyFat: bodyFraction(0.2),
      water: null,
      bone: null,
      zoneMinutes: null,
    },
  )
  return doc
}

describe('defaultRoundLabel', () => {
  it('numbers from the existing archive size', () => {
    expect(defaultRoundLabel(0)).toBe('Round 1')
    expect(defaultRoundLabel(2)).toBe('Round 3')
  })
})

describe('buildArchivedRound', () => {
  it('freezes program, ops, logs and the SETUP snapshot', () => {
    const doc = liveDoc()
    const round = buildArchivedRound(doc, {
      id: 'r1',
      archivedAt: '2026-04-05T00:00:00.000Z',
      label: 'Round 1',
    })
    expect(round).toMatchObject({
      id: 'r1',
      label: 'Round 1',
      program: { suite: 'p90x', variant: 'lean' },
      startDate: '2026-01-05',
    })
    expect('bodyLog' in round).toBe(false) // E46: one log for every program
    expect(round.snapshot).toMatchObject({ age: 40, height: 1.8, startWeight: 82 })
  })
})

describe('latestStartStats', () => {
  it('picks the latest weigh-in independently per stat', () => {
    expect(latestStartStats(liveDoc().bodyLog, '2026-01-05')).toEqual({
      startWeight: kg(81),
      startBodyFat: bodyFraction(0.2),
    })
  })

  it('reports nothing from an empty log', () => {
    expect(latestStartStats([], '2026-01-05')).toEqual({})
  })

  it('never takes a weigh-in of an older program, not even for one of the two', () => {
    const { bodyLog } = liveDoc()
    expect(latestStartStats(bodyLog, '2026-06-01')).toEqual({})
    expect(latestStartStats(bodyLog, '2026-01-07')).toEqual({ startBodyFat: bodyFraction(0.2) })
  })
})

describe('whose weigh-in is it? (one body log for every program, E46)', () => {
  const round = (id: string, startDate: string, archivedAt: string) => ({
    ...buildArchivedRound(liveDoc(), { id, archivedAt: `${archivedAt}T12:00:00Z`, label: id }),
    startDate,
  })
  const spring = round('spring', '2026-01-05', '2026-04-05')
  const summer = round('summer', '2026-06-01', '2026-07-26')
  const entry = (date: string) => ({ ...liveDoc().bodyLog[0], date })

  it('the current ones are those after the last round was archived, and those of the running one', () => {
    const log = ['2026-01-06', '2026-04-05', '2026-07-26', '2026-08-02'].map(entry)
    const dates = (archived: (typeof spring)[], live: string | null = null) =>
      currentWeighIns(log, archived, live).map((e) => e.date)
    expect(dates([])).toEqual(log.map((e) => e.date))
    expect(dates([spring])).toEqual(['2026-07-26', '2026-08-02']) // its last day was Apr 5
    expect(dates([summer, spring])).toEqual(['2026-08-02'])
    expect(dates([summer, spring], '2026-09-07')).toEqual(['2026-08-02'])
    expect(dates([summer, spring], '2026-07-26')).toEqual(['2026-07-26', '2026-08-02'])
  })

  it('an older one belongs to the round that ran, or was about to start', () => {
    const of = (date: string, live: string | null = '2026-09-07') =>
      roundOfWeighIn(date, [spring, summer], live)?.id ?? null
    expect(of('2026-01-04')).toBe('spring')
    expect(of('2026-04-05')).toBe('spring') // the last day still counts
    expect(of('2026-05-31')).toBe('summer')
    expect(of('2026-07-01')).toBe('summer')
    expect(of('2026-08-15')).toBeNull()
    expect(of('2026-09-10')).toBeNull()
    expect(of('2026-08-15', null)).toBeNull()
  })

  it('the day one round ends and the next one starts belongs to the new one', () => {
    const next = round('next', '2026-04-05', '2026-05-30')
    expect(roundOfWeighIn('2026-04-05', [spring], '2026-04-05')).toBeNull()
    expect(roundOfWeighIn('2026-04-05', [spring, next], null)?.id).toBe('next')
    expect(roundOfWeighIn('2026-04-04', [spring], '2026-04-05')?.id).toBe('spring')
  })

  it('a restored round owns its days around a shorter one in the middle', () => {
    const of = (date: string, live: string | null) =>
      roundOfWeighIn(date, live === null ? [summer, longer] : [summer], live)?.id ?? null
    const longer = round('longer', '2026-05-04', '2026-08-30')
    expect(of('2026-05-20', '2026-05-04')).toBeNull()
    expect(of('2026-07-01', '2026-05-04')).toBe('summer')
    expect(of('2026-08-10', '2026-05-04')).toBeNull()
    expect(of('2026-05-20', null)).toBe('longer') // archived once more
    expect(of('2026-07-01', null)).toBe('summer')
  })
})

describe('applySnapshot', () => {
  it('keeps a height and an age that were entered after the round was archived', () => {
    const settings = { ...emptyState().settings, height: meters(1.8), age: 40 }
    const round = buildArchivedRound(
      { ...liveDoc(), settings: { ...liveDoc().settings, height: null, age: null } },
      { id: 'r1', archivedAt: 't', label: 'L' },
    )
    applySnapshot(settings, round)
    expect(settings).toMatchObject({ height: 1.8, age: 40, startWeight: 82 })
  })

  it('writes the archived SETUP inputs back to settings', () => {
    const doc = liveDoc()
    const round = buildArchivedRound(doc, { id: 'r1', archivedAt: 't', label: 'L' })
    const settings = emptyState().settings
    applySnapshot(settings, round)
    expect(settings).toMatchObject({
      program: { suite: 'p90x', variant: 'lean' },
      startDate: '2026-01-05',
      age: 40,
      height: 1.8,
      startWeight: 82,
    })
  })
})
