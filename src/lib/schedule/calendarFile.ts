import { compareISO, getWorkout, programLabel, type ISODate } from '@/lib/shared'
import type { ProgramDay, Schedule } from './materialize'

/**
 * The program as an iCalendar file (E50, RFC 5545): one event per training day,
 * so the phone's own calendar can remind the athlete. A web page cannot wake
 * the phone by itself. Times are local without a time zone — 07:00 stays 07:00
 * on a trip — and an event keeps its id when its day moves.
 */
export interface CalendarFileOptions {
  /** first date to include */
  from: ISODate
  /** local start time, HH:MM */
  time: string
  /** minutes before the start; null = no reminder */
  reminderMinutes: number | null
  /** creation time as YYYYMMDDTHHMMSSZ */
  stamp: string
  /** length of a workout; undefined = not known */
  minutesOf: (workoutKey: string) => number | undefined
}

const DEFAULT_MINUTES = 60

const trainingKeys = (day: ProgramDay) =>
  day.workouts.filter((key) => getWorkout(key).style !== 'rest')

/** Training days from a date on — rest days and skipped days need no reminder. */
export function upcomingWorkoutDays(schedule: Schedule, from: ISODate): ProgramDay[] {
  return schedule.days.filter(
    (day): day is ProgramDay =>
      day.kind === 'program' && compareISO(day.date, from) >= 0 && trainingKeys(day).length > 0,
  )
}

const escapeText = (text: string) => text.replace(/[\\;,]/g, '\\$&').replaceAll('\n', '\\n')

/** A content line may have at most 75 bytes; the rest continues after a space. */
export function foldLine(line: string): string {
  const encoder = new TextEncoder()
  let out = ''
  let used = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (used + size > 75) {
      out += '\r\n '
      used = 1
    }
    out += char
    used += size
  }
  return out
}

export function calendarFile(schedule: Schedule, options: CalendarFileOptions): string {
  const { suite, variant } = schedule.program
  const label = programLabel(schedule.program)
  const events = upcomingWorkoutDays(schedule, options.from).flatMap((day) => {
    const keys = trainingKeys(day)
    const title = keys.map((key) => getWorkout(key).name).join(' + ')
    const minutes = keys.reduce((sum, key) => sum + (options.minutesOf(key) ?? DEFAULT_MINUTES), 0)
    return [
      'BEGIN:VEVENT',
      `UID:${schedule.startDate}-${suite}-${variant}-${day.programDayId}@powertracker`,
      `DTSTAMP:${options.stamp}`,
      `DTSTART:${day.date.replaceAll('-', '')}T${options.time.replace(':', '')}00`,
      `DURATION:PT${minutes}M`,
      `SUMMARY:${escapeText(title)}`,
      `DESCRIPTION:${escapeText(`${label} · Day ${day.day} of ${schedule.programDays} · Week ${day.week}`)}`,
      ...(options.reminderMinutes === null
        ? []
        : [
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            `DESCRIPTION:${escapeText(title)}`,
            `TRIGGER:-PT${options.reminderMinutes}M`,
            'END:VALARM',
          ]),
      'END:VEVENT',
    ]
  })
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PowerTracker//Workout schedule//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeText(label)}`,
    ...events,
    'END:VCALENDAR',
    '',
  ]
    .map(foldLine)
    .join('\r\n')
}
