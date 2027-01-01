import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card, Page } from '@/components/Page'
import {
  compareISO,
  formatLong,
  isISODate,
  programLabel,
  todayISO,
  type ProgramRef,
} from '@/lib/shared'
import { startProgram } from '@/state/actions'
import { useReadyPlan, useRoundOpen, useSettings } from '@/state/selectors'
import { ProgramPicker } from './ProgramPicker'

const primaryButton =
  'inline-flex min-h-11 items-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50'
const secondaryButton =
  'inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'

/**
 * The no-import entry path (US-085): pick a start date, pick a program, go. Body
 * stats and targets stay optional — the schedule only needs the date, and Settings
 * covers the rest whenever the user gets to it.
 */
export function StartPage() {
  const settings = useSettings()
  const navigate = useNavigate()
  // E50: the planned program is the starting point; a planned date in the past is today
  const planned = useReadyPlan()
  /** logs without a start date: only the date is missing, the program stays */
  const open = useRoundOpen()
  const [date, setDate] = useState(() => {
    if (open) return '' // today would move every logged day; only the athlete knows the old date
    const today = todayISO()
    return planned !== null && compareISO(planned.startDate, today) > 0 ? planned.startDate : today
  })
  const [program, setProgram] = useState<ProgramRef>(planned?.program ?? settings.program)

  // Landing here with a program already running (typed URL, back button): never
  // clobber it. Changing day 1 belongs in Settings, which confirms the shift.
  if (settings.startDate !== null) {
    return (
      <Page title="Start a program" subtitle="You already have one running">
        <Card>
          <h2 className="font-semibold">Program already started</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Day 1 is {formatLong(settings.startDate)}. You can move the start date in Settings. To
            start another program, archive this round on Rounds first.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/today" className={primaryButton}>
              Go to Today
            </Link>
            <Link to="/more/settings" className={secondaryButton}>
              Open Settings
            </Link>
          </div>
        </Card>
      </Page>
    )
  }

  const valid = date !== '' && isISODate(date)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!valid) return
    startProgram(date, program)
    navigate('/today')
  }

  return (
    <Page
      title={open ? 'Set the start date' : 'Start a program'}
      subtitle={open ? 'Your logs are still here' : 'One date is all it takes'}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Card>
          <h2 className="text-base font-semibold">When is day 1?</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {open
              ? 'Pick the date of the first workout of this round. Every log moves with it.'
              : 'Pick the date of your first workout. Past dates are fine — you’ll land mid-program.'}
          </p>
          <input
            type="date"
            aria-label="Start date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-3 min-h-11 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
          {valid ? (
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Day 1 lands on <span className="font-medium">{formatLong(date)}</span>.
            </p>
          ) : (
            <p className="mt-2 text-sm text-amber-700 dark:text-amber-500">
              Pick a valid date to continue.
            </p>
          )}
        </Card>

        <Card>
          <h2 className="text-base font-semibold">
            {open ? `Going on with ${programLabel(program)}` : 'Which program?'}
          </h2>
          {open ? null : <ProgramPicker value={program} onChange={setProgram} />}
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            {open
              ? 'The logs of this round are still here. To start another program, set the date first, then archive the round on Rounds.'
              : 'The program is locked for the round — to change it later, complete or delete the round on Rounds.'}
          </p>
        </Card>

        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={!valid} className={primaryButton}>
              {open ? 'Go on' : 'Start program'}
            </button>
            <Link to="/more/data" className={secondaryButton}>
              Import data instead
            </Link>
          </div>
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            Height, weight and targets are optional — add them any time under More &rarr; Settings.
            Everything stays on this device.
          </p>
        </Card>
      </form>
    </Page>
  )
}
