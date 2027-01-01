import { describe, expect, it } from 'vitest'
import { workoutsFor, type ProgramSuite } from '@/lib/shared'
import { LIBRARY_SUITES } from '@/lib/shared'
import { matchAudioFile } from './audioFiles'

/** E48 US-203: which workout is this file? */
const SUITES: ProgramSuite[] = ['p90x', 'gennext', ...LIBRARY_SUITES]

/** How the athlete's own files are named: the workout's name without characters Windows forbids. */
const fileName = (name: string) =>
  `${name.replaceAll(': ', ' - ').replaceAll('/', '-').replaceAll(':', ' -')}.mp3`

describe('matchAudioFile', () => {
  it.each(SUITES)('finds every workout of %s by its file name', (suite) => {
    for (const workout of workoutsFor(suite)) {
      if (workout.style === 'rest') continue
      expect(matchAudioFile(fileName(workout.name), suite), workout.name).toBe(workout.key)
    }
  })

  it('ignores case, punctuation, the file type and a download counter', () => {
    expect(matchAudioFile('chest and back (1).M4A', 'p90x')).toBe('chest-back')
    expect(matchAudioFile('CHEST & BACK.mp3', 'p90x')).toBe('chest-back')
    expect(matchAudioFile('W1D1 Chest_Triceps_ 50_50.mp3', 'liift4')).toBe('l4-w1d1')
  })

  it('prefers the running program when two programs share a name', () => {
    expect(matchAudioFile('Abs.mp3', 'max-built')).toBe('mb-abs')
    expect(matchAudioFile('Abs.mp3', 'ten-max-built')).toBe('mt-abs')
  })

  it('knows files of other programs by a name only one of them has', () => {
    expect(matchAudioFile('CVX.mp3', 'p90x')).toBe('x3-cvx')
    expect(matchAudioFile('Abs.mp3', 'p90x')).toBeNull()
  })

  it('leaves unknown files and rest days alone', () => {
    expect(matchAudioFile('holiday song.mp3', 'p90x')).toBeNull()
    expect(matchAudioFile('Rest.mp3', 'p90x')).toBeNull()
    expect(matchAudioFile('.mp3', 'p90x')).toBeNull()
  })
})
