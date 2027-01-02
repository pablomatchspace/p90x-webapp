import { describe, expect, it } from 'vitest'
import { getWorkout, LIBRARY, LIBRARY_SUITES } from '@/lib/shared'
import { getTimeline, hasTimeline } from '../index'
import { libraryTimelines, VIDEO_SPECS } from './index'

/** E49 US-206/208: the timeline data against the program files and the videos' lengths. */
const seconds = (time: string) => {
  const [m, s] = time.split(':').map(Number)
  return m * 60 + s
}

describe('library timelines', () => {
  it.each(LIBRARY_SUITES)('%s: every scheduled workout can be logged or played', (suite) => {
    const { template, long } = LIBRARY[suite]
    const keys = new Set([...template, ...(long?.template ?? [])].flatMap((d) => d.workouts))
    const neither = [...keys].filter(
      (key) => getWorkout(key).style === 'completion' && !hasTimeline(key),
    )
    expect(neither).toEqual([])
  })

  it('belong to done / not done workouts, which have no other guided mode', () => {
    for (const t of libraryTimelines) {
      expect(['completion', 'bonus'], t.workoutKey).toContain(getWorkout(t.workoutKey).style)
    }
  })

  it.each(libraryTimelines.map((t) => [t.workoutKey, t] as const))(
    '%s fits its video',
    (key, t) => {
      const spec = VIDEO_SPECS[key]
      const length = seconds(spec.length)
      const minutes = getWorkout(key).minutes ?? 0
      // a recording can go on after the workout (Beast: Cardio ends with advertising)
      const off = Math.min(...[length, seconds(spec.end)].map((s) => Math.abs(s / 60 - minutes)))
      expect(off, 'video length vs program file').toBeLessThan(2)
      const last = t.segments[t.segments.length - 1]
      expect((last.at ?? 0) + (last.seconds ?? 0)).toBeLessThanOrEqual(length)
      const work = t.segments.filter((s) => s.kind === 'exercise')
      const worked = work.reduce((sum, s) => sum + (s.seconds ?? 0), 0)
      expect(worked / length, 'share of the video').toBeGreaterThan(0.45)
      for (const s of work) {
        expect(s.seconds, `${s.name} at ${s.at}`).toBeGreaterThanOrEqual(5)
        expect(s.seconds, `${s.name} at ${s.at}`).toBeLessThanOrEqual(300)
        expect(s.name.replace(/ — (Right|Left)$/, '').length, s.name).toBeLessThanOrEqual(48)
      }
      expect(t.loggedExerciseIds.length).toBeGreaterThan(2)
      expect(new Set(t.segments.map((s) => s.id)).size).toBe(t.segments.length)
      expect(getTimeline(key)).toBe(t)
    },
  )

  it('uses one name per move, so both sides and all rounds count as one', () => {
    for (const t of libraryTimelines) {
      const sides = t.segments.filter((s) => / [—–-] ?(r|l)\b/i.test(s.name))
      expect(sides, t.workoutKey).toEqual([])
    }
    expect(Object.keys(LIBRARY)).toEqual([...LIBRARY_SUITES])
  })
})
