import { describe, expect, it } from 'vitest'
import { LIBRARY_SUITES, workoutsFor } from '@/lib/shared'
import { findGear, gearFor, gearForWorkouts, gearLabel, GEAR_LABELS, type GearId } from './gear'

const everyKey = [...new Set([...workoutsFor('p90x'), ...workoutsFor('gennext')].map((w) => w.key))]

describe('gearFor', () => {
  it('has an entry for every workout of every suite (new workouts cannot ship without one)', () => {
    for (const key of everyKey) expect(() => gearFor(key), key).not.toThrow()
  })

  it('only uses gear that has a label', () => {
    for (const key of everyKey) {
      for (const id of gearFor(key)) expect(GEAR_LABELS[id], `${key}:${id}`).toBeTruthy()
    }
  })

  it('lists the pull-up bar for Back & Biceps and Generation Next Pull Strength', () => {
    expect(gearFor('back-biceps')).toContain('pull-up-bar')
    expect(gearFor('gn-pull-strength')).toContain('pull-up-bar')
  })

  it('asks for no dumbbells where the video has none (INSANITY: Unhinged)', () => {
    const bodyweight = [1, 2, 3, 4, 5, 6].map((n) => `iu-engine-${n}`)
    for (const key of [
      ...bodyweight,
      'iu-primer-endurance',
      'iu-primer-bodyweight',
      'iu-primer-liit',
      'iu-overdrive-4',
      'iu-overdrive-5',
      'iu-overdrive-6',
      'iu-recovery-1',
      'iu-recovery-2',
    ]) {
      expect(gearFor(key), key).toEqual(['mat'])
    }
    expect(gearFor('iu-overdrive-1')).toContain('dumbbells')
  })

  it('needs no gear for Kenpo X, Cardio Boxing and rest days', () => {
    expect(gearFor('kenpo-x')).toEqual([])
    expect(gearFor('gn-cardio-boxing')).toEqual([])
    expect(gearFor('rest')).toEqual([])
  })

  it('reads Generation Next gear from the requirements doc (foam roller, bench)', () => {
    expect(gearFor('gn-active-flexibility')).toContain('foam-roller')
    expect(gearFor('gn-bonus-shoulders')).toEqual(['dumbbells', 'bench'])
  })

  it('throws for an unknown workout key', () => {
    expect(() => gearFor('nope')).toThrow()
  })
})

describe('library gear (E43)', () => {
  it('comes from the program file, in display order and with a label', () => {
    expect(findGear('bb-build-legs')).toEqual(['dumbbells', 'ez-bar', 'bench'])
    for (const suite of LIBRARY_SUITES) {
      for (const w of workoutsFor(suite)) {
        for (const id of findGear(w.key) ?? [])
          expect(GEAR_LABELS[id], `${w.key}:${id}`).toBeTruthy()
      }
    }
  })

  it('stays silent when the sources name no gear, and a rest day needs none', () => {
    expect(findGear('x2-plyocide')).toBeNull()
    expect(findGear('rest-day')).toEqual([])
  })
})

describe('gearForWorkouts', () => {
  it('unions gear across workouts in vocabulary order without duplicates', () => {
    const ids: GearId[] = gearForWorkouts(['back-biceps', 'chest-back', 'ab-ripper-x'])
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(expect.arrayContaining(['pull-up-bar', 'dumbbells', 'mat']))
    expect(ids).toEqual(Object.keys(GEAR_LABELS).filter((id) => ids.includes(id as GearId)))
  })

  it('skips a key with no entry instead of throwing', () => {
    expect(findGear('nope')).toBeNull()
    expect(gearForWorkouts(['nope', 'ab-ripper-x'])).toEqual(['mat'])
  })

  it('is empty when no workout needs gear', () => {
    expect(gearForWorkouts(['rest', 'kenpo-x'])).toEqual([])
  })
})

describe('gearLabel', () => {
  it('returns the human label', () => {
    expect(gearLabel('pull-up-bar')).toBe('Pull-up bar')
  })
})
