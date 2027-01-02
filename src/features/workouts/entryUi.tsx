import type { CatalogExercise } from '@/lib/shared'
import { previousValue } from '@/lib/schedule'
import { earlierValue, type EarlierSessions } from '@/lib/rounds'
import type { ProgramDay } from '@/lib/schedule'
import type { Session } from '@/lib/shared'
import { setRoundValue } from '@/state/actions'
import { fieldAria, mainLabel, roundNumber, SECONDARY_LABELS } from './entryLabels'
import { NumberField } from './NumberField'

/**
 * The editable rounds of one exercise in one session — shared by the grid and
 * focus mode. Ghost prefill comes from the latest earlier occurrence with data
 * (US-042), else from the move's earlier sessions anywhere (E46); the round-2
 * header tints red/green with the drop verdict for Excel color parity (US-041).
 */
export function RoundInputs({
  workoutKey,
  exercise,
  occurrences,
  occIndex,
  sessions,
  session,
  drop,
  rounds,
  earlier = null,
}: {
  workoutKey: string
  exercise: CatalogExercise
  /** the history ghosts look back on (exerciseHistory) */
  occurrences: ProgramDay[]
  occIndex: number
  sessions: Map<string, Session>
  /** this workout's own session on the day being edited */
  session: Session | undefined
  drop: boolean | null
  /** subset of 0-based rounds to render; omitted = all (grid view) */
  rounds?: number[]
  /** E46: the move's earlier sessions in any workout or program, for fields this history leaves empty */
  earlier?: EarlierSessions | null
}) {
  const programDayId = occurrences[occIndex].programDayId
  const entry = session?.entries?.[exercise.id]
  const kind = exercise.secondary

  const field = (round: number, name: 'reps' | 'assist') => (
    <div className="flex flex-col items-center gap-0.5">
      <NumberField
        label={fieldAria(exercise, round, name)}
        value={entry?.rounds[round]?.[name] ?? null}
        prev={
          previousValue(occurrences, sessions, occIndex, exercise.id, round, name) ??
          earlierValue(earlier, exercise, round, name)
        }
        step={name === 'assist' && kind === 'weight' ? 2.5 : 1}
        onChange={(value) =>
          setRoundValue(workoutKey, programDayId, exercise.id, round, name, value)
        }
      />
      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
        {name === 'reps' || kind === undefined ? mainLabel(exercise) : SECONDARY_LABELS[kind]}
      </span>
    </div>
  )

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {Array.from({ length: exercise.rounds }, (_, round) => round)
        .filter((round) => rounds === undefined || rounds.includes(round))
        .map((round) => {
          const target = exercise.targets?.[round]
          const verdict =
            round === 1 && exercise.rounds === 2 && drop !== null
              ? drop
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
              : 'text-zinc-500 dark:text-zinc-400'
          return (
            <div key={round}>
              {exercise.rounds > 1 || target !== undefined ? (
                <p className={`mb-1 text-[10px] font-semibold tracking-wide uppercase ${verdict}`}>
                  Round {roundNumber(exercise, round)}
                  {target !== undefined ? ` · ${target} reps` : null}
                </p>
              ) : null}
              <div className="flex flex-wrap items-start gap-3">
                {field(round, 'reps')}
                {kind !== undefined ? field(round, 'assist') : null}
              </div>
            </div>
          )
        })}
    </div>
  )
}
