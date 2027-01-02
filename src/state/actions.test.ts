// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { emptyState } from '@/lib/shared'
import {
  addScheduleOp,
  completeRound,
  deleteBodyEntry,
  deleteRound,
  renameRound,
  restoreRound,
  revertScheduleOp,
  setCompletionStatus,
  setNotes,
  setRoundValue,
  setExerciseDone,
  setFeatureEnabled,
  setMaxOutTime,
  setSessionAnnotation,
  setSessionNotes,
  setStartDate,
  setWorkoutCompleted,
  setNextProgram,
  startProgram,
  updateLimits,
  updatePlayerSettings,
  updateScoring,
  updateSettings,
  updateTargets,
  loadWorkoutLinks,
  updateWorkoutLink,
  upsertBodyEntry,
} from '@/state/actions'
import { useStore } from '@/state/store'
import { bodyFraction, kg, meters } from '@/lib/shared'

beforeEach(() => {
  useStore.setState((s) => ({ ...s, data: emptyState() }))
})

describe('quick-log actions', () => {
  it('creates a session on first log and updates it on repeat', () => {
    setCompletionStatus('plyometrics', 'd002', 'yes')
    let sessions = useStore.getState().data.workoutLogs['plyometrics'].sessions
    expect(sessions).toHaveLength(1)
    expect(sessions[0]).toMatchObject({ programDayId: 'd002', completion: 'yes' })
    expect(sessions[0].loggedAt).toBeTruthy()

    setCompletionStatus('plyometrics', 'd002', 'no')
    sessions = useStore.getState().data.workoutLogs['plyometrics'].sessions
    expect(sessions).toHaveLength(1)
    expect(sessions[0].completion).toBe('no')
  })

  it('keeps sessions on different program days separate', () => {
    setCompletionStatus('plyometrics', 'd002', 'yes')
    setCompletionStatus('plyometrics', 'd009', 'yes')
    expect(useStore.getState().data.workoutLogs['plyometrics'].sessions).toHaveLength(2)
  })

  it('sets and clears the strength completed override', () => {
    setWorkoutCompleted('chest-back', 'd001', true)
    expect(useStore.getState().data.workoutLogs['chest-back'].sessions[0].completed).toBe(true)
    setWorkoutCompleted('chest-back', 'd001', undefined)
    expect(useStore.getState().data.workoutLogs['chest-back']).toBeUndefined()
  })
})

describe('round entry actions', () => {
  const entry = () =>
    useStore.getState().data.workoutLogs['chest-back'].sessions[0].entries?.['standard-push-ups']

  it('creates the entry with the catalog round count and sets the value', () => {
    setRoundValue('chest-back', 'd001', 'standard-push-ups', 1, 'reps', 15)
    expect(entry()).toEqual({
      rounds: [
        { reps: null, assist: null },
        { reps: 15, assist: null },
      ],
    })
  })

  it('removes the entry again once every value is cleared', () => {
    setRoundValue('chest-back', 'd001', 'standard-push-ups', 0, 'reps', 22)
    setRoundValue('chest-back', 'd001', 'standard-push-ups', 0, 'assist', 4)
    setRoundValue('chest-back', 'd001', 'standard-push-ups', 0, 'reps', null)
    expect(entry()?.rounds[0]).toEqual({ reps: null, assist: 4 })
    setRoundValue('chest-back', 'd001', 'standard-push-ups', 0, 'assist', null)
    expect(useStore.getState().data.workoutLogs['chest-back']).toBeUndefined()
  })

  it('removes the session object and workout log entirely when all data is cleared', () => {
    setRoundValue('chest-back', 'd001', 'standard-push-ups', 0, 'reps', 10)
    expect(useStore.getState().data.workoutLogs['chest-back'].sessions).toHaveLength(1)

    setRoundValue('chest-back', 'd001', 'standard-push-ups', 0, 'reps', null)
    expect(useStore.getState().data.workoutLogs['chest-back']).toBeUndefined()
  })

  it('ignores out-of-range rounds and unknown exercises without leaving residue', () => {
    setRoundValue('chest-back', 'd001', 'standard-push-ups', 5, 'reps', 10)
    setRoundValue('chest-back', 'd001', 'no-such-exercise', 0, 'reps', 10)
    expect(useStore.getState().data.workoutLogs['chest-back']).toBeUndefined()
  })

  it('stores annotation and notes on the session', () => {
    setSessionAnnotation('chest-back', 'd008', '2 with chestweight')
    setSessionNotes('chest-back', 'd008', 'felt strong')
    const session = useStore.getState().data.workoutLogs['chest-back'].sessions[0]
    expect(session.annotation).toBe('2 with chestweight')
    expect(session.notes).toBe('felt strong')
  })
})

describe('Max Out time (E52)', () => {
  const session = () => useStore.getState().data.workoutLogs['m30-tabata-power']?.sessions[0]

  it('is stored in whole seconds and goes away when cleared', () => {
    setMaxOutTime('m30-tabata-power', 'd002', 754.4)
    expect(session()).toMatchObject({ programDayId: 'd002', maxOut: 754 })
    expect(session()?.loggedAt).toBeTruthy()
    setMaxOutTime('m30-tabata-power', 'd002', null)
    expect(session()).toBeUndefined()
  })

  it('zero is no time, and the completion mark stays', () => {
    setCompletionStatus('m30-tabata-power', 'd002', 'yes')
    setMaxOutTime('m30-tabata-power', 'd002', 0)
    expect(session()).toMatchObject({ completion: 'yes' })
    expect(session()).not.toHaveProperty('maxOut')
  })
})

describe('body log actions', () => {
  it('creates entries lazily, updates them in place, and keeps dates sorted', () => {
    upsertBodyEntry('2026-01-07', { weight: kg(81.9) })
    upsertBodyEntry('2026-01-06', { weight: kg(82) })
    upsertBodyEntry('2026-01-07', { bodyFat: bodyFraction(0.219) })
    const log = useStore.getState().data.bodyLog
    expect(log.map((e) => e.date)).toEqual(['2026-01-06', '2026-01-07'])
    expect(log[1]).toMatchObject({ weight: 81.9, bodyFat: bodyFraction(0.219) })
  })

  it('removes the entry once every field is cleared', () => {
    upsertBodyEntry('2026-01-06', { weight: kg(82), water: bodyFraction(0.55) })
    upsertBodyEntry('2026-01-06', { weight: null })
    expect(useStore.getState().data.bodyLog).toHaveLength(1)
    upsertBodyEntry('2026-01-06', { water: null })
    expect(useStore.getState().data.bodyLog).toHaveLength(0)
  })

  it('deletes by date and ignores unknown dates or malformed input', () => {
    upsertBodyEntry('2026-01-06', { weight: kg(82) })
    upsertBodyEntry('not-a-date', { weight: kg(1) })
    deleteBodyEntry('2026-02-01')
    expect(useStore.getState().data.bodyLog).toHaveLength(1)
    deleteBodyEntry('2026-01-06')
    expect(useStore.getState().data.bodyLog).toHaveLength(0)
  })
})

describe('reschedule op actions', () => {
  it('appends ops and reverts them exactly once', () => {
    addScheduleOp({ id: 'op1', createdAt: 't', kind: 'skip', date: '2026-01-14' })
    expect(useStore.getState().data.scheduleOps).toHaveLength(1)

    revertScheduleOp('op1')
    const stamped = useStore.getState().data.scheduleOps[0].revertedAt
    expect(stamped).toBeTruthy()

    revertScheduleOp('op1') // idempotent — the audit timestamp is not rewritten
    expect(useStore.getState().data.scheduleOps[0].revertedAt).toBe(stamped)

    revertScheduleOp('unknown') // unknown id is a no-op
    expect(useStore.getState().data.scheduleOps).toHaveLength(1)
  })
})

describe('settings & notes actions', () => {
  it('stores free-form notes (US-071)', () => {
    setNotes('day 15 felt strong')
    expect(useStore.getState().data.notes).toBe('day 15 felt strong')
  })

  it('patches core settings and nested target/limit groups', () => {
    updateSettings({ startWeight: kg(80), units: 'imperial' })
    updateTargets({ bodyFat: bodyFraction(0.14) })
    updateLimits({ bmi: 27 })
    const s = useStore.getState().data.settings
    expect(s.startWeight).toBe(80)
    expect(s.units).toBe('imperial')
    expect(s.targets.bodyFat).toBe(0.14)
    expect(s.limits.bmi).toBe(27)
  })

  it('ignores non-positive scoring divisors but honours the on/off flag', () => {
    updateScoring({ penaltyDivisor: 0, chairFactor: -1, penaltyOn: false })
    const scoring = useStore.getState().data.settings.scoring
    expect(scoring.penaltyDivisor).toBe(2) // 0 rejected — would divide by zero
    expect(scoring.chairFactor).toBe(2) // -1 rejected
    expect(scoring.penaltyOn).toBe(false)
    updateScoring({ penaltyDivisor: 3 })
    expect(useStore.getState().data.settings.scoring.penaltyDivisor).toBe(3)
  })

  it('rejects a malformed start date but accepts a valid one', () => {
    setStartDate('nope')
    expect(useStore.getState().data.settings.startDate).toBeNull()
    setStartDate('2026-05-25')
    expect(useStore.getState().data.settings.startDate).toBe('2026-05-25')
  })
})

describe('player settings & per-exercise play log (E16)', () => {
  it('toggles the persisted auto-mark-done preference (Q17)', () => {
    expect(useStore.getState().data.settings.player.autoMarkDone).toBe(false)
    updatePlayerSettings({ autoMarkDone: true })
    expect(useStore.getState().data.settings.player.autoMarkDone).toBe(true)
    updatePlayerSettings({ autoMarkDone: false })
    expect(useStore.getState().data.settings.player.autoMarkDone).toBe(false)
  })

  it('coerces non-boolean autoMarkDone to a real boolean', () => {
    updatePlayerSettings({ autoMarkDone: 'truthy' as unknown as boolean })
    expect(useStore.getState().data.settings.player.autoMarkDone).toBe(true)
    updatePlayerSettings({ autoMarkDone: undefined })
    expect(useStore.getState().data.settings.player.autoMarkDone).toBe(true) // undefined = no-op
  })

  it('merges per-exercise done/skipped flags into the session (Q21c)', () => {
    setExerciseDone('plyometrics', 'd002', { 'jump-squats': true, 'hop-squats': false })
    const session = useStore.getState().data.workoutLogs['plyometrics'].sessions[0]
    expect(session.exerciseDone).toEqual({ 'jump-squats': true, 'hop-squats': false })
    expect(session.loggedAt).toBeTruthy()
  })

  it('merges successive patches in place (corrections on the summary checklist)', () => {
    setExerciseDone('plyometrics', 'd002', { 'jump-squats': true, 'hop-squats': false })
    setExerciseDone('plyometrics', 'd002', { 'hop-squats': true }) // corrected on the summary
    const session = useStore.getState().data.workoutLogs['plyometrics'].sessions[0]
    expect(session.exerciseDone).toEqual({ 'jump-squats': true, 'hop-squats': true })
    expect(useStore.getState().data.workoutLogs['plyometrics'].sessions).toHaveLength(1)
  })

  it('keeps per-day play logs separate', () => {
    setExerciseDone('plyometrics', 'd002', { 'jump-squats': true })
    setExerciseDone('plyometrics', 'd009', { 'jump-squats': false })
    const logs = useStore.getState().data.workoutLogs['plyometrics'].sessions
    expect(logs).toHaveLength(2)
    expect(logs[0].exerciseDone).toEqual({ 'jump-squats': true })
    expect(logs[1].exerciseDone).toEqual({ 'jump-squats': false })
  })
})

describe('startProgram (US-084)', () => {
  it('begins a program on a fresh document without importing anything', () => {
    startProgram('2026-01-05', { suite: 'p90x', variant: 'lean' })
    const { settings, workoutLogs, bodyLog } = useStore.getState().data
    expect(settings.startDate).toBe('2026-01-05')
    expect(settings.program).toEqual({ suite: 'p90x', variant: 'lean' })
    // the schedule derives from (program, startDate) alone — nothing else is seeded
    expect(workoutLogs).toEqual({})
    expect(bodyLog).toEqual([])
    expect(settings.scoring).toEqual(emptyState().settings.scoring)
  })

  it('refuses to overwrite an existing program', () => {
    startProgram('2026-01-05', { suite: 'p90x', variant: 'classic' })
    startProgram('2026-03-01', { suite: 'p90x', variant: 'lean' })
    const { settings } = useStore.getState().data
    expect(settings.startDate).toBe('2026-01-05')
    expect(settings.program).toEqual({ suite: 'p90x', variant: 'classic' })
  })

  it('ignores a malformed start date', () => {
    startProgram('05/01/2026', { suite: 'p90x', variant: 'classic' })
    expect(useStore.getState().data.settings.startDate).toBeNull()
  })
})

describe('loadWorkoutLinks (E45)', () => {
  const links = () => useStore.getState().data.settings.workoutLinks

  it('adds links for workouts of every program, whichever one is running', () => {
    expect(
      loadWorkoutLinks({
        'chest-back': { video: 'https://a.example/v', audio: 'https://a.example/a' },
        'x3-cvx': { video: 'https://a.example/x3' },
      }),
    ).toBe(2)
    expect(links()).toEqual({
      'chest-back': { video: 'https://a.example/v', audio: 'https://a.example/a' },
      'x3-cvx': { video: 'https://a.example/x3' },
    })
  })

  it('replaces what the file names and keeps every other link', () => {
    updateWorkoutLink('chest-back', 'video', 'https://mine.example/old')
    updateWorkoutLink('chest-back', 'audio', 'https://mine.example/keep')
    updateWorkoutLink('yoga-x', 'video', 'https://mine.example/yoga')
    loadWorkoutLinks({ 'chest-back': { video: 'https://a.example/new' } })
    expect(links()).toEqual({
      'chest-back': { video: 'https://a.example/new', audio: 'https://mine.example/keep' },
      'yoga-x': { video: 'https://mine.example/yoga' },
    })
  })

  it('ignores and does not count workouts the app does not know', () => {
    expect(loadWorkoutLinks({ 'no-such-workout': { video: 'https://a.example/v' } })).toBe(0)
    expect(links()).toEqual({})
  })
})

describe('updateWorkoutLink (E23)', () => {
  const links = () => useStore.getState().data.settings.workoutLinks

  it('stores trimmed video and audio links per workout', () => {
    updateWorkoutLink('plyometrics', 'video', '  https://example.com/plyo.mp4 ')
    updateWorkoutLink('plyometrics', 'audio', 'https://example.com/plyo.mp3')
    expect(links()['plyometrics']).toEqual({
      video: 'https://example.com/plyo.mp4',
      audio: 'https://example.com/plyo.mp3',
    })
  })

  it('replaces an existing link in place', () => {
    updateWorkoutLink('yoga-x', 'video', 'https://a.example/1')
    updateWorkoutLink('yoga-x', 'video', 'https://a.example/2')
    expect(links()['yoga-x']).toEqual({ video: 'https://a.example/2' })
  })

  it('clears one kind and drops the workout once both are gone', () => {
    updateWorkoutLink('kenpo-x', 'video', 'https://a.example/v')
    updateWorkoutLink('kenpo-x', 'audio', 'https://a.example/a')
    updateWorkoutLink('kenpo-x', 'video', null)
    expect(links()['kenpo-x']).toEqual({ audio: 'https://a.example/a' })
    updateWorkoutLink('kenpo-x', 'audio', null)
    expect(links()['kenpo-x']).toBeUndefined()
  })

  it('never stores a non-http(s) or malformed URL', () => {
    updateWorkoutLink('plyometrics', 'video', 'javascript:alert(1)')
    updateWorkoutLink('plyometrics', 'video', 'data:text/html,x')
    updateWorkoutLink('plyometrics', 'video', 'example.com/no-scheme')
    expect(links()).toEqual({})
  })

  it('ignores unknown workout keys', () => {
    updateWorkoutLink('nope', 'video', 'https://a.example/v')
    expect(links()).toEqual({})
  })
})

describe('the next program (E50 US-209)', () => {
  const next = {
    program: { suite: 'liift4', variant: 'standard' },
    startDate: '2026-04-13',
  } as const
  const planned = () => useStore.getState().data.settings.nextProgram

  it('is planned, changed and removed while another program runs', () => {
    startProgram('2026-01-05', { suite: 'p90x', variant: 'classic' })
    expect(planned()).toBeNull()
    setNextProgram(next)
    expect(planned()).toEqual(next)
    expect(useStore.getState().data.settings.startDate).toBe('2026-01-05')
    setNextProgram(null)
    expect(planned()).toBeNull()
  })

  it('survives finishing the running program and is used up by starting one', () => {
    startProgram('2026-01-05', { suite: 'p90x', variant: 'classic' })
    setNextProgram(next)
    completeRound()
    expect(planned()).toEqual(next)
    startProgram(next.startDate, next.program)
    expect(planned()).toBeNull()
  })

  it('stays when a start is refused, and ignores an impossible date', () => {
    startProgram('2026-01-05', { suite: 'p90x', variant: 'classic' })
    setNextProgram(next)
    startProgram('2026-02-01', { suite: 'p90x', variant: 'lean' }) // one is running already
    setNextProgram({ ...next, startDate: '2026-02-30' })
    expect(planned()).toEqual(next)
  })
})

describe('a round whose start date was cleared (E28)', () => {
  it('does not take another program on top', () => {
    startProgram('2026-01-05', { suite: 'liift4', variant: 'standard' })
    setRoundValue('l4-w1d1', 'd001', 'chest-press', 0, 'reps', 10)
    setStartDate(null)
    startProgram('2026-04-13', { suite: 'p90x', variant: 'classic' })
    expect(useStore.getState().data.settings.startDate).toBeNull()
    startProgram('2026-01-12', { suite: 'liift4', variant: 'standard' })
    expect(useStore.getState().data.settings.startDate).toBe('2026-01-12')
  })

  it('is not overwritten by restoring another one', () => {
    startProgram('2026-01-05', { suite: 'p90x', variant: 'classic' })
    completeRound()
    const [{ id }] = useStore.getState().data.archivedRounds
    startProgram('2026-04-13', { suite: 'liift4', variant: 'standard' })
    setRoundValue('l4-w1d1', 'd001', 'chest-press', 0, 'reps', 10)
    setStartDate(null)
    restoreRound(id)
    const { settings, workoutLogs, archivedRounds } = useStore.getState().data
    expect(settings.startDate).toBeNull()
    expect(Object.keys(workoutLogs)).toEqual(['l4-w1d1'])
    expect(archivedRounds).toHaveLength(1)
  })
})

describe('round lifecycle (E28 US-143)', () => {
  function liveRound() {
    startProgram('2026-01-05', { suite: 'p90x', variant: 'classic' })
    updateSettings({
      age: 40,
      height: meters(1.8),
      startWeight: kg(82),
      startBodyFat: bodyFraction(0.22),
    })
    updateTargets({ leanMassIncrease: kg(4), bodyFat: bodyFraction(0.15) })
    addScheduleOp({ kind: 'skip', id: 'op1', createdAt: 't', date: '2026-01-14' })
    setRoundValue('chest-back', 'd001', 'standard-push-ups', 0, 'reps', 20)
    setCompletionStatus('plyometrics', 'd002', 'yes')
    upsertBodyEntry('2026-01-06', { weight: kg(82), bodyFat: bodyFraction(0.22) })
    upsertBodyEntry('2026-03-30', { weight: kg(78.5), bodyFat: bodyFraction(0.18) })
  }

  it('archives the live round and resets the round-scoped state', () => {
    liveRound()
    completeRound()
    const { settings, scheduleOps, workoutLogs, bodyLog, archivedRounds } = useStore.getState().data
    expect(settings.startDate).toBeNull()
    expect(scheduleOps).toEqual([])
    expect(workoutLogs).toEqual({})
    // E46: weigh-ins belong to the athlete, not to the round
    expect(bodyLog.map((e) => e.date)).toEqual(['2026-01-06', '2026-03-30'])
    expect(archivedRounds).toHaveLength(1)
    const round = archivedRounds[0]
    expect(round.label).toBe('Round 1')
    expect(round.program).toEqual({ suite: 'p90x', variant: 'classic' })
    expect(round.startDate).toBe('2026-01-05')
    expect(round.scheduleOps).toHaveLength(1)
    expect(round.workoutLogs['chest-back'].sessions).toHaveLength(1)
    expect('bodyLog' in round).toBe(false)
    expect(round.snapshot).toMatchObject({
      height: meters(1.8),
      startWeight: kg(82),
      startBodyFat: bodyFraction(0.22),
    })
    // global preferences survive
    expect(settings.units).toBe('metric')
    expect(settings.scoring).toEqual(emptyState().settings.scoring)
  })

  it('keeps SETUP start stats unless asked to seed from the latest weigh-in', () => {
    liveRound()
    completeRound()
    expect(useStore.getState().data.settings.startWeight).toBe(82)
    expect(useStore.getState().data.settings.startBodyFat).toBe(0.22)
  })

  it('seeds the next round start stats from the latest weigh-in on request', () => {
    liveRound()
    upsertBodyEntry('2026-04-01', { bodyFat: bodyFraction(0.17) }) // BF-only weigh-in after the last weight
    completeRound({ seedFromLatest: true })
    const { settings } = useStore.getState().data
    expect(settings.startWeight).toBe(78.5) // latest entry with a weight
    expect(settings.startBodyFat).toBe(0.17) // latest entry with a BF reading
  })

  it('is a no-op without a live program, and labels default sequentially', () => {
    completeRound()
    expect(useStore.getState().data.archivedRounds).toEqual([])
    liveRound()
    completeRound()
    startProgram('2026-04-06', { suite: 'p90x', variant: 'classic' })
    completeRound({ label: '  ' }) // blank label falls back to the default
    const labels = useStore.getState().data.archivedRounds.map((r) => r.label)
    expect(labels).toEqual(['Round 1', 'Round 2'])
  })

  it('restore is archive⁻¹ for the round-scoped state', () => {
    liveRound()
    const before = JSON.parse(JSON.stringify(useStore.getState().data))
    completeRound()
    restoreRound(useStore.getState().data.archivedRounds[0].id)
    const after = JSON.parse(JSON.stringify(useStore.getState().data))
    expect(after).toEqual(before)
  })

  it('restoring a round keeps the weigh-ins logged since it ended (E46)', () => {
    liveRound()
    completeRound()
    upsertBodyEntry('2026-04-20', { weight: kg(78) })
    restoreRound(useStore.getState().data.archivedRounds[0].id)
    expect(useStore.getState().data.bodyLog.map((e) => e.date)).toEqual([
      '2026-01-06',
      '2026-03-30',
      '2026-04-20',
    ])
  })

  it('deleting a round keeps its weigh-ins (E46)', () => {
    liveRound()
    completeRound()
    deleteRound(useStore.getState().data.archivedRounds[0].id)
    expect(useStore.getState().data.bodyLog).toHaveLength(2)
  })

  it('refuses to restore while a program is running', () => {
    liveRound()
    completeRound()
    const id = useStore.getState().data.archivedRounds[0].id
    startProgram('2026-04-06', { suite: 'p90x', variant: 'lean' })
    restoreRound(id)
    const { settings, archivedRounds } = useStore.getState().data
    expect(settings.startDate).toBe('2026-04-06')
    expect(settings.program).toEqual({ suite: 'p90x', variant: 'lean' })
    expect(archivedRounds).toHaveLength(1)
  })

  it('renames with a non-empty label and deletes by id', () => {
    liveRound()
    completeRound()
    const id = useStore.getState().data.archivedRounds[0].id
    renameRound(id, '  Winter round  ')
    expect(useStore.getState().data.archivedRounds[0].label).toBe('Winter round')
    renameRound(id, '   ')
    expect(useStore.getState().data.archivedRounds[0].label).toBe('Winter round')
    deleteRound('nope')
    expect(useStore.getState().data.archivedRounds).toHaveLength(1)
    deleteRound(id)
    expect(useStore.getState().data.archivedRounds).toEqual([])
  })
})

describe('setFeatureEnabled (E41)', () => {
  it('switches a feature off and back on, keeping the list canonical', () => {
    setFeatureEnabled('notes', false)
    setFeatureEnabled('restTimer', false)
    expect(useStore.getState().data.settings.disabledFeatures).toEqual(['restTimer', 'notes'])
    setFeatureEnabled('notes', true)
    expect(useStore.getState().data.settings.disabledFeatures).toEqual(['restTimer'])
  })

  it('never touches the data the feature owns', () => {
    setNotes('keep me')
    setFeatureEnabled('notes', false)
    expect(useStore.getState().data.notes).toBe('keep me')
  })
})
