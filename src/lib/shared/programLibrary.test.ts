import { describe, expect, it } from 'vitest'
import {
  getTemplate,
  getWorkout,
  hasWorkoutIn,
  loggableWorkoutsFor,
  phaseLabel,
  programLabel,
  workouts,
  workoutsFor,
  type ProgramRef,
} from './programData'
import {
  expandBlocks,
  LIBRARY,
  LIBRARY_FILES,
  LIBRARY_SUITES,
  type LibrarySuite,
} from './programLibrary'
import { appStateSchema, emptyState } from './schema'

const ref = (suite: LibrarySuite): ProgramRef => ({ suite, variant: 'standard' })

describe('expandBlocks (E43)', () => {
  it('turns a circuit into rows and plays it round by round', () => {
    const { exercises, focusOrder } = expandBlocks([
      { name: 'Block 1', rounds: 2, reps: [12, 10], moves: ['Chest Press', 'Push-Up|reps'] },
    ])
    expect(exercises).toMatchObject([
      { id: 'chest-press', rounds: 2, secondary: 'weight', block: 'Block 1', targets: [12, 10] },
      { id: 'push-up', rounds: 2, secondary: 'mod', block: 'Block 1' },
    ])
    expect(focusOrder).toEqual([
      ['chest-press', 0],
      ['push-up', 0],
      ['chest-press', 1],
      ['push-up', 1],
    ])
  })

  it('finishes every set of a move first when the block is straight sets', () => {
    const { focusOrder } = expandBlocks([
      { name: 'Sets', rounds: 2, straight: true, moves: ['Row', 'Curl'] },
    ])
    expect(focusOrder.map(([id]) => id)).toEqual(['row', 'row', 'curl', 'curl'])
  })

  it('puts the sets of a "last" move into the last rounds (E52)', () => {
    const { exercises, focusOrder } = expandBlocks([
      {
        name: 'Circuit',
        rounds: 3,
        reps: [15, 12, 8],
        moves: ['Row|2', 'Deadlift|1|last', 'Curl'],
      },
    ])
    expect(exercises.map((e) => [e.id, e.rounds, e.targets])).toEqual([
      ['row', 2, [15, 12]],
      ['deadlift', 1, [8]],
      ['curl', 3, [15, 12, 8]],
    ])
    expect(exercises.map((e) => e.firstRound)).toEqual([undefined, 3, undefined])
    expect(focusOrder.map(([id, r]) => `${id}${r}`)).toEqual([
      'row0',
      'curl0',
      'row1',
      'curl1',
      'deadlift0',
      'curl2',
    ])
  })

  it('lets one move of a superset have fewer sets', () => {
    const { exercises, focusOrder } = expandBlocks([
      { name: 'Super Set', rounds: 3, reps: [15, 12, 8], moves: ['Fly|2', 'Press'] },
    ])
    expect(exercises.map((e) => [e.id, e.rounds, e.targets])).toEqual([
      ['fly', 2, [15, 12]],
      ['press', 3, [15, 12, 8]],
    ])
    expect(focusOrder.map(([id, r]) => `${id}${r}`)).toEqual([
      'fly0',
      'press0',
      'fly1',
      'press1',
      'press2',
    ])
  })

  it('logs holds in seconds and keeps a repeated move apart', () => {
    const { exercises } = expandBlocks([
      { name: 'A', rounds: 1, reps: [10], moves: ['Curl', 'Plank|sec'] },
      { name: 'B', rounds: 1, moves: ['Curl'] },
    ])
    expect(exercises.map((e) => [e.id, e.name, e.secondary, e.targets])).toEqual([
      ['curl', 'Curl', 'weight', [10]],
      ['plank-sec', 'Plank (sec)', undefined, undefined],
      ['curl-2', 'Curl (2)', 'weight', undefined],
    ])
  })
})

describe.each(LIBRARY_SUITES)('%s data (E43)', (suite) => {
  const file = LIBRARY_FILES[suite]
  const program = LIBRARY[suite]

  it('is filed under its own id and has unique workout keys across every program', () => {
    expect(file.id).toBe(suite)
    for (const w of file.workouts) {
      expect(
        workouts.filter((x) => x.key === w.key),
        w.key,
      ).toHaveLength(1)
    }
  })

  it('schedules exactly its required workouts, in full weeks', () => {
    const calendars = [program.template, ...(program.long ? [program.long.template] : [])]
    const scheduled = new Set(calendars.flat().flatMap((d) => d.workouts))
    for (const key of scheduled) expect(hasWorkoutIn(suite, key), key).toBe(true)
    for (const w of file.workouts) {
      expect(scheduled.has(w.key), `${w.key} (${w.style})`).toBe(w.style !== 'bonus')
    }
    file.weeks.forEach((week, i) => {
      if (i < file.weeks.length - 1) expect(week.days, `week ${i + 1}`).toHaveLength(7)
      // a recovery week can stand between two phases
      if (week.recovery !== true || week.phase !== undefined) {
        expect(week.phase !== undefined, `week ${i + 1}`).toBe(program.phases.length > 0)
      }
    })
    for (const key of program.restOptions) expect(scheduled.has(key), key).toBe(true)
    expect(program.template.map((d) => d.day)).toEqual(program.template.map((_, i) => i + 1))
  })

  it('gives every strength workout loggable rows that focus mode plays once per set', () => {
    for (const w of program.workouts) {
      expect(w.exercises !== undefined, w.key).toBe(w.style === 'strength')
      const exercises = w.exercises ?? []
      expect(new Set(exercises.map((e) => e.id)).size, w.key).toBe(exercises.length)
      for (const e of exercises) {
        expect(e.rounds, `${w.key}/${e.id}`).toBeGreaterThanOrEqual(1)
        expect(e.rounds, `${w.key}/${e.id}`).toBeLessThanOrEqual(10)
        if (e.targets !== undefined) expect(e.targets, `${w.key}/${e.id}`).toHaveLength(e.rounds)
      }
      const sets = exercises.reduce((n, e) => n + e.rounds, 0)
      expect(new Set((w.focusOrder ?? []).map(String)).size, w.key).toBe(sets)
      expect(w.focusOrder ?? [], w.key).toHaveLength(sets)
    }
  })

  it.runIf(file.rolling)(
    'uses one name for one kind of move, so "last time" compares like with like',
    () => {
      const kinds = new Map<string, Set<string>>()
      for (const e of program.workouts.flatMap((w) => w.exercises ?? [])) {
        const id = e.id.replace(/-\d+$/, '')
        kinds.set(id, (kinds.get(id) ?? new Set()).add(e.secondary ?? 'single'))
      }
      expect([...kinds].filter(([, k]) => k.size > 1).map(([id]) => id)).toEqual([])
    },
  )

  it('can be stored as the running program', () => {
    const state = emptyState()
    state.settings.program = ref(suite)
    expect(appStateSchema.safeParse(state).success).toBe(true)
  })
})

describe('library calendars (E43, golden master vs the official calendars)', () => {
  const week = (suite: LibrarySuite, n: number) =>
    getTemplate(ref(suite))
      .filter((d) => d.week === n)
      .map((d) => d.workouts.map((k) => getWorkout(k).name).join(' + '))

  it.each([
    ['p90x3', 90],
    ['p90x2', 84],
    ['body-beast', 84],
    ['max-built', 63],
    ['ten-max-built', 28],
    ['liift4', 56],
    ['liift-more', 28],
    ['speed-train', 56],
    ['the-work', 42],
    ['insanity', 63],
    ['insanity-max-30', 56],
    ['insanity-unhinged', 50],
    ['dig-in', 30],
    ['performance-academy', 28],
  ] as const)('%s runs %i days', (suite, days) => {
    expect(getTemplate(ref(suite))).toHaveLength(days)
  })

  it('P90X3 Classic: weeks 1, 10 and the six-day week 13', () => {
    expect(week('p90x3', 1)).toEqual([
      'Total Synergistics',
      'Agility X',
      'X3 Yoga',
      'The Challenge',
      'CVX',
      'The Warrior',
      'Rest',
    ])
    expect(week('p90x3', 10)).toEqual([
      'Decelerator',
      'MMX',
      'Eccentric Upper',
      'Triometrics',
      'Pilates X',
      'Eccentric Lower',
      'Rest',
    ])
    expect(week('p90x3', 13)).toEqual([
      'Isometrix',
      'Accelerator',
      'Pilates X',
      'X3 Yoga',
      'Dynamix',
      'Rest',
    ])
    const recovery = getTemplate(ref('p90x3')).filter((d) => d.recovery)
    expect([...new Set(recovery.map((d) => d.week))]).toEqual([4, 8]) // week 13 is "Victory Week"
    expect(LIBRARY.p90x3.restOptions).toEqual(['x3-dynamix']) // "Rest or Dynamix"
  })

  it('P90X2: four weeks per phase', () => {
    expect(getTemplate(ref('p90x2')).map((d) => d.phase)).toEqual(
      Array.from({ length: 84 }, (_, i) => Math.floor(i / 28) + 1),
    )
    expect(week('p90x2', 5)).toEqual([
      'Chest + Back + Balance + X2 Ab Ripper',
      'X2 Plyocide',
      'Rest',
      'X2 Shoulders + Arms + X2 Ab Ripper',
      'X2 Yoga',
      'Base + Back + X2 Ab Ripper',
      'Rest',
    ])
  })

  it('Body Beast HUGE: the rest day moves through the weeks', () => {
    const rests = getTemplate(ref('body-beast'))
      .filter((d) => d.workouts[0] === 'rest-day')
      .map((d) => d.day)
    expect(rests).toEqual([6, 11, 16, 27, 33, 39, 45, 51, 57, 63, 68, 74, 81])
  })

  it('LIIFT MORE Super Block: five days a week, then the UP Week', () => {
    expect(week('liift-more', 1)).toEqual([
      'W1D1 Chest: LIFT/HIIT',
      'W1D2 Legs: LIFT',
      'W1D3 Back: LIFT/HIIT',
      'W1D4 More Legs: LIFT',
      'W1D5 Shoulders & Arms: LIFT/HIIT',
      'Rest',
      'Rest',
    ])
    expect(week('liift-more', 4).filter((name) => name !== 'Rest')).toEqual([
      'MORE Upper: LIFT',
      'MORE Lower: LIFT',
    ])
  })

  it('6 Weeks of THE WORK: rest on day 3, Range & Repair on day 7', () => {
    for (let n = 1; n <= 6; n++) {
      expect(week('the-work', n)[2]).toBe('Rest')
      expect(week('the-work', n)[6]).toContain('Range & Repair')
    }
  })

  it('MAX BUILT: five lifting days, rest on days 4 and 7', () => {
    expect(week('max-built', 7)).toEqual([
      'Chest 3',
      'Arms 3',
      'Back 3',
      'Rest',
      'Shoulders 3',
      'Legs & Glutes 3',
      'Rest',
    ])
  })
})

describe('INSANITY: Unhinged has two official calendars (E47)', () => {
  const long: ProgramRef = { suite: 'insanity-unhinged', variant: 'long' }
  const weekOf = (program: ProgramRef, n: number) =>
    getTemplate(program)
      .filter((d) => d.week === n)
      .map((d) => d.workouts.map((k) => getWorkout(k).name).join(' + '))
  const training = (n: number) => [
    `Upper Body Power ${n}`,
    `Metabolic Conditioning ${n}`,
    `Engine Work ${n}`,
    `Overdrive ${n}`,
    `Upper Body Strength ${n}`,
    `Competition Day ${n}`,
  ]
  const primers = [
    'Primer: Push + Pull',
    'Primer: Power',
    'Primer: Endurance',
    'Primer: Heavy Strength',
    'Primer: Bodyweight Challenge',
    'Primer: LIIT',
  ]

  it('50 days: one new set a week, a Primer Week in week 4, Game Day on day 50', () => {
    const program = ref('insanity-unhinged')
    const numbers = [1, 2, 3, 0, 4, 5, 6]
    const recovery = [1, 2, 1, 2, 1, 2, 1]
    numbers.forEach((n, i) => {
      const expected = [...(n === 0 ? primers : training(n)), `Recovery ${recovery[i]}`]
      expect(weekOf(program, i + 1), `week ${i + 1}`).toEqual(expected)
    })
    expect(weekOf(program, 8)).toEqual(['Game Day'])
    expect(getTemplate(program).every((d) => d.phase === null)).toBe(true)
    expect([...new Set(getTemplate(program).flatMap((d) => (d.recovery ? d.week : [])))]).toEqual([
      4,
    ])
  })

  it('100 days: every set twice in three phases, Primer Weeks 5 and 10, Game Day on day 100', () => {
    const numbers = [1, 1, 2, 2, 0, 3, 3, 4, 4, 0, 5, 5, 6, 6]
    const recovery = [1, 1, 2, 2, 1, 1, 1, 2, 2, 2, 1, 1, 2, 2]
    numbers.forEach((n, i) => {
      const expected = [...(n === 0 ? primers : training(n)), `Recovery ${recovery[i]}`]
      expect(weekOf(long, i + 1), `week ${i + 1}`).toEqual(expected)
    })
    expect(weekOf(long, 15)).toEqual(['Primer: LIIT', 'Game Day'])
    const template = getTemplate(long)
    expect(template).toHaveLength(100)
    expect(template.map((d) => d.day)).toEqual(template.map((_, i) => i + 1))
    expect(template.filter((d) => d.phase === 1)).toHaveLength(35)
    expect(template.filter((d) => d.phase === 2)).toHaveLength(35)
    expect(template.filter((d) => d.phase === 3)).toHaveLength(30)
  })

  it('names, labels and stores the long calendar as its own variant', () => {
    expect(programLabel(ref('insanity-unhinged'))).toBe('INSANITY: Unhinged')
    expect(programLabel(long)).toBe('INSANITY: Unhinged, 100 days')
    expect(phaseLabel(long, 2)).toBe('Phase 2')
    const state = emptyState()
    state.settings.program = long
    expect(appStateSchema.safeParse(state).success).toBe(true)
    const wrong = {
      ...state,
      settings: { ...state.settings, program: { suite: 'liift4', variant: 'long' } },
    }
    expect(appStateSchema.safeParse(wrong).success).toBe(false)
  })
})

describe('INSANITY, INSANITY MAX:30 and DIG IN (E52, golden master vs the official calendars)', () => {
  const weeksOf = (program: ProgramRef) => {
    const weeks: string[][] = []
    for (const d of getTemplate(program)) {
      const names = d.workouts.map((k) => getWorkout(k).name).join(' + ')
      ;(weeks[d.week - 1] ??= []).push(names)
    }
    return weeks
  }

  it('INSANITY: two months around a Recovery Week, five Fit Tests', () => {
    const program = ref('insanity')
    const weeks = weeksOf(program)
    expect(weeks[0]).toEqual([
      'Fit Test',
      'Plyometric Cardio Circuit',
      'Cardio Power & Resistance',
      'Cardio Recovery',
      'Pure Cardio',
      'Plyometric Cardio Circuit',
      'Rest',
    ])
    expect(weeks[3]).toEqual([
      'Pure Cardio + Cardio Abs',
      'Cardio Power & Resistance',
      'Plyometric Cardio Circuit',
      'Cardio Recovery',
      'Pure Cardio + Cardio Abs',
      'Plyometric Cardio Circuit',
      'Rest',
    ])
    expect(weeks[4]).toEqual([...Array<string>(6).fill('Core Cardio & Balance'), 'Rest'])
    expect(weeks[8]).toEqual([
      'Max Interval Plyo',
      'Max Cardio Conditioning + Cardio Abs',
      'Max Interval Circuit',
      'Core Cardio & Balance',
      'Max Interval Plyo',
      'Max Cardio Conditioning + Cardio Abs',
      'Fit Test',
    ])
    const template = getTemplate(program)
    const fitTests = template.filter((d) => d.workouts.includes('ins-fit-test')).map((d) => d.day)
    expect(fitTests).toEqual([1, 15, 36, 50, 63])
    expect([...new Set(template.filter((d) => d.recovery).map((d) => d.week))]).toEqual([5])
    const phaseOf = (week: number) => template.find((d) => d.week === week)?.phase
    expect([4, 5, 6].map(phaseOf)).toEqual([1, null, 2]) // the Recovery Week stands between
    expect(phaseLabel(program, 2)).toBe('Month 2')
  })

  it('the INSANITY Fit Test logs its eight moves, one round of reps each', () => {
    const moves = getWorkout('ins-fit-test').exercises ?? []
    expect(moves.map((e) => e.name)).toEqual([
      'Switch Kick',
      'Power Jack',
      'Power Knee',
      'Power Jump',
      'Globe Jump',
      'Suicide Jump',
      'Push-Up Jack',
      'Low Plank Oblique',
    ])
    expect(moves.every((e) => e.rounds === 1 && e.secondary === 'mod')).toBe(true)
  })

  it('MAX:30: five days a week, Pulse as the choice of the rest day', () => {
    const weeks = weeksOf(ref('insanity-max-30'))
    const month1 = (strength: string) => [
      'Cardio Challenge',
      strength,
      'Sweat Intervals',
      strength,
      'Friday Fight: Round 1',
      'Rest',
      'Rest',
    ]
    const month2 = [
      'Max Out Cardio',
      'Max Out Power',
      'Max Out Sweat',
      'Max Out Strength',
      'Friday Fight: Round 2',
    ]
    expect(weeks.slice(0, 4)).toEqual([
      month1('Tabata Power'),
      month1('Tabata Power'),
      month1('Tabata Strength'),
      month1('Tabata Strength'),
    ])
    expect(weeks.slice(4, 7)).toEqual(Array(3).fill([...month2, 'Rest', 'Rest']))
    expect(weeks[7]).toEqual([...month2, 'Cardio Challenge', 'Rest'])
    expect(LIBRARY['insanity-max-30'].restOptions).toEqual(['m30-pulse'])
  })

  it('MAX:30 Ab Maximizer: the same days plus abs, Pulse every Saturday', () => {
    const program: ProgramRef = { suite: 'insanity-max-30', variant: 'long' }
    expect(programLabel(program)).toBe('INSANITY MAX:30, Ab Maximizer')
    const weeks = weeksOf(program)
    // the abs of Monday, Wednesday and Saturday
    const abs = weeks.map((w) => [w[0], w[2], w[5]].map((names) => names.split(' + ')[1] ?? null))
    const block = [
      [null, null, null],
      ['Ab Attack:10', 'Ab Attack:10', 'Ab Attack:10'],
      ['Max Out Abs', '360° Abs', 'Ab Attack:10'],
    ]
    expect(abs).toEqual([
      ...block,
      ['360° Abs', 'Max Out Abs', 'Ab Attack:10'],
      ...block,
      ['360° Abs', 'Max Out Abs', null],
    ])
    expect(weeks.map((w) => w[5].split(' + ')[0])).toEqual([
      ...Array<string>(7).fill('Pulse'),
      'Cardio Challenge',
    ])
    const main = weeksOf(ref('insanity-max-30'))
    expect(weeks.map((w) => w.slice(0, 5).map((names) => names.split(' + ')[0]))).toEqual(
      main.map((w) => w.slice(0, 5)),
    )
  })

  it('every MAX:30 workout asks for a Max Out time, no other program does', () => {
    expect(workouts.filter((w) => w.maxOut).map((w) => w.key)).toEqual(
      LIBRARY_FILES['insanity-max-30'].workouts.map((w) => w.key),
    )
  })

  it('DIG IN: three phases of ten days, so a phase can change inside a week', () => {
    const program = ref('dig-in')
    const template = getTemplate(program)
    expect(template.map((d) => d.phase)).toEqual(
      Array.from({ length: 30 }, (_, i) => Math.floor(i / 10) + 1),
    )
    const names = template.map((d) => d.workouts.map((k) => getWorkout(k).name).join(' + '))
    const four = (n: number) => [
      `Chest ${n}`,
      `Arms & Legs ${n}`,
      `Back ${n}`,
      `Legs & Glutes ${n}`,
    ]
    const ten = (n: number) => [...four(n), ...four(n)]
    expect(names).toEqual([
      ...ten(1),
      'The Dig',
      'Rest',
      ...ten(2),
      'The Dig',
      'Rest',
      ...ten(3),
      'Rest',
      'The Dig',
    ])
    expect(phaseLabel(program, 3)).toBe('Built Different')
  })
})

describe('Performance Academy (E53)', () => {
  it('repeats its six workouts for four weeks, in the order of the series, then a rest day', () => {
    const template = getTemplate(ref('performance-academy'))
    const week = [
      'Full Body Strength 1',
      'Speed & Power 1',
      'Momentum & Control 1',
      'Full Body Strength 2',
      'Speed & Power 2',
      'Momentum & Control 2',
      'Rest',
    ]
    expect(template.map((d) => d.workouts.map((k) => getWorkout(k).name).join(' + '))).toEqual([
      ...week,
      ...week,
      ...week,
      ...week,
    ])
  })
})

describe('library programs in the program API (E43)', () => {
  it('labels programs and phases by their own names', () => {
    expect(programLabel(ref('liift4'))).toBe('LIIFT4')
    expect(phaseLabel(ref('liift4'), 2)).toBe('Shred It')
    expect(phaseLabel(ref('speed-train'), null)).toBeNull()
    expect(phaseLabel({ suite: 'p90x', variant: 'lean' }, 2)).toBe('Phase 2')
  })

  it('scopes workouts to the program', () => {
    expect(hasWorkoutIn('liift4', 'l4-w1d1')).toBe(true)
    expect(hasWorkoutIn('p90x', 'l4-w1d1')).toBe(false)
    expect(workoutsFor('max-built').some((w) => w.key === 'chest-back')).toBe(false)
    expect(loggableWorkoutsFor('max-built')).toHaveLength(15)
  })
})
