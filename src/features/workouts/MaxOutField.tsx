import { useEffect, useRef, useState } from 'react'
import { compareISO, formatLong, getWorkout, type ISODate, type Session } from '@/lib/shared'
import { setMaxOutTime } from '@/state/actions'
import { useMaxOutTimes } from '@/state/selectors'
import { mmss } from './timerUtils'

interface Time {
  min: string
  sec: string
}
const secondsOf = ({ min, sec }: Time) => Number(min) * 60 + Number(sec)
/** two digits; the last ones win, so typing behind a "00" works as well as over it */
const digits = (text: string) => text.replace(/\D/g, '').slice(-2)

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
  const [draft, setDraft] = useState<Time | null>(null)
  /** a draft without minutes is half typed or half cleared: stored when the field is left */
  const unstored = useRef<Time | null>(null)
  const secBox = useRef<HTMLInputElement>(null)
  const value = session?.maxOut
  const shown: Time =
    draft ??
    (value === undefined
      ? { min: '', sec: '' }
      : { min: String(Math.floor(value / 60)), sec: String(value % 60).padStart(2, '0') })

  const store = (time: Time) => setMaxOutTime(workoutKey, programDayId, secondsOf(time))
  const type = (time: Time) => {
    setDraft(time)
    unstored.current = time.min === '' ? time : null
    if (time.min !== '') store(time)
  }
  // also when the page is left without leaving the field, as with the back gesture
  useEffect(
    () => () => {
      const time = unstored.current
      if (time !== null) setMaxOutTime(workoutKey, programDayId, secondsOf(time))
    },
    [workoutKey, programDayId],
  )

  /** "12.30" and "1230" work in the first box as well */
  const typeMinutes = (text: string) => {
    const [first, rest] = text.split(/[.,:]/)
    const typed = first.replace(/\D/g, '')
    const more = typed.slice(2) + (rest ?? '')
    type({ min: typed.slice(0, 2), sec: more === '' ? shown.sec : digits(shown.sec + more) })
    if (rest !== undefined) secBox.current?.focus()
  }

  const box = (part: keyof Time, label: string) => (
    <label className="flex items-center gap-1">
      <input
        ref={part === 'sec' ? secBox : undefined}
        type="text"
        inputMode="numeric"
        aria-label={`Max Out ${label}`}
        value={shown[part]}
        onFocus={(e) => e.target.select()}
        onClick={(e) => e.currentTarget.select()}
        onChange={(e) =>
          part === 'min'
            ? typeMinutes(e.target.value)
            : type({ ...shown, sec: digits(e.target.value) })
        }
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
        if (e.currentTarget.contains(e.relatedTarget)) return
        if (unstored.current !== null) store(unstored.current)
        unstored.current = null
        setDraft(null)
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
