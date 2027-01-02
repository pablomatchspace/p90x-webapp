import type { BestSet, MoveKind } from '@/lib/rounds'
import type { CatalogExercise, SecondaryKind } from '@/lib/shared'

/** Workbook column meanings (INSTRUCTIONS abbreviations: N/K, NC/C, R/W, RA/LA…). */
export const SECONDARY_LABELS: Record<SecondaryKind, string> = {
  knee: 'knee reps',
  chair: 'chair reps',
  weight: 'weight',
  extra: 'other side',
  mod: 'modified reps',
}

export function mainLabel(exercise: CatalogExercise): string {
  if (exercise.name.includes('(sec)')) return 'seconds'
  return exercise.name.includes('(rounds)') ? 'rounds' : 'reps'
}

/** The round a set belongs to, as the program counts it. */
export const roundNumber = (exercise: CatalogExercise, round: number): number =>
  (exercise.firstRound ?? 1) + round

export function fieldAria(
  exercise: CatalogExercise,
  round: number,
  field: 'reps' | 'assist',
): string {
  const kind = exercise.secondary
  const name = field === 'reps' || kind === undefined ? mainLabel(exercise) : SECONDARY_LABELS[kind]
  return exercise.rounds === 1
    ? `${exercise.name} ${name}`
    : `${exercise.name} round ${roundNumber(exercise, round)} ${name}`
}

/** One set as shown in hints and records: "22.5 × 9", "14 reps", "45 s". */
export function formatSet(set: Pick<BestSet, 'reps' | 'weight'>, kind: MoveKind): string {
  if (kind === 'weight') return `${set.weight} × ${set.reps}`
  return kind === 'seconds' ? `${set.reps} s` : `${set.reps} reps`
}
