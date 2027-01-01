import type { Pt } from '@/lib/shared'
import { diffDays } from '@/lib/shared'
import { progressTracksFor, type ProgramSuite, type WorkoutDef } from '@/lib/shared'
import { sessionsByDay, workoutTotalTrend } from '@/lib/workouts'
import { materialize } from '@/lib/schedule'
import { bodyValue, type BodyOutcomeKey, type RoundData } from './roundReport'

/**
 * Round-over-round comparison (E28 US-146). Two rounds never share calendar
 * dates, so each series is re-based onto a round-relative x-axis:
 *
 *  - body metrics by **day of round** (1 = start date), which survives
 *    different start dates and lets weigh-ins line up day-for-day;
 *  - workout net totals by **occurrence index** (1st…nth time the workout
 *    came up), which survives reschedules — a skipped week shifts dates but
 *    not the occurrence count.
 *
 * Values are canonical units (kg / fraction), same convention as the report;
 * unlogged occurrences stay null so the chart shows a gap, not a zero.
 */

/**
 * One body metric across a round, x = day of round (1-based). Bounded to the
 * round's own calendar span (day 1 through its last program day) — `bodyLog`
 * isn't tied to the schedule, so pre-day-1 history or post-round weigh-ins
 * (still logging while deciding whether to archive) would otherwise plot
 * outside the round they're being compared within.
 */
export function bodySeriesByDay(data: RoundData, key: BodyOutcomeKey): Pt[] {
  const schedule = materialize(data.program, data.startDate, data.scheduleOps)
  const lastDay = diffDays(data.startDate, schedule.lastProgramDate) + 1
  const points: Pt[] = []
  for (const entry of data.bodyLog) {
    const day = diffDays(data.startDate, entry.date) + 1
    if (day < 1 || day > lastDay) continue
    const value = bodyValue(key, entry, data.snapshot)
    if (value === null) continue
    points.push({ x: day, y: value })
  }
  return points
}

/** The progress track (a workout, or a rolling program's group) behind a comparison key. */
export function comparedTrack(suite: ProgramSuite, key: string): WorkoutDef {
  const track = progressTracksFor(suite).find((t) => t.key === key)
  if (track === undefined) throw new Error(`Unknown progress track: ${key}`)
  return track
}

/** A track's session net totals across a round, x = occurrence index (1-based). */
export function netSeriesByOccurrence(data: RoundData, key: string): Pt[] {
  const schedule = materialize(data.program, data.startDate, data.scheduleOps)
  const track = comparedTrack(data.program.suite, key)
  const sessions = sessionsByDay(data.workoutLogs, track.members ?? [track.key])
  const { totals } = workoutTotalTrend(schedule, track, sessions, data.snapshot.scoring)
  return totals.map((total, i) => ({ x: i + 1, y: total }))
}

/**
 * Track keys with at least one logged net total in either round (both of the same suite, E33).
 * The nth session of a track of several videos is the same video only on the same calendar,
 * so the 50-day and the 100-day INSANITY cannot be compared on those (E47).
 */
export function comparableWorkouts(a: RoundData, b: RoundData): string[] {
  return progressTracksFor(a.program.suite)
    .filter((track) => track.members === undefined || a.program.variant === b.program.variant)
    .filter((track) =>
      [a, b].some((data) =>
        netSeriesByOccurrence(data, track.key).some((point) => point.y !== null),
      ),
    )
    .sort((x, y) => x.name.localeCompare(y.name))
    .map((track) => track.key)
}
