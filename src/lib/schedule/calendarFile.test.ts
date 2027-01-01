import { describe, expect, it } from 'vitest'
import { getWorkout } from '@/lib/shared'
import { calendarFile, foldLine, upcomingWorkoutDays } from './calendarFile'
import { materialize } from './materialize'
import { newSkipOp } from './ops'

/** E50 US-210: the program as an iCalendar file (RFC 5545). */
const schedule = materialize({ suite: 'max-built', variant: 'standard' }, '2026-01-05', [])
const options = {
  from: '2026-01-05',
  time: '07:00',
  reminderMinutes: 15,
  stamp: '20260101T080000Z',
  minutesOf: (key: string) => getWorkout(key).minutes,
}
const lines = (text: string) => text.replaceAll('\r\n ', '').split('\r\n')
const events = (text: string) => text.split('BEGIN:VEVENT').slice(1)

describe('upcomingWorkoutDays', () => {
  it('has every training day from the given date on, no rest days', () => {
    expect(upcomingWorkoutDays(schedule, '2026-01-05')).toHaveLength(45)
    const fromDay5 = upcomingWorkoutDays(schedule, '2026-01-09')
    expect(fromDay5[0]).toMatchObject({ date: '2026-01-09', day: 5 })
    expect(fromDay5).toHaveLength(42)
    expect(upcomingWorkoutDays(schedule, '2026-12-01')).toEqual([])
  })
})

describe('calendarFile', () => {
  const text = calendarFile(schedule, options)

  it('is one calendar with one event per training day', () => {
    expect(text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(events(text)).toHaveLength(45)
  })

  it('puts the workout at the chosen local time, as long as its video', () => {
    const first = lines(events(text)[0])
    expect(first).toContain('SUMMARY:Chest 1')
    expect(first).toContain('DTSTART:20260105T070000')
    expect(first).toContain('DURATION:PT40M')
    expect(first).toContain('DESCRIPTION:MAX BUILT · Day 1 of 63 · Week 1')
    expect(first).toContain('DTSTAMP:20260101T080000Z')
  })

  it('reminds as many minutes before as chosen, or not at all', () => {
    expect(lines(events(text)[0])).toContain('TRIGGER:-PT15M')
    const atStart = calendarFile(schedule, { ...options, reminderMinutes: 0 })
    expect(lines(events(atStart)[0])).toContain('TRIGGER:-PT0M')
    const none = calendarFile(schedule, { ...options, reminderMinutes: null })
    expect(none).not.toContain('BEGIN:VALARM')
  })

  it('keeps an event’s id when the day moves, so a second import updates it', () => {
    const uid = (t: string, i: number) => lines(events(t)[i]).find((l) => l.startsWith('UID:'))
    const skip = newSkipOp('2026-01-06', 't')
    const moved = calendarFile(materialize(schedule.program, schedule.startDate, [skip]), options)
    expect(uid(moved, 1)).toBe(uid(text, 1))
    expect(lines(events(moved)[1])).toContain('DTSTART:20260107T070000')
    expect(new Set(events(text).map((_e, i) => uid(text, i))).size).toBe(45)
  })

  it('joins several workouts of a day, adds their minutes, and counts an unknown length as an hour', () => {
    const p90x = materialize({ suite: 'p90x', variant: 'classic' }, '2026-01-05', [])
    const abs = (key: string) => (key === 'ab-ripper-x' ? 16 : undefined)
    const first = lines(events(calendarFile(p90x, { ...options, minutesOf: abs }))[0])
    expect(first).toContain('SUMMARY:Chest & Back + Ab Ripper X')
    expect(first).toContain('DURATION:PT76M')
  })

  it('escapes text as the format asks', () => {
    const p90x = materialize({ suite: 'p90x', variant: 'classic' }, '2026-02-02', [])
    const file = calendarFile(p90x, options)
    expect(lines(file).some((l) => l.startsWith('SUMMARY:Chest\\, Shoulders'))).toBe(true)
  })

  it('folds a line longer than 75 bytes, without cutting a character in two', () => {
    const line = `SUMMARY:${'Übung · '.repeat(20)}`
    const folded = foldLine(line).split('\r\n')
    expect(folded.length).toBeGreaterThan(2)
    for (const part of folded) {
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75)
    }
    expect(folded.slice(1).every((part) => part.startsWith(' '))).toBe(true)
    expect(folded.map((part, i) => (i === 0 ? part : part.slice(1))).join('')).toBe(line)
    expect(foldLine('SUMMARY:Short')).toBe('SUMMARY:Short')
  })
})
