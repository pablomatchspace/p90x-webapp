import { describe, expect, it } from 'vitest'
import { segmentAt, videoTimeline, type VideoSpec } from './build'

/** E49 US-206: a video's moves by their start times → a guided timeline that can follow the audio. */
const SPEC: VideoSpec = {
  length: '10:00',
  end: '04:10',
  sections: [
    { name: 'Warm-Up', moves: ['01:00 Jumping Jack', '01:30 Side Lunge — Right'] },
    {
      name: 'Round 1',
      moves: [
        '02:00-02:40 Press Jack | Light weight, soft knees',
        '03:00 Side Lunge — Right',
        '03:30 Side Lunge — Left',
      ],
    },
    { name: 'Cool-Down', moves: ['04:00 Forward Fold'] },
  ],
}
const timeline = videoTimeline('x3-cvx', SPEC)

describe('videoTimeline', () => {
  it('turns start times into lengths; a move ends where the next one starts', () => {
    expect(timeline.segments.map((s) => [s.name, s.seconds, s.at])).toEqual([
      ['Jumping Jack', 30, 60],
      ['Side Lunge — Right', 30, 90],
      ['Press Jack', 40, 120],
      ['Rest', 20, 160],
      ['Side Lunge — Right', 30, 180],
      ['Side Lunge — Left', 30, 210],
      ['Forward Fold', 10, 240],
    ])
  })

  it('fills a pause in the video with a break, so the total matches the video', () => {
    const rest = timeline.segments[3]
    expect(rest).toMatchObject({
      kind: 'break',
      exerciseId: 'rest',
      section: 'Round 1',
      cue: 'Up next: Side Lunge — Right',
    })
    const total = timeline.segments.reduce((sum, s) => sum + (s.seconds ?? 0), 0)
    expect(total).toBe(250 - 60)
  })

  it('keeps the coaching cue and gives every segment its own id', () => {
    expect(timeline.segments[2].cue).toBe('Light weight, soft knees')
    const ids = timeline.segments.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('logs each move once, both sides together, without warm-up and cool-down', () => {
    expect(timeline.loggedExerciseIds).toEqual(['press-jack', 'side-lunge'])
  })

  it('takes name and source from the program', () => {
    expect(timeline).toMatchObject({
      workoutKey: 'x3-cvx',
      title: 'CVX',
      source: 'docs/requirements/programs/p90x3.md',
    })
  })

  it.each([
    ['moves out of order', ['02:00 A', '01:00 B']],
    ['no start time', ['A']],
    ['no name', ['01:00 ']],
    ['an end before the start', ['02:00-01:30 A']],
    ['an end after the next start', ['01:00-02:30 A', '02:00 B']],
  ])('refuses %s', (_what, moves) => {
    const bad = { length: '10:00', end: '09:00', sections: [{ name: 'Main', moves }] }
    expect(() => videoTimeline('x3-cvx', bad)).toThrow(/x3-cvx/)
  })
})

describe('segmentAt — where the audio is', () => {
  it('finds the running move and what is left of it', () => {
    expect(segmentAt(timeline, 120)).toEqual({ index: 2, remaining: 40 })
    expect(segmentAt(timeline, 159.5)).toEqual({ index: 2, remaining: 0.5 })
    expect(segmentAt(timeline, 165)).toEqual({ index: 3, remaining: 15 })
  })

  it('waits at the first move during the introduction, and is over after the last one', () => {
    expect(segmentAt(timeline, 10)).toEqual({ index: 0, remaining: 80 })
    expect(segmentAt(timeline, 250)).toBeNull()
  })

  it('is null for a timeline without video times', () => {
    const untimed = { ...timeline, segments: timeline.segments.map(({ at: _at, ...s }) => s) }
    expect(segmentAt(untimed, 120)).toBeNull()
  })
})
