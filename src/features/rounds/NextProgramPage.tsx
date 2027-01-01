import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Page } from '@/components/Page'
import { suggestedNextStart } from '@/lib/schedule'
import { compareISO, formatLong, isISODate, todayISO, type ProgramRef } from '@/lib/shared'
import { ProgramPicker } from '@/features/start/ProgramPicker'
import { setNextProgram } from '@/state/actions'
import { useSchedule, useSettings } from '@/state/selectors'

/**
 * Plan what comes after the running program (E50). Nothing starts by itself:
 * the plan pre-fills the start screen once the running program is finished.
 */
export function NextProgramPage() {
  const { nextProgram, program: running } = useSettings()
  const schedule = useSchedule()
  const navigate = useNavigate()
  const lastDay = schedule?.lastProgramDate ?? null
  const [date, setDate] = useState(() => {
    const today = todayISO()
    return nextProgram?.startDate ?? suggestedNextStart(lastDay ?? today, today)
  })
  const [program, setProgram] = useState<ProgramRef>(nextProgram?.program ?? running)
  const valid = isISODate(date)
  const overlaps = valid && lastDay !== null && compareISO(date, lastDay) <= 0

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!valid) return
    setNextProgram({ program, startDate: date })
    navigate('/rounds')
  }

  return (
    <Page title="Next program" subtitle="Plan what comes after this one">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Card>
          <h2 className="text-base font-semibold">When does it start?</h2>
          <input
            type="date"
            aria-label="Planned start date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-3 min-h-11 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
          <p
            className={`mt-2 text-sm ${!valid || overlaps ? 'text-amber-700 dark:text-amber-500' : 'text-zinc-500 dark:text-zinc-400'}`}
          >
            {!valid
              ? 'Pick a valid date to continue.'
              : overlaps
                ? `${formatLong(date)} is before your running program ends (${formatLong(lastDay)}).`
                : `Day 1 would be ${formatLong(date)}. You can still change it when you start.`}
          </p>
        </Card>
        <Card>
          <h2 className="text-base font-semibold">Which program?</h2>
          <ProgramPicker value={program} onChange={setProgram} />
        </Card>
        <div>
          <button
            type="submit"
            disabled={!valid}
            className="inline-flex min-h-11 items-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save plan
          </button>
        </div>
      </form>
    </Page>
  )
}
