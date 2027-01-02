import { useMemo } from 'react'
import { computeAdherence, type Adherence } from '@/lib/schedule'
import { todayISO } from '@/lib/shared'
import { materialize, readyPlan, roundOpen, type Schedule } from '@/lib/schedule'
import { previewOp, type OpPreview } from '@/lib/schedule'
import { indexSessions, type SessionIndex } from '@/lib/schedule'
import { exerciseHistory } from '@/lib/workouts'
import {
  currentWeighIns,
  joinHistories,
  maxOutTimes,
  moveHistory,
  type MoveHistory,
} from '@/lib/rounds'
import type {
  AppState,
  FeatureKey,
  ScheduleOp,
  ScoringSettings,
  Session,
  Settings,
} from '@/lib/shared'
import { useStore } from '@/state/store'

/** Materialized schedule, or null until a start date exists. Recomputes only
 *  when program, start date or the op log change (immer keeps refs stable). */
export function useSchedule(): Schedule | null {
  const program = useStore((s) => s.data.settings.program)
  const startDate = useStore((s) => s.data.settings.startDate)
  const ops = useStore((s) => s.data.scheduleOps)
  return useMemo(
    () => (startDate === null ? null : materialize(program, startDate, ops)),
    [program, startDate, ops],
  )
}

export function useWorkoutLogs(): AppState['workoutLogs'] {
  return useStore((s) => s.data.workoutLogs)
}

/** One workout's sessions keyed by programDayId (the log-screen shape). */
export function useWorkoutSessions(workoutKey: string): Map<string, Session> {
  const log = useStore((s) => s.data.workoutLogs[workoutKey])
  return useMemo(() => new Map((log?.sessions ?? []).map((s) => [s.programDayId, s])), [log])
}

/** Where "last time" comes from for a workout's exercises (E43). */
export function useExerciseHistory(workoutKey: string): ReturnType<typeof exerciseHistory> {
  const schedule = useSchedule()
  const logs = useWorkoutLogs()
  return useMemo(
    () =>
      schedule === null
        ? { occurrences: [], sessions: new Map() }
        : exerciseHistory(schedule, workoutKey, logs),
    [schedule, workoutKey, logs],
  )
}

const NO_HISTORY: MoveHistory = new Map()

/**
 * Every move's sessions across the archived programs and the running one (E46);
 * empty while personal records are switched off. The archives are read only when
 * they change: this runs on every digit that is typed into a log.
 */
export function useMoveHistory(): MoveHistory {
  const enabled = useFeature('records')
  const archived = useStore((s) => s.data.archivedRounds)
  const program = useStore((s) => s.data.settings.program)
  const startDate = useStore((s) => s.data.settings.startDate)
  const scheduleOps = useStore((s) => s.data.scheduleOps)
  const workoutLogs = useWorkoutLogs()
  const before = useMemo(() => (enabled ? moveHistory(archived) : NO_HISTORY), [enabled, archived])
  return useMemo(
    () =>
      enabled && startDate !== null
        ? joinHistories(before, moveHistory([{ program, startDate, scheduleOps, workoutLogs }]))
        : before,
    [enabled, before, program, startDate, scheduleOps, workoutLogs],
  )
}

/** E52: a workout's Max Out times over every program, oldest first. */
export function useMaxOutTimes(workoutKey: string): ReturnType<typeof maxOutTimes> {
  const archived = useStore((s) => s.data.archivedRounds)
  const { program, startDate } = useSettings()
  const scheduleOps = useStore((s) => s.data.scheduleOps)
  const workoutLogs = useWorkoutLogs()
  return useMemo(() => {
    const live = startDate === null ? [] : [{ program, startDate, scheduleOps, workoutLogs }]
    return maxOutTimes([...archived, ...live], workoutKey)
  }, [archived, program, startDate, scheduleOps, workoutLogs, workoutKey])
}

export function useScoringSettings(): ScoringSettings {
  return useStore((s) => s.data.settings.scoring)
}

export function useSettings(): Settings {
  return useStore((s) => s.data.settings)
}

/** E41: whether an optional feature is switched on (everything is on by default). */
export function useFeature(key: FeatureKey): boolean {
  return useStore((s) => !s.data.settings.disabledFeatures.includes(key))
}

/** E23: one workout's media deeplinks, or undefined when none are configured. */
export function useWorkoutLinks(workoutKey: string): Settings['workoutLinks'][string] | undefined {
  return useStore((s) => s.data.settings.workoutLinks[workoutKey])
}

/** Scale entries of every program, sorted ascending by date (the upsert action keeps the order). */
export function useBodyLog(): AppState['bodyLog'] {
  return useStore((s) => s.data.bodyLog)
}

/** The weigh-ins that say how the athlete is now, not at the end of an older program (E46). */
export function useCurrentWeighIns(): AppState['bodyLog'] {
  const bodyLog = useBodyLog()
  const archived = useStore((s) => s.data.archivedRounds)
  const startDate = useStore((s) => s.data.settings.startDate)
  return useMemo(
    () => currentWeighIns(bodyLog, archived, startDate),
    [bodyLog, archived, startDate],
  )
}

/** A round is running, or has logs but no start date at the moment. */
export function useRoundOpen(): boolean {
  return useStore((s) => roundOpen(s.data))
}

/** The planned program, once nothing stands in the way of starting it (E50). */
export function useReadyPlan(): Settings['nextProgram'] {
  return useStore((s) => readyPlan(s.data))
}

export function useSessionIndex(): SessionIndex {
  const workoutLogs = useStore((s) => s.data.workoutLogs)
  return useMemo(() => indexSessions(workoutLogs), [workoutLogs])
}

/** Adherence & pace stats (US-062), recomputed live from the schedule + logs. */
export function useAdherence(): Adherence | null {
  const schedule = useSchedule()
  const index = useSessionIndex()
  const ops = useStore((s) => s.data.scheduleOps)
  return useMemo(
    () => (schedule === null ? null : computeAdherence(schedule, index, ops, todayISO())),
    [schedule, index, ops],
  )
}

/** Live engine-backed preview of a candidate reschedule op against current state. */
export function useOpPreview(candidate: ScheduleOp | null): OpPreview | null {
  const program = useStore((s) => s.data.settings.program)
  const startDate = useStore((s) => s.data.settings.startDate)
  const ops = useStore((s) => s.data.scheduleOps)
  return useMemo(
    () =>
      candidate === null || startDate === null
        ? null
        : previewOp(program, startDate, ops, candidate),
    [program, startDate, ops, candidate],
  )
}
