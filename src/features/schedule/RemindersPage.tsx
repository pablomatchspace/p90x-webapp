import { useState } from 'react'
import { CalendarArrowDown } from 'lucide-react'
import { NoProgramCard } from '@/components/NoProgramCard'
import { Card, Page } from '@/components/Page'
import { workoutMinutes } from '@/lib/nutrition'
import { calendarFile, upcomingWorkoutDays } from '@/lib/schedule'
import { formatLong, todayISO } from '@/lib/shared'
import { useSchedule, useSettings } from '@/state/selectors'

const REMINDERS: { value: string; minutes: number | null; label: string }[] = [
  { value: '0', minutes: 0, label: 'At the start' },
  { value: '15', minutes: 15, label: '15 minutes before' },
  { value: '30', minutes: 30, label: '30 minutes before' },
  { value: '60', minutes: 60, label: '1 hour before' },
  { value: 'none', minutes: null, label: 'No reminder' },
]

const field =
  'mt-1 block min-h-11 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950'

/**
 * Workout reminders through the phone's calendar (E50). The app has no server
 * that could wake the phone, so it hands the schedule to an app that can.
 */
export function RemindersPage() {
  const schedule = useSchedule()
  const { yoga } = useSettings()
  const [time, setTime] = useState('07:00')
  const [reminder, setReminder] = useState('0')
  if (schedule === null) {
    return (
      <Page title="Reminders" subtitle="Your workouts in your calendar">
        <NoProgramCard hint="Start a program first, then put its workouts into your calendar." />
      </Page>
    )
  }
  const today = todayISO()
  const days = upcomingWorkoutDays(schedule, today)

  function download() {
    if (schedule === null) return
    const text = calendarFile(schedule, {
      from: today,
      time,
      reminderMinutes: REMINDERS.find((r) => r.value === reminder)?.minutes ?? null,
      // Yoga X can be set to the 30-minute P90X3 one
      minutesOf: (key) => (key === 'yoga-x' && yoga === 'x3' ? 30 : workoutMinutes(key)),
      stamp: `${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`,
    })
    const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `workouts-${schedule.program.suite}.ics`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Page title="Reminders" subtitle="Your workouts in your calendar">
      <Card>
        {days.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            This program has no workouts left.
          </p>
        ) : (
          <>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {days.length} {days.length === 1 ? 'workout' : 'workouts'} from{' '}
              {formatLong(days[0].date)} to {formatLong(days[days.length - 1].date)}. Rest days are
              left out.
            </p>
            <div className="mt-3 flex flex-wrap gap-4">
              <label className="text-sm font-medium">
                Workout time
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={field}
                />
              </label>
              <label className="text-sm font-medium">
                Reminder
                <select
                  value={reminder}
                  onChange={(e) => setReminder(e.target.value)}
                  className={field}
                >
                  {REMINDERS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="button"
              disabled={time === ''}
              onClick={download}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              <CalendarArrowDown className="h-4 w-4" aria-hidden /> Download calendar file
            </button>
          </>
        )}
      </Card>
      <Card>
        <h2 className="text-base font-semibold">How to use the file</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-500 dark:text-zinc-400">
          <li>
            <strong className="font-medium">Most calendar apps:</strong> open the file and add the
            events.
          </li>
          <li>
            <strong className="font-medium">Google Calendar:</strong> on a computer, go to
            calendar.google.com → Settings → Import &amp; export. The events then show on your
            phone. Google may use its own default reminder instead of the one above.
          </li>
          <li>
            Import into a separate calendar, for example “Workouts”. Then you can hide or delete all
            of them at once.
          </li>
          <li>
            After you reschedule, download the file again and import it once more. If you moved day
            1 of the program, delete the old events first.
          </li>
        </ul>
      </Card>
    </Page>
  )
}
