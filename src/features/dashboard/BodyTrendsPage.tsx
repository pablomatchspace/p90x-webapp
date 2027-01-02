import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Page } from '@/components/Page'
import { LineChart, type Band, type ChartSeries, type RefLine } from '@/components/LineChart'
import {
  deriveBody,
  formatFixed,
  fractionToPercent,
  kgToUnit,
  threshold,
  weightUnit,
} from '@/lib/body'
import { fillForward, movingAverage, type Pt } from '@/lib/shared'
import {
  addDays,
  compareISO,
  diffDays,
  formatDate,
  formatShort,
  programLabel,
  todayISO,
  type ArchivedRound,
  type ISODate,
} from '@/lib/shared'
import { archivedOn, withoutInnerRounds } from '@/lib/rounds'
import type { Schedule } from '@/lib/schedule'
import {
  useBodyLog,
  useCurrentWeighIns,
  useFeature,
  useSchedule,
  useSettings,
} from '@/state/selectors'
import { useStore } from '@/state/store'
import { Chip } from '@/features/schedule/Chip'
import { buildBodyMetrics, progressToTarget, TONE_CHIP, type MetricKey } from './bodyMetrics'

/**
 * Body trend charts (US-061, upgraded in E21/E25): each derived metric plotted
 * against its SETUP start / target / limit reference lines, with a phase/all
 * range filter and a progress-to-target read-out. E21 adds weigh-in markers, a
 * dashed 7-day trend overlay, phase shading, a crosshair read-out, and a
 * lean-vs-fat composition chart. E25 carries the last measurement forward
 * across missing days (fillForward) so lines never break, and lets the
 * composition chart toggle between absolute mass and percent of body weight.
 * Metric definitions come from the shared bodyMetrics engine, so the charts
 * and the dashboard KPI cards can never disagree.
 */

/** Neutral grey for the smoothed 7-day trend overlay — distinct from every
 *  metric colour so it never reads as a second copy of the metric line. */
const TREND_COLOR = '#94a3b8'

/** x-axis spans of the program phases, in days relative to `first` (chart x). */
function phaseBands(schedule: Schedule | null, first: ISODate): Band[] {
  if (schedule === null) return []
  const spans = new Map<number, { start: ISODate; end: ISODate }>()
  for (const day of schedule.days) {
    if (day.kind !== 'program' || day.phase === null) continue
    const span = spans.get(day.phase)
    if (span === undefined) spans.set(day.phase, { start: day.date, end: day.date })
    else span.end = day.date
  }
  return [...spans.entries()].map(([phase, span]) => ({
    x0: diffDays(first, span.start),
    x1: diffDays(first, span.end),
    label: `P${phase}`,
  }))
}

/** One band per program, for a log that reaches back before the running one (E46). */
function programBands(
  archived: ArchivedRound[],
  live: Schedule | null,
  first: ISODate,
  last: ISODate,
): Band[] {
  const runs = [
    ...archived.map((round) => ({
      label: programLabel(round.program),
      start: round.startDate,
      end: archivedOn(round),
    })),
    ...(live === null
      ? []
      : [{ label: programLabel(live.program), start: live.startDate, end: live.lastProgramDate }]),
  ]
  return runs
    .filter((run) => compareISO(run.end, first) >= 0 && compareISO(run.start, last) <= 0)
    .sort((a, b) => compareISO(a.start, b.start))
    .map((run) => ({
      x0: diffDays(first, run.start),
      x1: diffDays(first, run.end),
      label: run.label,
    }))
}

/** The date span of the phase that contains (or most recently preceded) today. */
function currentPhaseWindow(
  schedule: Schedule,
  today: ISODate,
): { start: ISODate; end: ISODate } | null {
  let phase: number | null = null
  for (const day of schedule.days) {
    if (day.kind !== 'program') continue
    if (compareISO(day.date, today) > 0) break
    phase = day.phase ?? phase // a recovery week can stand between two phases
  }
  if (phase === null) return null
  const dates = schedule.days
    .filter((d) => d.kind === 'program' && d.phase === phase)
    .map((d) => d.date)
  return dates.length > 0 ? { start: dates[0], end: dates[dates.length - 1] } : null
}

export function BodyTrendsPage() {
  const settings = useSettings()
  const bodyLog = useBodyLog()
  const schedule = useSchedule()
  const archived = useStore((s) => s.data.archivedRounds)
  const [metricKey, setMetricKey] = useState<MetricKey>('weight')
  const [range, setRange] = useState<'all' | 'program' | 'phase'>('all')
  // null = auto-pick whichever mode has data, until the athlete explicitly toggles
  const [compMode, setCompMode] = useState<'abs' | 'pct' | null>(null)

  const ffmiOn = useFeature('ffmi')
  const metrics = useMemo(
    () => buildBodyMetrics(settings).filter((m) => ffmiOn || m.key !== 'ffmi'),
    [settings, ffmiOn],
  )
  const metric = metrics.find((m) => m.key === metricKey) ?? metrics[0]

  const phaseWindow = useMemo(
    () => (schedule === null ? null : currentPhaseWindow(schedule, todayISO())),
    [schedule],
  )

  // E46: the log spans every program, so the running one gets its own filter. A
  // weigh-in before day 1 of the very first program is not an earlier program.
  const reachesBack =
    bodyLog.length > 0 &&
    archived.length > 0 &&
    (schedule === null || compareISO(bodyLog[0].date, schedule.startDate) < 0)
  const ranges = [
    'all' as const,
    ...(schedule !== null && reachesBack ? (['program'] as const) : []),
    ...(phaseWindow !== null ? (['phase'] as const) : []),
  ]

  const entries = useMemo(() => {
    if (range === 'program' && schedule !== null) {
      return withoutInnerRounds(
        bodyLog.filter((e) => compareISO(e.date, schedule.startDate) >= 0),
        schedule.startDate,
        archived,
      )
    }
    if (range === 'phase' && phaseWindow !== null) {
      return bodyLog.filter(
        (e) =>
          compareISO(e.date, phaseWindow.start) >= 0 && compareISO(e.date, phaseWindow.end) <= 0,
      )
    }
    return bodyLog
  }, [bodyLog, range, phaseWindow, schedule, archived])

  const chart = useMemo(() => {
    if (entries.length === 0) return null
    const first = entries[0].date
    const last = entries[entries.length - 1].date
    const byDate = new Map(entries.map((e) => [e.date, e]))
    const raw: Pt[] = []
    const leanRaw: Pt[] = []
    const fatRaw: Pt[] = []
    const leanPctRaw: Pt[] = []
    const fatPctRaw: Pt[] = []
    for (let day = first; compareISO(day, last) <= 0; day = addDays(day, 1)) {
      const e = byDate.get(day)
      const derived = e ? deriveBody(e, settings) : null
      const x = diffDays(first, day)
      raw.push({ x, y: e && derived ? metric.value(e, derived) : null })
      leanRaw.push({
        x,
        y: derived?.leanMass != null ? kgToUnit(derived.leanMass, settings.units) : null,
      })
      fatRaw.push({
        x,
        y: derived?.bodyFatKg != null ? kgToUnit(derived.bodyFatKg, settings.units) : null,
      })
      const fatPctVal = fractionToPercent(e?.bodyFat ?? null)
      leanPctRaw.push({ x, y: fatPctVal === null ? null : 100 - fatPctVal })
      fatPctRaw.push({ x, y: fatPctVal })
    }
    // E25: carry the last measurement across missing days — unbroken lines.
    const points = fillForward(raw)
    const total = diffDays(first, last)
    const spansYears = first.slice(0, 4) !== last.slice(0, 4)
    const xTicks = [...new Set([0, Math.round(total / 3), Math.round((2 * total) / 3), total])].map(
      (x) => ({ x, label: (spansYears ? formatDate : formatShort)(addDays(first, x)) }),
    )
    const latestEntry = entries[entries.length - 1]
    const latest = metric.value(latestEntry, deriveBody(latestEntry, settings))
    return {
      first,
      last,
      points,
      // Averaged from the true samples (raw), not the filled line: movingAverage
      // already flows through null gaps correctly (chart.ts) — averaging the
      // carried-forward copies instead would double-count the last real reading
      // once per missing day and drag the trend toward it.
      trend: movingAverage(raw, 7),
      lean: fillForward(leanRaw),
      fat: fillForward(fatRaw),
      leanPct: fillForward(leanPctRaw),
      fatPct: fillForward(fatPctRaw),
      xTicks,
      latest,
    }
  }, [entries, metric, settings])

  const bands = useMemo(
    () =>
      chart === null
        ? []
        : range === 'all' && reachesBack
          ? programBands(archived, schedule, chart.first, chart.last)
          : phaseBands(schedule, chart.first),
    [schedule, chart, range, reachesBack, archived],
  )
  const dateLabel = (x: number) => {
    if (chart === null) return ''
    const date = addDays(chart.first, x)
    return reachesBack ? formatDate(date) : formatShort(date)
  }

  const refLines: RefLine[] = [
    metric.start !== null ? { label: 'Start', y: metric.start, tone: 'start' as const } : null,
    metric.target !== null ? { label: 'Target', y: metric.target, tone: 'target' as const } : null,
    metric.limit !== null ? { label: 'Limit', y: metric.limit, tone: 'limit' as const } : null,
  ].filter((r): r is RefLine => r !== null)

  const latest = chart?.latest ?? null
  // the targets are those of the running program; an older weigh-in is not measured by them
  const current = useCurrentWeighIns().some((e) => e.date === chart?.last)
  const tone =
    metric.higherIsBetter || !current ? null : threshold(latest, metric.target, metric.limit)
  const progress = current ? progressToTarget(metric, latest) : null

  const series: ChartSeries[] =
    chart === null
      ? []
      : [
          { id: metric.key, label: metric.label, color: metric.color, points: chart.points },
          ...(chart.trend.length >= 2
            ? [
                {
                  id: `${metric.key}-trend`,
                  label: '7-day trend',
                  // A neutral grey keeps the smoothed trend from competing
                  // with the metric line (both were the same blue, so the trend
                  // and the dotted carried-forward span read as one confusing pair).
                  color: TREND_COLOR,
                  points: chart.trend,
                  dashed: true,
                  width: 1.25,
                  noReadout: true,
                },
              ]
            : []),
        ]

  const unit = weightUnit(settings.units)
  // E25: the composition chart shows absolute mass or percent of body weight.
  // A log with body-fat % but no weight has percent data and no absolute data
  // (deriveBody's leanMass/bodyFatKg need both) — default to whichever mode
  // actually has points instead of always starting on 'abs' and showing a
  // false "No data yet" until the athlete guesses to switch.
  const hasAbsComposition = chart !== null && chart.lean.some((p) => p.y !== null)
  const hasPctComposition = chart !== null && chart.leanPct.some((p) => p.y !== null)
  const hasComposition = hasAbsComposition || hasPctComposition
  const effectiveCompMode: 'abs' | 'pct' = compMode ?? (hasAbsComposition ? 'abs' : 'pct')
  const compAbs = effectiveCompMode === 'abs'
  const compUnit = compAbs ? unit : '%'
  const compLean = compAbs ? chart?.lean : chart?.leanPct
  const compFat = compAbs ? chart?.fat : chart?.fatPct
  // Dual-axis: lean (~57 kg) and fat (~11 kg) differ too much to share one axis — on a
  // common scale the fat line sits flat against the bottom. Fat plots on its own
  // right-hand axis so each line fills the plot and its movement is legible.
  const composition: ChartSeries[] =
    !hasComposition || compLean === undefined || compFat === undefined
      ? []
      : [
          { id: 'lean', label: 'Lean', color: '#10b981', points: compLean, axis: 'left' },
          { id: 'fat', label: 'Fat', color: '#f59e0b', points: compFat, axis: 'right' },
        ]
  // Whether the drawn lines contain any carried-forward (assumed) spans — drives
  // the dashed-legend note so the reader knows which stretches weren't measured.
  const metricHasGaps = chart?.points.some((p) => p.filled === true) ?? false
  const compHasGaps = compLean?.some((p) => p.filled === true) ?? false

  return (
    <Page title="Body trends" subtitle="Progress against your SETUP targets">
      {bodyLog.length === 0 ? (
        <Card>
          <h2 className="font-semibold">No weigh-ins yet</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Log your morning weight to see trends against your start, target and limit lines.
          </p>
          <Link
            to="/body"
            className="mt-3 inline-block rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Go to Body log
          </Link>
        </Card>
      ) : (
        <Card>
          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Metric">
            {metrics.map((m) => (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={m.key === metricKey}
                onClick={() => setMetricKey(m.key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  m.key === metricKey
                    ? 'bg-red-600 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-2xl font-bold tabular-nums">
              {formatFixed(latest, metric.dp)}
              {metric.unit ? (
                <span className="ml-0.5 text-base font-normal">{metric.unit}</span>
              ) : null}
            </span>
            {tone !== null ? <Chip tone={TONE_CHIP[tone]}>{tone}</Chip> : null}
            {progress !== null ? (
              <span className="text-sm text-zinc-500 dark:text-zinc-400">
                {progress}% to target
              </span>
            ) : null}
            {ranges.length > 1 ? (
              <div className="ml-auto flex gap-1">
                {ranges.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={range === r}
                    onClick={() => setRange(r)}
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      range === r
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {{ all: 'All', program: 'This program', phase: 'This phase' }[r]}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mt-3">
            <LineChart
              series={series}
              refLines={refLines}
              bands={bands}
              xTicks={chart?.xTicks ?? []}
              yFormat={(v) => formatFixed(v, metric.dp)}
              xLabel={dateLabel}
              showDots
              ariaLabel={`${metric.label} trend with start, target and limit reference lines`}
            />
          </div>

          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            <span>— — Start</span>
            <span className="text-emerald-600 dark:text-emerald-400">— — Target</span>
            <span className="text-rose-500 dark:text-rose-400">— — Limit</span>
            {series.length > 1 ? <span style={{ color: TREND_COLOR }}>┄ 7-day trend</span> : null}
            {metricHasGaps ? <span>┈ assumed (no weigh-in)</span> : null}
          </p>
        </Card>
      )}

      {hasComposition ? (
        <Card>
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-semibold">Body composition</h2>
            {/* E25: display toggle — absolute mass vs percent of body weight */}
            <div className="flex gap-1" role="group" aria-label="Composition unit">
              {(['abs', 'pct'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={effectiveCompMode === mode}
                  onClick={() => setCompMode(mode)}
                  className={`rounded-md px-2 py-1 text-xs font-medium ${
                    effectiveCompMode === mode
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {mode === 'abs' ? unit : '%'}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Lean (left) vs fat (right) — each on its own {compUnit} scale so small changes show
          </p>
          <div className="mt-3">
            <LineChart
              series={composition}
              bands={bands}
              xTicks={chart?.xTicks ?? []}
              yFormat={(v) => formatFixed(v, 1)}
              xLabel={dateLabel}
              showDots
              ariaLabel={`Lean mass vs fat mass in ${compUnit}`}
            />
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden /> Lean mass (left)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden /> Fat mass (right)
            </span>
            {compHasGaps ? <span>┈ assumed (no weigh-in)</span> : null}
          </p>
        </Card>
      ) : null}
    </Page>
  )
}
