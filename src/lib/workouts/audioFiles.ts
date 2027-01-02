import { LIBRARY, LIBRARY_SUITES, workouts, workoutsFor, type ProgramSuite } from '@/lib/shared'

/**
 * Which workout an audio file belongs to (E48), by its name alone: a phone's
 * file picker hands over no folder. File systems forbid some characters that
 * workout names have, so only letters and digits are compared.
 */
const plain = (name: string) =>
  name
    .toLowerCase()
    .replaceAll('&', ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, '')

const stem = (fileName: string) => fileName.replace(/\.[^.]*$/, '').replace(/\s*\(\d+\)$/, '')

/** Two programs can both have a "Chest 1": a file can carry its program's name in front (E52). */
const PROGRAM_NAMES: [ProgramSuite, string][] = [
  ['p90x', 'P90X'],
  ['gennext', 'P90X Generation Next'],
  ...LIBRARY_SUITES.map((suite): [ProgramSuite, string] => [suite, LIBRARY[suite].label]),
]

/**
 * The workout of the program named in front, else the running program's workout
 * of that name, else the only workout of any program that has it, else null.
 */
export function matchAudioFile(fileName: string, suite: ProgramSuite): string | null {
  const wanted = plain(stem(fileName))
  if (wanted === '') return null
  const named = (list: typeof workouts) =>
    list.filter((w) => w.style !== 'rest' && plain(w.name) === wanted)
  const titled = PROGRAM_NAMES.flatMap(([id, program]) =>
    workoutsFor(id).filter((w) => w.style !== 'rest' && plain(program + w.name) === wanted),
  )
  if (titled.length === 1) return titled[0].key
  const own = named(workoutsFor(suite))
  const found = own.length > 0 ? own : named(workouts)
  return found.length === 1 ? found[0].key : null
}
