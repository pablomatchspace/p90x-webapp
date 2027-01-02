import bodyBeast from '@/data/programs/body-beast.json'
import digIn from '@/data/programs/dig-in.json'
import insanity from '@/data/programs/insanity.json'
import insanityMax30 from '@/data/programs/insanity-max-30.json'
import insanityUnhinged from '@/data/programs/insanity-unhinged.json'
import liift4 from '@/data/programs/liift4.json'
import liiftMore from '@/data/programs/liift-more.json'
import maxBuilt from '@/data/programs/max-built.json'
import p90x2 from '@/data/programs/p90x2.json'
import p90x3 from '@/data/programs/p90x3.json'
import performanceAcademy from '@/data/programs/performance-academy.json'
import speedTrain from '@/data/programs/speed-train.json'
import tenMaxBuilt from '@/data/programs/ten-max-built.json'
import theWork from '@/data/programs/the-work.json'
import type { CatalogExercise, TemplateDay, WorkoutDef } from './programData'

/**
 * E43: the BODi program library. Each program is one authored file in
 * src/data/programs, transcribed from its official calendar, worksheets or
 * videos (docs/requirements/programs/<id>.md) and checked by
 * programLibrary.test.ts. This module expands a file into the same catalog and
 * template shapes P90X uses, so no other code knows where a program came from.
 */

/** Every library program id, in picker order. Persisted as `program.suite`: never rename one. */
export const LIBRARY_SUITES = [
  'p90x3',
  'p90x2',
  'body-beast',
  'max-built',
  'ten-max-built',
  'liift4',
  'liift-more',
  'speed-train',
  'the-work',
  'insanity',
  'insanity-max-30',
  'insanity-unhinged',
  'dig-in',
  'performance-academy',
] as const
export type LibrarySuite = (typeof LIBRARY_SUITES)[number]

/** Programs whose official material has a second calendar: longer (E47) or with more in it (E52). */
export const LONG_SUITES = [
  'insanity-max-30',
  'insanity-unhinged',
] as const satisfies readonly LibrarySuite[]
export type LongSuite = (typeof LONG_SUITES)[number]

/** How hard a session is — picks the MET value for the energy estimate (nutrition/energy). */
export type Effort = 'strength' | 'circuit' | 'hiit' | 'cardio' | 'martial' | 'yoga' | 'mobility'

export interface ProgramBlock {
  name: string
  /** sets of each move */
  rounds: number
  /** target reps per set */
  reps?: number[]
  /** all sets of one move before the next; default is a circuit (every move, then the next set) */
  straight?: boolean
  /** "Name" = reps × weight, "Name|reps" = bodyweight, "Name|sec" = hold; "|2" = fewer sets than the block, "|last" = they are in its last rounds */
  moves: string[]
}

export interface ProgramFile {
  id: string
  label: string
  trainer: string
  hint: string
  /** most videos appear once, so "last time" and progress look across workouts */
  rolling: boolean
  phases?: string[]
  /** the X of the calendar's "Rest or X" days, when X is also a scheduled workout elsewhere */
  restOptions?: string[]
  workouts: {
    key: string
    name: string
    group: string
    style: 'strength' | 'completion' | 'bonus'
    minutes: number
    effort: Effort
    gear?: string[]
    blocks?: ProgramBlock[]
    /** E52: the program asks for the time of the first break */
    maxOut?: true
  }[]
  weeks: ProgramWeek[]
  /** E47: the second calendar of a program in LONG_SUITES, stored as variant `long` */
  long?: { label: string; hint?: string; phases?: string[]; weeks: ProgramWeek[] }
}

export interface ProgramWeek {
  /** one per day when the phase changes inside the week (E52) */
  phase?: number | number[]
  recovery?: boolean
  days: (string | string[])[]
}

export interface LibraryProgram extends Pick<
  ProgramFile,
  'label' | 'trainer' | 'hint' | 'rolling'
> {
  phases: string[]
  restOptions: string[]
  workouts: WorkoutDef[]
  template: TemplateDay[]
  long?: { label: string; hint?: string; phases: string[]; template: TemplateDay[] }
}

/** The library's own rest day; P90X's `rest` offers X Stretch. */
export const REST_DAY: WorkoutDef = { key: 'rest-day', name: 'Rest', style: 'rest' }

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Blocks → log rows, plus focus mode's (exercise id, round) order. */
export function expandBlocks(
  blocks: ProgramBlock[],
): Required<Pick<WorkoutDef, 'exercises' | 'focusOrder'>> {
  const exercises: CatalogExercise[] = []
  const focusOrder: [string, number][] = []
  const used = new Map<string, number>()
  for (const block of blocks) {
    /** the block's round in which a move has its first set */
    const from = new Map<string, number>()
    const rows = block.moves.map((move): CatalogExercise => {
      const [base, ...tags] = move.split('|')
      const timed = tags.includes('sec')
      const rounds = Number(tags.find((t) => /^\d+$/.test(t)) ?? block.rounds)
      const plain = timed ? `${base} (sec)` : base
      const nth = (used.get(plain) ?? 0) + 1
      used.set(plain, nth)
      // the same move twice in one workout: its second row gets its own id
      const name = nth === 1 ? plain : `${base} (${nth})${timed ? ' (sec)' : ''}`
      const secondary = timed ? undefined : tags.includes('reps') ? 'mod' : 'weight'
      const id = slug(name)
      const first = tags.includes('last') ? block.rounds - rounds : 0
      from.set(id, first)
      return {
        id,
        name,
        rounds,
        ...(secondary !== undefined ? { secondary } : {}),
        agg: 'avg',
        labels: Array.from({ length: rounds }, (_, i) => ({ main: `R${i + 1}` })),
        block: block.name,
        penalty: false,
        ...(first > 0 ? { firstRound: first + 1 } : {}),
        ...(block.reps !== undefined && !timed
          ? { targets: block.reps.slice(first, first + rounds) }
          : {}),
      }
    })
    exercises.push(...rows)
    const pairs = rows.flatMap((e) =>
      Array.from({ length: e.rounds }, (_, r): [string, number] => [e.id, r]),
    )
    // a stable sort by round turns "all sets of a move" into circuit order
    const turn = ([id, r]: [string, number]) => r + (from.get(id) ?? 0)
    focusOrder.push(...(block.straight === true ? pairs : pairs.sort((a, b) => turn(a) - turn(b))))
  }
  return { exercises, focusOrder }
}

function expandWeeks(weeks: ProgramWeek[]): TemplateDay[] {
  return weeks.flatMap((week, w) =>
    week.days.map((day, d) => ({
      day: w * 7 + d + 1,
      week: w + 1,
      phase: (Array.isArray(week.phase) ? week.phase[d] : week.phase) ?? null,
      recovery: week.recovery === true,
      workouts: [day].flat().map((key) => (key === 'rest' ? REST_DAY.key : key)),
    })),
  )
}

export function expandProgram(file: ProgramFile): LibraryProgram {
  return {
    label: file.label,
    trainer: file.trainer,
    hint: file.hint,
    rolling: file.rolling,
    phases: file.phases ?? [],
    restOptions: file.restOptions ?? [],
    workouts: [
      ...file.workouts.map(({ blocks, ...w }): WorkoutDef =>
        blocks === undefined ? w : { ...w, ...expandBlocks(blocks) },
      ),
      REST_DAY,
    ],
    template: expandWeeks(file.weeks),
    ...(file.long !== undefined
      ? {
          long: {
            label: file.long.label,
            hint: file.long.hint,
            phases: file.long.phases ?? [],
            template: expandWeeks(file.long.weeks),
          },
        }
      : {}),
  }
}

/** The authored files as written — the data tests check these. */
export const LIBRARY_FILES = {
  p90x3,
  p90x2,
  'body-beast': bodyBeast,
  'max-built': maxBuilt,
  'ten-max-built': tenMaxBuilt,
  liift4,
  'liift-more': liiftMore,
  'speed-train': speedTrain,
  'the-work': theWork,
  insanity,
  'insanity-max-30': insanityMax30,
  'insanity-unhinged': insanityUnhinged,
  'dig-in': digIn,
  'performance-academy': performanceAcademy,
} as unknown as Record<LibrarySuite, ProgramFile>

export const LIBRARY = Object.fromEntries(
  LIBRARY_SUITES.map((id) => [id, expandProgram(LIBRARY_FILES[id])]),
) as Record<LibrarySuite, LibraryProgram>

export function isLibrarySuite(suite: string): suite is LibrarySuite {
  return Object.hasOwn(LIBRARY, suite)
}
