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
  /** the row of the workout: one workout can have the same move twice */
  exerciseId: string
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

/** Same key = same move: case, punctuation, spaces, plurals and a repeated row's "(2)" do not count. */
export function moveKey(move: Move): string {
  const words = move.name
    .replace(SECONDS, '')
    .replace(/\s*\(\d+\)$/, '')
    .toLowerCase()
    .replace('curtsey', 'curtsy') // the programs spell it both ways
    .split(/[^a-z0-9]+/)
  return `${moveKind(move)}:${words.map(singular).join('')}`
}

const byDate = (a: MoveSession, b: MoveSession) => compareISO(a.date, b.date)
const filled = (set: LoggedSet) => set.reps !== null || set.assist !== null

/** The date of every program day, rescheduling included. */
function slotDates(run: Runs): Map<string, ISODate> {
  const dates = new Map<string, ISODate>()
  for (const day of materialize(run.program, run.startDate, run.scheduleOps).days) {
    if (day.kind === 'program') dates.set(day.programDayId, day.date)
  }
  return dates
}

/** E52: every Max Out time of a workout over the given programs, oldest first. */
export function maxOutTimes(
  runs: readonly Runs[],
  workoutKey: string,
): { date: ISODate; seconds: number }[] {
  return runs
    .flatMap((run) => {
      const sessions = run.workoutLogs[workoutKey]?.sessions ?? []
      if (!sessions.some((s) => s.maxOut !== undefined)) return []
      const dates = slotDates(run)
      return sessions.flatMap(({ programDayId, maxOut }) => {
        const date = dates.get(programDayId)
        return date === undefined || maxOut === undefined ? [] : [{ date, seconds: maxOut }]
      })
    })
    .sort((a, b) => compareISO(a.date, b.date))
}

/** Every logged session of every move, over the given programs (live and archived). */
export function moveHistory(runs: readonly Runs[]): MoveHistory {
  const history: MoveHistory = new Map()
  for (const run of runs) {
    const dates = slotDates(run)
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
          const program = programLabel(run.program)
          record.sessions.push({ date, workoutKey, exerciseId: id, program, sets })
          history.set(key, record)
        }
      }
    }
  }
  for (const record of history.values()) record.sessions.sort(byDate)
  return history
}

/** Two histories as one, so the archived programs need not be read again for every new set. */
export function joinHistories(a: MoveHistory, b: MoveHistory): MoveHistory {
  const joined = new Map(a)
  for (const [key, record] of b) {
    const other = a.get(key)
    joined.set(
      key,
      other === undefined
        ? record
        : { ...other, sessions: [...other.sessions, ...record.sessions].sort(byDate) },
    )
  }
  return joined
}

/** What an exercise's fields can hint at from before the day being logged. */
export interface EarlierSessions {
  /** the move's newest session, whatever program or workout it was in; for a weight move, one with a weight */
  last: MoveSession
  /** the newest one of this very row of this workout */
  sameRow: MoveSession | null
}

export function earlierSessions(
  history: MoveHistory,
  workoutKey: string,
  exercise: Move & Pick<CatalogExercise, 'id'>,
  date: ISODate,
): EarlierSessions | null {
  const before = (history.get(moveKey(exercise))?.sessions ?? []).filter(
    (s) => compareISO(s.date, date) < 0,
  )
  const weighed = (s: MoveSession) => s.sets.some((set) => set.assist !== null)
  const withWeight = moveKind(exercise) === 'weight' ? before.findLast(weighed) : undefined
  const last = withWeight ?? before.at(-1)
  if (last === undefined) return null
  const sameRow =
    before.findLast((s) => s.workoutKey === workoutKey && s.exerciseId === exercise.id) ?? null
  // on one date, this row knows better than the other row of the same move
  const better = sameRow?.date === last.date && (withWeight === undefined || weighed(sameRow))
  return { last: better ? sameRow : last, sameRow }
}

/**
 * The value an empty field hints at when the running program has none yet: the
 * weight of the move's last session, whichever workout that was in. Reps (and
 * the second count of a move without weight) carry over only from an earlier
 * run of the very same workout, because another one plans other reps.
 */
export function earlierValue(
  earlier: EarlierSessions | null,
  move: Move,
  round: number,
  field: 'reps' | 'assist',
): number | null {
  if (earlier === null) return null
  if (field === 'assist' && moveKind(move) === 'weight') {
    const { sets } = earlier.last
    return sets[round]?.assist ?? sets.findLast((s) => s.assist !== null)?.assist ?? null
  }
  return earlier.sameRow?.sets[round]?.[field] ?? null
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
