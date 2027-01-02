import catalogJson from '@/data/catalog.json'
import gennextJson from '@/data/gennext.json'
import templatesJson from '@/data/templates.json'
import {
  isLibrarySuite,
  LIBRARY,
  type Effort,
  type LibrarySuite,
  type LongSuite,
} from './programLibrary'

/**
 * Static program assets generated from the P90Xcel workbook by
 * tools/gen_catalog.py, plus Generation Next by tools/gen_gennext.py (E33) and
 * the BODi library (E43, ./programLibrary) (structure only — no personal data).
 * See PRD §8.
 */

/** `mod`: Generation Next bodyweight move done with the video's modification (E36) */
export type SecondaryKind = 'weight' | 'knee' | 'chair' | 'extra' | 'mod'

export interface RoundLabels {
  main: string
  secondary?: string
}

export interface CatalogExercise {
  id: string
  name: string
  /** entry rows per session: 1, 2 or 4 (Strip-Set Curls); Generation Next 3 or 5; library 1–10 */
  rounds: number
  /** meaning of the second value per round; absent = single count */
  secondary?: SecondaryKind
  /** how the workbook aggregates rounds into the score */
  agg: 'avg' | 'sum'
  labels: RoundLabels[]
  /** heading the rows are grouped under: Dumbbell Tracker block (E33) or library block (E43) */
  block?: string
  /** E43: target reps per round, from the program's own sheet */
  targets?: number[]
  /** E52: the block's round of the first set, when that is not round 1 */
  firstRound?: number
  /** E43: false = never apply the two-round drop penalty (D11) */
  penalty?: false
}

/** `bonus`: an optional Generation Next add-on — done/not done, never scheduled (E33) */
export type WorkoutStyle = 'strength' | 'completion' | 'arx' | 'rest' | 'bonus'

/** E33: Generation Next's pillars — Metabolic Overload, Neuro-Performance, Active Recovery */
export type Pillar = 'MOT' | 'NPT' | 'ART'

export interface WorkoutDef {
  key: string
  name: string
  style: WorkoutStyle
  pillar?: Pillar
  exercises?: CatalogExercise[]
  /** E36: focus-mode play order as [exercise id, 0-based round], one card each (Generation Next videos) */
  focusOrder?: [string, number][]
  /** E43 library programs: body part or theme; the Workouts list and progress charts group by it */
  group?: string
  minutes?: number
  effort?: Effort
  /** absent = the program's sources name no gear */
  gear?: string[]
  /** E52: a session of this workout can hold the time of the first break (`session.maxOut`) */
  maxOut?: true
  /** E43: set on a progress track that spans several workouts (see progressTracksFor) */
  members?: string[]
}

export interface TemplateDay {
  day: number
  week: number
  /** training phase from 1 up; null when the program has none (E42) */
  phase: number | null
  recovery: boolean
  workouts: string[]
}

/**
 * E33: a program is a suite (the catalog family) plus a variant (its schedule).
 * Persisted as `settings.program` / `archivedRounds[].program`.
 */
export type ProgramRef =
  | { suite: 'p90x'; variant: 'classic' | 'lean' }
  | { suite: 'gennext'; variant: 'standard' }
  | { suite: LibrarySuite; variant: 'standard' }
  | { suite: LongSuite; variant: 'long' }
export type ProgramSuite = ProgramRef['suite']
export type ProgramVariant = ProgramRef['variant']

const catalog = catalogJson as { workouts: WorkoutDef[] }
const templates = templatesJson as Record<'classic' | 'lean', TemplateDay[]>
const gennext = gennextJson as { workouts: WorkoutDef[]; template: TemplateDay[] }

const VARIANT_LABELS: Record<Exclude<ProgramVariant, 'long'>, string> = {
  classic: 'P90X Classic',
  lean: 'P90X Lean',
  standard: 'Generation Next',
}

/** Every catalog workout of every suite — keys are unique (`gn-*`, `l4-*`…; the library shares one rest day). */
export const workouts: WorkoutDef[] = [
  ...new Set([
    ...catalog.workouts,
    ...gennext.workouts,
    ...Object.values(LIBRARY).flatMap((p) => p.workouts),
  ]),
]

const byKey = new Map(workouts.map((w) => [w.key, w]))

export function getWorkout(key: string): WorkoutDef {
  const w = byKey.get(key)
  if (!w) throw new Error(`Unknown workout key: ${key}`)
  return w
}

export function hasWorkout(key: string): boolean {
  return byKey.has(key)
}

export function getTemplate(program: ProgramRef): TemplateDay[] {
  if (program.suite === 'p90x') return templates[program.variant]
  return program.suite === 'gennext' ? gennext.template : libraryCalendar(program).template
}

/** The calendar a library program runs on: its main one, or the long one (E47). */
function libraryCalendar(program: ProgramRef): { phases: string[]; template: TemplateDay[] } {
  const library = LIBRARY[program.suite as LibrarySuite]
  return (program.variant === 'long' ? library.long : undefined) ?? library
}

/** "Phase 2", a library program's own phase name ("Shred It"), or null without phases (E42/E43). */
export function phaseLabel(program: ProgramRef, phase: number | null): string | null {
  if (phase === null) return null
  return isLibrarySuite(program.suite)
    ? libraryCalendar(program).phases[phase - 1]
    : `Phase ${phase}`
}

export function programLabel(program: ProgramRef): string {
  if (program.variant === 'long') {
    const { label, long } = LIBRARY[program.suite]
    return `${label}, ${long?.label}`
  }
  return isLibrarySuite(program.suite)
    ? LIBRARY[program.suite].label
    : VARIANT_LABELS[program.variant]
}

/** The catalog workouts belonging to one suite. */
export function workoutsFor(suite: ProgramSuite): WorkoutDef[] {
  if (suite === 'p90x') return catalog.workouts
  return suite === 'gennext' ? gennext.workouts : LIBRARY[suite].workouts
}

/** A workout key of this suite — guards routes against other-suite deep links. */
export function hasWorkoutIn(suite: ProgramSuite, key: string): boolean {
  return workoutsFor(suite).some((w) => w.key === key)
}

/** Strength + ARX workouts of a suite — the ones with per-exercise logging. */
export function loggableWorkoutsFor(suite: ProgramSuite): WorkoutDef[] {
  return workoutsFor(suite).filter((w) => w.style === 'strength' || w.style === 'arx')
}

/**
 * What strength progress is charted by (E43): the workout itself, or — in a
 * rolling library program, where a video rarely comes back — every workout of
 * one group ("Legs"), with the group's exercises merged by id.
 */
export function progressTracksFor(suite: ProgramSuite): WorkoutDef[] {
  const loggable = loggableWorkoutsFor(suite)
  if (!isRolling(suite)) return loggable
  const groups = new Map<string, WorkoutDef[]>()
  for (const w of loggable) {
    const name = w.group ?? w.name
    groups.set(name, [...(groups.get(name) ?? []), w])
  }
  return [...groups].map(([name, members]) => ({
    key: `${suite}:${name}`,
    name,
    style: 'strength',
    exercises: [
      ...new Map(members.flatMap((w) => w.exercises ?? []).map((e) => [e.id, e])).values(),
    ],
    members: members.map((w) => w.key),
  }))
}

/** The workouts "last time" is looked up in: this one, or all of a rolling program (E43). */
export function historyKeysFor(suite: ProgramSuite, workoutKey: string): string[] {
  return isRolling(suite) ? loggableWorkoutsFor(suite).map((w) => w.key) : [workoutKey]
}

function isRolling(suite: ProgramSuite): boolean {
  return isLibrarySuite(suite) && LIBRARY[suite].rolling
}
