import { getWorkout, hasWorkout } from '@/lib/shared'

/**
 * Gear / equipment per workout (E37). Display-only authored data — no state,
 * no schema: the workbook has no equipment column, so this is hand-written
 * (UX data like focusSteps' round order), grounded in the workout requirement
 * docs (docs/requirements/*) and the exercise catalog. A workout with no gear
 * lists `[]`. Optional/alternate props (assist band, "no bar = row") are listed
 * when the video uses them.
 */

/** Vocabulary order = display order (staples first). */
export const GEAR_LABELS = {
  dumbbells: 'Dumbbells',
  'ez-bar': 'EZ bar',
  'pull-up-bar': 'Pull-up bar',
  bench: 'Bench',
  bands: 'Resistance bands',
  'resistance-loops': 'Resistance loops',
  sliders: 'Sliders',
  'push-up-stands': 'Push-up stands',
  'stability-ball': 'Stability ball',
  'medicine-ball': 'Medicine ball',
  chair: 'Chair or stool',
  mat: 'Mat',
  'yoga-blocks': 'Yoga blocks',
  towel: 'Towel',
  'foam-roller': 'Foam roller',
  'massage-ball': 'Massage ball',
} as const

export type GearId = keyof typeof GEAR_LABELS

const WORKOUT_GEAR: Record<string, GearId[]> = {
  // P90X Classic / Lean
  'chest-back': ['dumbbells', 'pull-up-bar', 'push-up-stands'],
  plyometrics: ['chair'],
  'shoulders-arms': ['dumbbells', 'bands', 'chair'],
  'yoga-x': ['mat', 'yoga-blocks'],
  'legs-back': ['dumbbells', 'pull-up-bar', 'chair'],
  'kenpo-x': [],
  'core-synergistics': ['dumbbells', 'chair', 'mat', 'towel'],
  'chest-shoulders-triceps': ['dumbbells', 'chair', 'push-up-stands'],
  'back-biceps': ['dumbbells', 'pull-up-bar', 'towel'],
  'ab-ripper-x': ['mat'],
  'cardio-x': ['chair', 'mat'],
  'x-stretch': ['mat'],
  rest: [],
  'rest-day': [],
  // Generation Next (docs/requirements/gennext-workouts.md)
  'gn-push-strength': ['dumbbells', 'bench'],
  'gn-pull-strength': ['dumbbells', 'pull-up-bar', 'bench'],
  'gn-upper-body': ['dumbbells', 'pull-up-bar', 'bench'],
  'gn-lower-body': ['dumbbells', 'bench'],
  'gn-full-body-strength': ['dumbbells', 'pull-up-bar', 'bench'],
  'gn-full-body-power': ['dumbbells', 'pull-up-bar', 'bench'],
  'gn-core-circuit': ['dumbbells', 'mat'],
  'gn-plyometrix': ['bench'],
  'gn-speed-and-agility': ['bench'],
  'gn-accel-decel': ['bench'],
  'gn-cardio-boxing': [],
  'gn-active-mobility': ['mat'],
  'gn-active-flexibility': ['foam-roller', 'mat'],
  'gn-myofascial-release': ['foam-roller', 'massage-ball'],
  'gn-bonus-abs': ['dumbbells'],
  'gn-bonus-arms': ['dumbbells', 'bench'],
  'gn-bonus-classic-push-pull': ['pull-up-bar'],
  'gn-bonus-glutes': ['dumbbells', 'bench'],
  'gn-bonus-shoulders': ['dumbbells', 'bench'],
}

const ORDER = Object.keys(GEAR_LABELS) as GearId[]
const byOrder = (a: GearId, b: GearId) => ORDER.indexOf(a) - ORDER.indexOf(b)
// normalised once: every list in display order
const SORTED_GEAR: Record<string, GearId[]> = Object.fromEntries(
  Object.entries(WORKOUT_GEAR).map(([key, gear]) => [key, [...gear].sort(byOrder)]),
)

/**
 * Gear for one workout, in display order; null when unknown. Library programs
 * (E43) carry theirs in the program file.
 */
export function findGear(workoutKey: string): GearId[] | null {
  if (Object.hasOwn(SORTED_GEAR, workoutKey)) return SORTED_GEAR[workoutKey]
  const gear = hasWorkout(workoutKey) ? getWorkout(workoutKey).gear : undefined
  return gear === undefined ? null : [...(gear as GearId[])].sort(byOrder)
}

/** Like `findGear`, but throws — the test suite uses it to require an entry per workout. */
export function gearFor(workoutKey: string): GearId[] {
  const gear = findGear(workoutKey)
  if (gear === null) throw new Error(`No gear entry for workout "${workoutKey}"`)
  return gear
}

/**
 * Union of gear across workouts (e.g. a week's prep list), in display order.
 * Keys with no entry are skipped — a display feature must never break a screen.
 */
export function gearForWorkouts(workoutKeys: readonly string[]): GearId[] {
  const needed = new Set(workoutKeys.flatMap((key) => findGear(key) ?? []))
  return ORDER.filter((id) => needed.has(id))
}

export function gearLabel(id: GearId): string {
  return GEAR_LABELS[id]
}
