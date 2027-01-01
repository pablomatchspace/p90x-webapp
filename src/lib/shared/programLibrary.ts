import bodyBeast from '@/data/programs/body-beast.json'
import insanityUnhinged from '@/data/programs/insanity-unhinged.json'
import liift4 from '@/data/programs/liift4.json'
import liiftMore from '@/data/programs/liift-more.json'
import maxBuilt from '@/data/programs/max-built.json'
import p90x2 from '@/data/programs/p90x2.json'
import p90x3 from '@/data/programs/p90x3.json'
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
  'insanity-unhinged',
] as const
export type LibrarySuite = (typeof LIBRARY_SUITES)[number]

/** Programs whose official material has a second, longer calendar (E47). */
export const LONG_SUITES = ['insanity-unhinged'] as const satisfies readonly LibrarySuite[]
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
  /** "Name" = reps × weight, "Name|reps" = bodyweight, "Name|sec" = hold; "|2" = fewer sets than the block */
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
  }[]
  weeks: ProgramWeek[]
  /** E47: the longer calendar of a program in LONG_SUITES, stored as variant `long` */
  long?: { label: string; phases?: string[]; weeks: ProgramWeek[] }
}

export interface ProgramWeek {
  phase?: number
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
  long?: { label: string; phases: string[]; template: TemplateDay[] }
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
      return {
        id: slug(name),
        name,
        rounds,
        ...(secondary !== undefined ? { secondary } : {}),
        agg: 'avg',
        labels: Array.from({ length: rounds }, (_, i) => ({ main: `R${i + 1}` })),
        block: block.name,
        penalty: false,
        ...(block.reps !== undefined && !timed ? { targets: block.reps.slice(0, rounds) } : {}),
      }
    })
    exercises.push(...rows)
    const pairs = rows.flatMap((e) =>
      Array.from({ length: e.rounds }, (_, r): [string, number] => [e.id, r]),
    )
    // a stable sort by round turns "all sets of a move" into circuit order
    focusOrder.push(...(block.straight === true ? pairs : pairs.sort((a, b) => a[1] - b[1])))
  }
  return { exercises, focusOrder }
}

function expandWeeks(weeks: ProgramWeek[]): TemplateDay[] {
  return weeks.flatMap((week, w) =>
    week.days.map((day, d) => ({
      day: w * 7 + d + 1,
      week: w + 1,
      phase: week.phase ?? null,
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
  'insanity-unhinged': insanityUnhinged,
} as unknown as Record<LibrarySuite, ProgramFile>

export const LIBRARY = Object.fromEntries(
  LIBRARY_SUITES.map((id) => [id, expandProgram(LIBRARY_FILES[id])]),
) as Record<LibrarySuite, LibraryProgram>

export function isLibrarySuite(suite: string): suite is LibrarySuite {
  return Object.hasOwn(LIBRARY, suite)
}
