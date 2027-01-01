import {
  compareISO,
  getWorkout,
  hasWorkout,
  programLabel,
  type CatalogExercise,
  type ISODate,
} from '@/lib/shared'
import { materialize } from '@/lib/schedule'
import type { RoundData } from './roundReport'

/**
 * One history per move across every program (E46). Programs name the same move
 * slightly differently and keep their logs apart; `moveKey` joins them, and the
 * last weight and the all-time best are derived from the joined sessions. The
 * dates come from each program's own calendar, so a reschedule moves them too.
 */

type Move = Pick<CatalogExercise, 'name' | 'secondary'>
type Runs = Pick<RoundData, 'program' | 'startDate' | 'scheduleOps' | 'workoutLogs'>

/** What a set of the move measures. Only like is compared with like. */
export type MoveKind = 'weight' | 'reps' | 'seconds'

export interface LoggedSet {
  reps: number | null
  /** the second value of the row: the weight, or modified / other-side reps */
  assist: number | null
}

export interface MoveSession {
  date: ISODate
  workoutKey: string
  /** label of the program it was done in */
  program: string
  /** by exercise round; a round left empty stays in place as nulls */
  sets: LoggedSet[]
}

export interface MoveRecord {
  key: string
  name: string
  kind: MoveKind
  /** oldest first */
  sessions: MoveSession[]
}

export type MoveHistory = Map<string, MoveRecord>

export interface BestSet {
  reps: number
  weight: number | null
  date: ISODate
  program: string
}

const SECONDS = /\s*\(sec\)$/

export function moveKind(move: Move): MoveKind {
  if (move.secondary === 'weight') return 'weight'
  return SECONDS.test(move.name) ? 'seconds' : 'reps'
}

const singular = (word: string): string => {
  if (/(ss|ch|sh|x)es$/.test(word)) return word.slice(0, -2)
  if (/(ie|ye)s$/.test(word)) return `${word.slice(0, -3)}y`
  return /[^s]s$/.test(word) ? word.slice(0, -1) : word
}

/** Same key = same move: case, punctuation, plurals and a repeated row's "(2)" do not count. */
export function moveKey(move: Move): string {
  const words = move.name
    .replace(SECONDS, '')
    .replace(/\s*\(\d+\)$/, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w !== '')
  return `${moveKind(move)}:${words.map(singular).join(' ')}`
}

const filled = (set: LoggedSet) => set.reps !== null || set.assist !== null

/** Every logged session of every move, over the given programs (live and archived). */
export function moveHistory(runs: readonly Runs[]): MoveHistory {
  const history: MoveHistory = new Map()
  for (const run of runs) {
    const dates = new Map<string, ISODate>()
    for (const day of materialize(run.program, run.startDate, run.scheduleOps).days) {
      if (day.kind === 'program') dates.set(day.programDayId, day.date)
    }
    for (const [workoutKey, log] of Object.entries(run.workoutLogs)) {
      if (!hasWorkout(workoutKey)) continue
      const exercises = new Map(getWorkout(workoutKey).exercises?.map((e) => [e.id, e]))
      for (const session of log.sessions) {
        const date = dates.get(session.programDayId)
        if (date === undefined) continue
        for (const [id, entry] of Object.entries(session.entries ?? {})) {
          const exercise = exercises.get(id)
          const sets = entry.rounds.map((r) => ({
            reps: r.reps ?? null,
            assist: r.assist ?? null,
          }))
          if (exercise === undefined || !sets.some(filled)) continue
          const key = moveKey(exercise)
          const record = history.get(key) ?? {
            key,
            name: exercise.name.replace(SECONDS, '').replace(/\s*\(\d+\)$/, ''),
            kind: moveKind(exercise),
            sessions: [],
          }
          record.sessions.push({ date, workoutKey, program: programLabel(run.program), sets })
          history.set(key, record)
        }
      }
    }
  }
  for (const record of history.values()) {
    record.sessions.sort((a, b) => compareISO(a.date, b.date))
  }
  return history
}

/** The move's newest session before `date`, whatever program or workout it was in. */
export function lastSetsBefore(
  history: MoveHistory,
  move: Move,
  date: ISODate,
): MoveSession | null {
  const sessions = history.get(moveKey(move))?.sessions ?? []
  return sessions.findLast((s) => compareISO(s.date, date) < 0) ?? null
}

/**
 * The value an empty field hints at when the running program has none yet: the
 * weight of the move's last session, whichever workout that was in. Reps (and
 * the second count of a move without weight) carry over only from an earlier
 * run of the very same workout, because another one plans other reps.
 */
export function earlierValue(
  earlier: MoveSession | null,
  move: Move,
  workoutKey: string,
  round: number,
  field: 'reps' | 'assist',
): number | null {
  if (earlier === null) return null
  const sameRound = earlier.sets[round]?.[field] ?? null
  if (field === 'assist' && moveKind(move) === 'weight') {
    return sameRound ?? earlier.sets.findLast((s) => s.assist !== null)?.assist ?? null
  }
  return earlier.workoutKey === workoutKey ? sameRound : null
}

/** How much better `a` is than `b`: by weight first, then by reps. 0 = equal. */
const gain = (a: BestSet, b: BestSet) => (a.weight ?? 0) - (b.weight ?? 0) || a.reps - b.reps

/**
 * The best single set: the heaviest weight (more reps win at the same weight),
 * or the most reps / seconds for a move without weight. The first time it was
 * reached keeps the record. Null when no set can count.
 */
export function bestSet(record: Pick<MoveRecord, 'kind' | 'sessions'>): BestSet | null {
  let best: BestSet | null = null
  for (const { date, program, sets } of record.sessions) {
    for (const { reps, assist } of sets) {
      if (reps === null || reps <= 0) continue
      const weight = record.kind === 'weight' ? assist : null
      if (record.kind === 'weight' && (weight === null || weight <= 0)) continue
      const set = { reps, weight, date, program }
      if (best === null || gain(set, best) > 0) best = set
    }
  }
  return best
}

/** The moves whose best set on `date` beats all earlier ones. A first log only sets the baseline. */
export function newBests(
  history: MoveHistory,
  moves: readonly Move[],
  date: ISODate,
): { name: string; kind: MoveKind; best: BestSet }[] {
  return [...new Set(moves.map(moveKey))].flatMap((key) => {
    const record = history.get(key)
    if (record === undefined) return []
    const { name, kind, sessions } = record
    const before = bestSet({ kind, sessions: sessions.filter((s) => compareISO(s.date, date) < 0) })
    const best = bestSet({ kind, sessions: sessions.filter((s) => s.date === date) })
    return before !== null && best !== null && gain(best, before) > 0 ? [{ name, kind, best }] : []
  })
}
