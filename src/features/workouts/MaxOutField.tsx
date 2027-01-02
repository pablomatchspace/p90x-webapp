import { useState } from 'react'
import { compareISO, formatLong, getWorkout, type ISODate, type Session } from '@/lib/shared'
import { setMaxOutTime } from '@/state/actions'
import { useMaxOutTimes } from '@/state/selectors'
import { mmss } from './timerUtils'

/** the last digits win, so typing behind a "00" works as well as over it */
const digits = (text: string, max: number) => text.replace(/\D/g, '').slice(-max)

/**
 * E52: INSANITY MAX:30's own measure — what the clock in the video showed at the
 * first break, in the two boxes of the official calendar, next to the time to beat.
 */
export function MaxOutField({
  workoutKey,
  programDayId,
  date,
  session,
}: {
  workoutKey: string
  programDayId: string
  date: ISODate
  session: Session | undefined
}) {
  const before = useMaxOutTimes(workoutKey).filter((t) => compareISO(t.date, date) < 0)
  // what is being typed, so "07" and an emptied box survive until the field is left
  const [draft, setDraft] = useState<{ min: string; sec: string } | null>(null)
  const value = session?.maxOut
  const shown =
    draft ??
    (value === undefined
      ? { min: '', sec: '' }
      : { min: String(Math.floor(value / 60)), sec: String(value % 60).padStart(2, '0') })

  const box = (part: 'min' | 'sec', label: string) => (
    <label className="flex items-center gap-1">
      <input
        type="text"
        inputMode="numeric"
        aria-label={`Max Out ${label}`}
        value={shown[part]}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const next = { ...shown, [part]: digits(e.target.value, part === 'min' ? 3 : 2) }
          setDraft(next)
          setMaxOutTime(workoutKey, programDayId, Number(next.min) * 60 + Number(next.sec))
        }}
        className="h-11 w-14 rounded-lg border border-zinc-300 bg-white text-center text-sm font-medium tabular-nums focus:border-red-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
      />
      <span className="text-xs text-zinc-500 dark:text-zinc-400">{part}</span>
    </label>
  )

  return (
    <div
      role="group"
      aria-label={`Max Out time, ${getWorkout(workoutKey).name}, ${formatLong(date)}`}
      // not between the two boxes: the other one would jump to "00" under the finger
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDraft(null)
      }}
      className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1"
    >
      <span className="text-sm font-medium">Max Out time</span>
      {box('min', 'minutes')}
      {box('sec', 'seconds')}
      {before.length > 0 ? (
        <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
          Last {mmss(before[before.length - 1].seconds)} · best{' '}
          {mmss(Math.max(...before.map((t) => t.seconds)))}
        </span>
      ) : null}
    </div>
  )
}
