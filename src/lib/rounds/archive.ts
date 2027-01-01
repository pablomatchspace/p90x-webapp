import { compareISO, toISO, type ISODate } from '@/lib/shared'
import type { AppState, ArchivedRound, BodyEntry, Settings } from '@/lib/shared'

/**
 * Round-archive invariants (E28 US-143). The archive is a raw-input snapshot:
 * ops/logs move over as-is and the round-scoped SETUP inputs are frozen so
 * reports recompute the round exactly as it was, whatever later rounds do to
 * Settings (rule 2 still holds — nothing derived is stored). Weigh-ins are not
 * part of it: they stay in the one body log, and a round reads its own by date (E46).
 */

export function defaultRoundLabel(existingCount: number): string {
  return `Round ${existingCount + 1}`
}

/**
 * Freeze the live round from a detached plain copy of the document (`current`
 * of the immer draft — never the draft itself, so nothing aliases).
 * Precondition: `plain.settings.startDate` is non-null.
 */
export function buildArchivedRound(
  plain: AppState,
  meta: { id: string; archivedAt: string; label: string },
): ArchivedRound {
  const s = plain.settings
  return {
    id: meta.id,
    archivedAt: meta.archivedAt,
    label: meta.label,
    program: s.program,
    startDate: s.startDate as string,
    scheduleOps: plain.scheduleOps,
    workoutLogs: plain.workoutLogs,
    snapshot: {
      age: s.age ?? null,
      height: s.height ?? null,
      startWeight: s.startWeight ?? null,
      startBodyFat: s.startBodyFat ?? null,
      limits: { ...s.limits },
      targets: { ...s.targets },
      scoring: { ...s.scoring },
    },
  }
}

/** The last day of an archived round, in the athlete's own calendar. */
export function archivedOn(round: Pick<ArchivedRound, 'archivedAt'>): ISODate {
  return toISO(new Date(round.archivedAt))
}

/**
 * The weigh-ins that say how the athlete is now (E46): those after the last
 * round was archived, and those of the running one. Until there is one, the
 * SETUP start stats count, and those may be much newer than the last program.
 */
export function currentWeighIns(
  bodyLog: BodyEntry[],
  archived: readonly Pick<ArchivedRound, 'archivedAt'>[],
  liveStart: ISODate | null,
): BodyEntry[] {
  if (archived.length === 0) return bodyLog
  const ended = archived.map(archivedOn).sort().at(-1) as ISODate
  return bodyLog.filter(
    (e) =>
      compareISO(e.date, ended) > 0 || (liveStart !== null && compareISO(e.date, liveStart) >= 0),
  )
}

/**
 * The archived round a weigh-in has to be judged by (E46): the one that ran on
 * that day, else the one it came before. Null = the live Settings, for the
 * round that runs since `liveStart` or the next one.
 */
export function roundOfWeighIn(
  date: ISODate,
  archived: readonly ArchivedRound[],
  liveStart: ISODate | null,
): ArchivedRound | null {
  const open = archived.filter((r) => compareISO(archivedOn(r), date) >= 0)
  const running = open
    .filter((r) => compareISO(r.startDate, date) <= 0)
    .sort((a, b) => compareISO(b.startDate, a.startDate))[0]
  const live = liveStart !== null && compareISO(liveStart, date) <= 0 ? liveStart : null
  if (running !== undefined) {
    return live !== null && compareISO(live, running.startDate) >= 0 ? null : running
  }
  if (live !== null) return null
  return [...open].sort((a, b) => compareISO(a.startDate, b.startDate))[0] ?? null
}

/**
 * The opt-in raw→raw seed for the next round's SETUP start stats: the round's
 * latest weigh-in per stat (weight and body-fat independently).
 */
export function latestStartStats(
  bodyLog: BodyEntry[],
  startDate: ISODate,
): Partial<Pick<Settings, 'startWeight' | 'startBodyFat'>> {
  const own = bodyLog.filter((e) => compareISO(e.date, startDate) >= 0)
  const lastWeight = own.findLast((e) => (e.weight ?? null) !== null)
  const lastBf = own.findLast((e) => (e.bodyFat ?? null) !== null)
  return {
    ...(lastWeight !== undefined ? { startWeight: lastWeight.weight ?? null } : {}),
    ...(lastBf !== undefined ? { startBodyFat: lastBf.bodyFat ?? null } : {}),
  }
}

/** Write an archived round's SETUP snapshot back to live settings (restore). */
export function applySnapshot(settings: Settings, round: ArchivedRound): void {
  settings.program = round.program
  settings.startDate = round.startDate
  // entered only after that round, they are still the athlete's
  settings.age = round.snapshot.age ?? settings.age ?? null
  settings.height = round.snapshot.height ?? settings.height ?? null
  settings.startWeight = round.snapshot.startWeight ?? null
  settings.startBodyFat = round.snapshot.startBodyFat ?? null
  settings.limits = { ...round.snapshot.limits }
  settings.targets = { ...round.snapshot.targets }
  settings.scoring = { ...round.snapshot.scoring }
}
