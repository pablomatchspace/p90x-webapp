import { getWorkout, LIBRARY_SUITES, workoutsFor } from '@/lib/shared'
import type { PlaySegment, PlayTimeline } from '../types'

/**
 * Guided timelines for library workouts (E49), written as the moves of the
 * video with their start times. Because every segment knows where it is in the
 * video, the player can run on its own clock or follow the workout's audio.
 */
export interface VideoSpec {
  /** length of the video, mm:ss */
  length: string
  /** where the last move ends, mm:ss */
  end: string
  /** where the clock shown in the video stands at 0:00, mm:ss (INSANITY MAX:30) */
  clock?: string
  sections: {
    name: string
    /** "mm:ss Name", "mm:ss-mm:ss Name" when a pause follows, and "… | cue" */
    moves: string[]
  }[]
}

/** Shorter gaps are the trainer changing moves, not a rest. */
const SHORTEST_REST = 3
const ROW = /^(\d{2}):(\d{2})(?:-(\d{2}):(\d{2}))? ([^|]*?)(?: \| (.+))?$/
const UNLOGGED = /^(warm-?up|cool-?down|stretch)/i
/** A file can be cut a moment short, and a jump can land a moment early. */
const SLACK = 0.5

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const clock = (time: string) => {
  const [minutes, seconds] = time.split(':').map(Number)
  return minutes * 60 + seconds
}

interface Row {
  section: string
  name: string
  cue: string | undefined
  start: number
  end: number | null
}

export function videoTimeline(workoutKey: string, spec: VideoSpec): PlayTimeline {
  const fail = (row: string, why: string): never => {
    throw new Error(`Timeline ${workoutKey}: ${why} in "${row}"`)
  }
  const rows = spec.sections.flatMap(({ name: section, moves }) =>
    moves.map((text): Row => {
      const m = ROW.exec(text)
      if (m === null || m[5].trim() === '') return fail(text, 'no start time or name')
      return {
        section,
        name: m[5].trim(),
        cue: m[6],
        start: Number(m[1]) * 60 + Number(m[2]),
        end: m[3] === undefined ? null : Number(m[3]) * 60 + Number(m[4]),
      }
    }),
  )
  const segments: PlaySegment[] = []
  const seen = new Map<string, number>()
  const push = (segment: Omit<PlaySegment, 'id'>) => {
    const nth = (seen.get(segment.exerciseId) ?? 0) + 1
    seen.set(segment.exerciseId, nth)
    segments.push({ id: `${segment.exerciseId}-${nth}`, ...segment })
  }
  rows.forEach((row, i) => {
    const next = rows[i + 1]?.start ?? clock(spec.end)
    const end = row.end ?? next
    if (end <= row.start || end > next) fail(row.name, 'times out of order')
    const rest = next - end
    push({
      // both sides of a move are one exercise; in the warm-up it is not the logged one
      exerciseId:
        (UNLOGGED.test(row.section) ? 'warm-up-' : '') +
        slug(row.name.replace(/ — (right|left)$/i, '')),
      name: row.name,
      seconds: rest < SHORTEST_REST ? next - row.start : end - row.start,
      at: row.start,
      kind: 'exercise',
      section: row.section,
      ...(row.cue !== undefined ? { cue: row.cue } : {}),
    })
    if (rest >= SHORTEST_REST) {
      push({
        exerciseId: 'rest',
        name: 'Rest',
        ...(rows[i + 1] !== undefined ? { cue: `Up next: ${rows[i + 1].name}` } : {}),
        seconds: rest,
        at: end,
        kind: 'break',
        section: row.section,
      })
    }
  })
  const suite = LIBRARY_SUITES.find((s) => workoutsFor(s).some((w) => w.key === workoutKey))
  return {
    workoutKey,
    title: getWorkout(workoutKey).name,
    source: `docs/requirements/programs/${suite}.md`,
    segments,
    ...(spec.clock !== undefined ? { clockStart: clock(spec.clock) } : {}),
    loggedExerciseIds: [
      ...new Set(
        segments
          .filter((s) => s.kind === 'exercise' && !UNLOGGED.test(s.section))
          .map((s) => s.exerciseId),
      ),
    ],
  }
}

/** Seconds of the audio that were played without a jump, from and to. */
export type Stretch = readonly [from: number, to: number]

const endOf = (s: PlaySegment) => (s.at === undefined ? null : s.at + (s.seconds ?? 0))

/**
 * What the played stretches of a workout's audio say about its moves. A move is
 * done once it was heard up to its end; leaving one of its rounds half-way takes
 * that back until the round is heard after all. Jumping over a move says
 * nothing. `over`: the last move was heard to its end, or as far as the file goes.
 */
export function heardMoves(
  { segments, loggedExerciseIds }: Pick<PlayTimeline, 'segments' | 'loggedExerciseIds'>,
  heard: readonly Stretch[],
  /** the running position; moves ahead of it can still be heard to the end */
  time: number,
  duration: number,
): { done: Set<string>; over: boolean } {
  const done = new Set<string>()
  const left = new Set<string>()
  let over = false
  segments.forEach((segment, i) => {
    const { at, exerciseId } = segment
    if (at === undefined || at >= duration) return
    const last = i === segments.length - 1
    const end = Math.min(endOf(segment) ?? 0, last ? duration : Infinity)
    if (heard.some(([from, to]) => from <= end - SLACK && to >= end - SLACK)) {
      if (segments[i + 1]?.exerciseId !== exerciseId) done.add(exerciseId)
      over = last
    } else if (time >= end && heard.some(([from, to]) => from < end - SLACK && to > at + SLACK)) {
      left.add(exerciseId)
    }
  })
  return {
    done: new Set(loggedExerciseIds.filter((id) => done.has(id) && !left.has(id))),
    over,
  }
}

/**
 * The segment a position in the video (or its audio) falls into, and the
 * seconds left of it. Before the first move that is the first one; null after
 * the last, or when the timeline has no video times.
 */
export function segmentAt(
  timeline: Pick<PlayTimeline, 'segments'>,
  seconds: number,
): { index: number; remaining: number } | null {
  const { segments } = timeline
  const index = segments.findIndex((s) => seconds < (endOf(s) ?? -1))
  if (index === -1) return null
  return { index, remaining: (endOf(segments[index]) ?? 0) - seconds }
}
