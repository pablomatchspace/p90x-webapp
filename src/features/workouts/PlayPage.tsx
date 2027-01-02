import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Card, Page } from '@/components/Page'
import { formatLong } from '@/lib/shared'
import {
  catchUpPlayback,
  extendPlayback,
  futureCues,
  pausePlayback,
  remainingMs,
  resumePlayback,
  skipPhase,
  startPlayback,
  type PlaybackState,
} from '@/lib/workouts'
import { getWorkout, hasWorkoutIn, isLibrarySuite, LIBRARY } from '@/lib/shared'
import { workoutOccurrences, type ProgramDay } from '@/lib/schedule'
import { getTimeline, heardMoves, loggedLabels, segmentAt, timelinesFor } from '@/lib/workouts'
import type { PlaySegment, PlayTimeline } from '@/lib/workouts'
import {
  setCompletionStatus,
  setExerciseDone,
  setMaxOutTime,
  setSessionNotes,
  updatePlayerSettings,
} from '@/state/actions'
import { useAudioLibrary } from '@/state/audioLibrary'
import { useFeature, useSchedule, useSettings, useWorkoutSessions } from '@/state/selectors'
import {
  claimAudioRun,
  closeAudio,
  closeWorkoutAudio,
  finishAudioRun,
  pauseAudio,
  playWorkoutAudio,
  resumeAudio,
  seekAudioTo,
  useAudioRun,
  usePlayer,
} from '@/state/workoutAudio'
import { GearList } from './GearList'
import { MaxOutField } from './MaxOutField'
import { MediaLinks } from './MediaLinks'
import {
  beep,
  BEEP_MS,
  cancelCues,
  cueScheduledAt,
  scheduleCues,
  speak,
  stopSpeech,
  unlockAudio,
} from './audio'
import { mmss } from './timerUtils'
import { useWakeLock } from './playerHooks'
import { useAudioFeature } from './useAudioFeature'

const ghostBtn =
  'rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-30 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'

/** A play run that ended this long before the page woke up was left, not finished (E52). */
const ABANDONED_MS = 10 * 60_000

/** The button that had the focus is gone with the summary; a stable function, so only once. */
const focusOnShow = (heading: HTMLElement | null) => heading?.focus()

/**
 * Guided in-video workout play (E16): runs an authored interval timeline for a
 * completion-style workout — 5s get-ready gaps between exercises, a beep at every
 * switch, per-jump done/skipped logging (Q21c), and an optional auto-mark-done
 * setting (Q17). One engine: `playback.ts` with per-step durations + skippable
 * rests (Q15A). FocusPage stays strength-only (Q16).
 *
 * E49: when the timeline knows its video times and the workout's audio is on
 * this device, the page can follow the audio instead: the position in the audio
 * decides the segment, what was heard of it decides the done list, and no own
 * clock, beep or voice runs.
 */
export function PlayPage() {
  const { key = '', programDayId = '' } = useParams<{ key: string; programDayId: string }>()
  // another workout or day is another run of this screen
  return <PlayScreen key={`${key}/${programDayId}`} workoutKey={key} programDayId={programDayId} />
}

function PlayScreen({
  workoutKey: key,
  programDayId,
}: {
  workoutKey: string
  programDayId: string
}) {
  useAudioFeature()
  const suite = useSettings().program.suite
  const valid = hasWorkoutIn(suite, key)

  const schedule = useSchedule()
  const sessions = useWorkoutSessions(key)
  const settings = useSettings()
  const session = sessions.get(programDayId)

  // Local variant override (e.g. choice between classic vs x3 Yoga). One-off, not persisted.
  const [chosenVariant, setChosenVariant] = useState<string | undefined>(undefined)

  // Sync with default persisted setting on load
  useEffect(() => {
    if (key === 'yoga-x') {
      setChosenVariant(settings.yoga)
    }
  }, [settings.yoga, key])

  const timeline: PlayTimeline | null = useMemo(() => {
    if (!valid) return null
    return getTimeline(key, chosenVariant)
  }, [valid, key, chosenVariant])

  // Memoized so derived arrays keep stable refs across renders (timeline is a
  // stable module constant), satisfying exhaustive-deps without churn.
  const segments: PlaySegment[] = useMemo(() => timeline?.segments ?? [], [timeline])
  const loggedIds: string[] = useMemo(() => timeline?.loggedExerciseIds ?? [], [timeline])
  const labels = useMemo(
    () => (timeline === null ? new Map<string, string>() : loggedLabels(timeline)),
    [timeline],
  )

  // Occurrences for this key, incl. the rest days of a workout that is a choice on
  // them: X Stretch, and the library's "Rest or …" (P90X3 Dynamix).
  // Computed before the early returns below so the hook runs unconditionally
  // (rules-of-hooks); guards the null schedule internally.
  const occurrences = useMemo(() => {
    if (schedule === null) return []
    // E34: bonus fivers are never scheduled — any program day can host one
    if (valid && getWorkout(key).style === 'bonus') {
      return schedule.days.filter((d): d is ProgramDay => d.kind === 'program')
    }
    const standard = workoutOccurrences(schedule, key)
    const onRestDays =
      key === 'x-stretch' || (isLibrarySuite(suite) && LIBRARY[suite].restOptions.includes(key))
    if (!onRestDays) return standard
    const out = [...standard]
    for (const d of schedule.days) {
      if (d.kind === 'program' && d.workouts.every((wk) => getWorkout(wk).style === 'rest')) {
        if (!out.some((exist) => exist.programDayId === d.programDayId)) {
          out.push(d)
        }
      }
    }
    return out.sort((a, b) => a.day - b.day)
  }, [schedule, key, valid, suite])
  const day = occurrences.find((d) => d.programDayId === programDayId)

  const [idx, setIdx] = useState(0)
  const [playback, setPlayback] = useState<PlaybackState | null>(null)
  const [nowTick, setNowTick] = useState(() => Date.now())
  /** what ran to its end; the summary shows from then on */
  const [finished, setFinished] = useState<'timer' | 'audio' | null>(null)
  const [doneMap, setDoneMap] = useState<Map<string, boolean>>(() => new Map())

  /** E52: the Max Out time taken in this run: when, and which one it replaced */
  const [maxedOut, setMaxedOut] = useState<{ at: number; before: number | null } | null>(null)

  const player = usePlayer()
  const run = useAudioRun(key)
  const stored = useAudioLibrary((s) => s.files[key] !== undefined)
  const playerOn = useFeature('workoutAudio')
  const canFollow = playerOn && stored && segments[0]?.at !== undefined
  // the loaded audio counts for the day it was started for; without one, for this
  const following =
    canFollow &&
    player.workoutKey === key &&
    !player.failed &&
    (run?.day === programDayId || run?.day === null)
  const spot = following && timeline !== null ? segmentAt(timeline, player.time) : null

  // E49: the browser keeps which stretches of the audio were played, also while
  // another screen is open or the phone is locked; the moves follow from that.
  const heard = useMemo(
    () =>
      timeline === null || run === undefined || !canFollow
        ? null
        : heardMoves(
            timeline,
            run.heard,
            following ? player.time : Infinity,
            run.duration || Infinity, // not known
          ),
    [timeline, run, canFollow, following, player.time],
  )
  const over = heard?.over === true
  /** show the summary of what was heard; the run is over with it */
  const finishAudio = (done: Set<string>) => {
    // hearing only a part again takes nothing back that was done before
    const before = session?.exerciseDone
    setDoneMap(new Map(loggedIds.map((id) => [id, done.has(id) || before?.[id] === true])))
    setFinished('audio')
  }
  // also when the audio came to its end on another screen and was closed there
  const onCalendar = day !== undefined
  if (over && finished === null && onCalendar && (following || run?.day === programDayId)) {
    finishAudio(heard.done)
  }
  useEffect(() => {
    if (following && onCalendar) claimAudioRun(key, programDayId)
  }, [following, onCalendar, key, programDayId])
  // The run ends when the summary appears, so a reload cannot save it again over
  // the athlete's corrections; its audio (the video's last words) when it is left.
  useEffect(() => {
    if (finished !== 'audio') return
    finishAudioRun(key)
    return () => closeWorkoutAudio(key)
  }, [finished, key])

  // E16/E17 engine opts: each segment's work duration is authored; a null
  // duration (untimed rep drill) passes straight through so the engine enters
  // a wait. A rest phase exists ONLY where the next segment authored a
  // get-ready `leadIn` (Q13b).
  const opts = useMemo(
    () => ({
      stepCount: segments.length,
      workSeconds: 0,
      restSeconds: 0,
      stepSeconds: segments.map((s) => s.seconds),
      restAfter: segments.map((_s, i) => segments[i + 1]?.leadIn ?? 0),
    }),
    [segments],
  )

  // A segment is the last of its exercise instance when the next segment is a
  // different move (or there is no next segment). Only the last segment's
  // natural completion marks the instance done (Q21c).
  const isLastOfInstance = useCallback(
    (i: number) =>
      i === segments.length - 1 || segments[i + 1].exerciseId !== segments[i].exerciseId,
    [segments],
  )

  // Q21c: mark a logged instance done (natural completion) or skipped (Skip).
  // A prior Skip wins — "mark true unless already false".
  const markInstance = useCallback(
    (stepIndex: number, done: boolean) => {
      const seg = segments[stepIndex]
      if (seg === undefined || !loggedIds.includes(seg.exerciseId)) return
      setDoneMap((m) => {
        const current = m.get(seg.exerciseId)
        if (done) {
          if (current === false || current === true) return m // skip wins / already done
          const next = new Map(m)
          next.set(seg.exerciseId, true)
          return next
        }
        if (current === false) return m
        const next = new Map(m)
        next.set(seg.exerciseId, false)
        return next
      })
    },
    [segments, loggedIds],
  )

  // E26: a rest gets its own lower falling beep, and (when voice cues are on)
  // the next/starting exercise is spoken so eyes can stay off the screen.
  // E38: while playing, the beeps sit on the audio clock (see the effect below)
  // so a tick-driven event only beeps if no scheduled cue already covers it;
  // speech follows the beep instead of talking over it.
  const commitResult = useCallback(
    (result: { state: PlaybackState | null; event: string | null }, fromTick = false) => {
      if (result.event !== null) {
        const kind = result.event === 'rest-started' ? 'rest' : 'work'
        if (!(fromTick && cueScheduledAt(Date.now()))) beep(kind)
        if ('vibrate' in navigator) navigator.vibrate([200, 100, 200])
        if (settings.player.voiceCues) {
          const after = BEEP_MS[kind]
          if (result.event === 'rest-started' && result.state !== null) {
            const next = segments[result.state.stepIndex + 1]
            // Match the on-screen "Get ready — up next: X" heading (Q13b rest gap).
            if (next !== undefined) speak(`Get ready. Up next: ${next.name}`, after)
          } else if (result.event === 'step-advanced' && result.state !== null) {
            const seg = segments[result.state.stepIndex]
            if (seg !== undefined) speak(seg.name, after)
          } else if (result.event === 'sequence-finished') {
            speak('Workout complete', after)
          }
        }
      }
      if (result.event === 'sequence-finished') setFinished('timer')
      setPlayback(result.state)
    },
    [segments, settings.player.voiceCues],
  )

  // 200 ms tick interval mirrors FocusPage; the engine is wall-clock driven so
  // tab-hidden/screen-off stays accurate via `endsAt`.
  useEffect(() => {
    if (playback === null || playback.pausedMs !== null || segments.length === 0) return
    let awake = Date.now()
    const id = setInterval(() => {
      const now = Date.now()
      setNowTick(now)
      const result = catchUpPlayback(playback, opts, now)
      // over for long while the page slept: left, not finished
      if (result.overdueMs > ABANDONED_MS) return setPlayback(pausePlayback(playback, awake))
      awake = now
      if (result.event !== null) {
        for (const step of result.finishedSteps) {
          if (isLastOfInstance(step)) markInstance(step, true)
        }
        commitResult(result, true)
      }
    }, 200)
    return () => clearInterval(id)
  }, [playback, opts, segments.length, isLastOfInstance, markInstance, commitResult])

  useWakeLock(playback !== null || (following && player.playing))

  // E38: put every upcoming beep on the audio clock. Browsers freeze page timers
  // with the screen off, but already-scheduled Web Audio keeps sounding. Runs on
  // each state change (start, pause, extend, skip, boundary), replacing the
  // schedule; cleared when playback stops or the screen unmounts.
  useEffect(() => {
    if (playback === null) {
      cancelCues()
      return
    }
    scheduleCues(
      futureCues(playback, opts, Date.now()).map((c) => ({
        at: c.at,
        kind: c.event === 'rest-started' ? 'rest' : 'work',
      })),
    )
  }, [playback, opts])
  useEffect(
    () => () => {
      cancelCues()
      stopSpeech()
    },
    [],
  )

  // Persist the per-jump done/skipped log when the summary appears and on every
  // checklist correction (Q21c). Raw user input — allowed under "never store derived".
  useEffect(() => {
    if (finished === null || loggedIds.length === 0) return
    const record: Record<string, boolean> = {}
    for (const id of loggedIds) record[id] = doneMap.get(id) === true
    setExerciseDone(key, programDayId, record)
  }, [finished, doneMap, loggedIds, key, programDayId])

  // Auto-mark completion at sequence-finished when the setting is on (Q17).
  useEffect(() => {
    if (finished !== null && settings.player.autoMarkDone && session?.completion !== 'yes') {
      setCompletionStatus(key, programDayId, 'yes')
    }
  }, [finished, settings.player.autoMarkDone, session?.completion, key, programDayId])

  if (!valid || timeline === null) return <Navigate to={`/workouts/${key}`} replace />
  if (schedule === null) return <Navigate to={`/workouts/${key}`} replace />

  if (day === undefined) return <Navigate to={`/workouts/${key}`} replace />
  const def = getWorkout(key)

  const onPlay = () => {
    unlockAudio() // from the tap: the cues fire from timers, which can't unlock audio
    setFinished(null)
    setMaxedOut(null)
    setDoneMap(new Map())
    const now = Date.now()
    setNowTick(now)
    // E26: announce the opening exercise at workout start.
    if (settings.player.voiceCues) speak(segments[idx].name)
    // E17: pass null straight through for untimed rep drills → engine wait.
    setPlayback(startPlayback(idx, segments[idx].seconds, now))
  }
  const onPlayWithAudio = () => {
    const leftAfterTheEnd = run !== undefined && segmentAt({ segments }, run.time) === null
    setFinished(null)
    setMaxedOut(null)
    setDoneMap(new Map())
    void playWorkoutAudio(key, def.name, programDayId)
    // not after the file is read: that would undo a jump made meanwhile
    if (idx > 0) seekAudioTo(segments[idx].at ?? 0)
    else if (leftAfterTheEnd) seekAudioTo(0)
    setIdx(0) // a choice for this start only
  }
  const onSkipAudio = () => {
    const next = spot === null ? undefined : segments[spot.index + 1]
    if (next?.at !== undefined && next.at < (player.duration || Infinity))
      return seekAudioTo(next.at)
    finishAudio(
      run === undefined
        ? new Set()
        : heardMoves(timeline, run.heard, Infinity, run.duration || Infinity).done,
    )
    closeAudio()
  }
  /** back to the start of this move, or to the one before when it has just begun */
  const onBackAudio = () => {
    const index = spot?.index ?? segments.length - 1
    const start = segments[index].at ?? 0
    const target = player.time - start > 3 ? index : Math.max(0, index - 1)
    seekAudioTo(segments[target].at ?? 0)
  }
  const onPause = () => setPlayback((p) => (p === null ? p : pausePlayback(p, Date.now())))
  const onResume = () => {
    unlockAudio()
    setPlayback((p) => (p === null ? p : resumePlayback(p, Date.now())))
  }
  const onExtend = () => setPlayback((p) => (p === null ? p : extendPlayback(p, 10_000)))
  const onSkip = () => {
    if (playback === null) return
    // Skipping a WORK phase = didn't do that exercise → mark its instance skipped.
    if (playback.phase === 'work') markInstance(playback.stepIndex, false)
    commitResult(skipPhase(playback, opts, Date.now()))
  }
  // E17: Done — next on an untimed wait records the drill done (true), then
  // advances via the same skipPhase path Skip uses (which records false). One
  // engine call; the handler records intent before advancing.
  const onDone = () => {
    if (playback === null) return
    if (playback.phase === 'work') markInstance(playback.stepIndex, true)
    commitResult(skipPhase(playback, opts, Date.now()))
  }
  const onStop = () => {
    stopSpeech()
    setPlayback(null)
    setFinished(null)
  }

  const toggleAutoMark = () => updatePlayerSettings({ autoMarkDone: !settings.player.autoMarkDone })
  const toggleVoiceCues = () => {
    if (settings.player.voiceCues) stopSpeech()
    updatePlayerSettings({ voiceCues: !settings.player.voiceCues })
  }

  const toggleJump = (id: string) => setDoneMap((m) => new Map(m).set(id, m.get(id) !== true))

  const markYes = () => setCompletionStatus(key, programDayId, 'yes')

  // ── Summary (sequence-finished) ───────────────────────────────────────────
  if (finished !== null) {
    const doneCount = loggedIds.filter((id) => doneMap.get(id) === true).length
    const autoMarked = settings.player.autoMarkDone
    const alreadyYes = session?.completion === 'yes'
    return (
      <Page title={def.name} subtitle={`Week ${day.week} · ${formatLong(day.date)}`}>
        <Card>
          <h2 ref={focusOnShow} tabIndex={-1} className="text-lg font-semibold outline-none">
            Workout complete 🎉
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
            {key === 'plyometrics' ? 'Jumps' : 'Moves'} done{' '}
            <strong className="tabular-nums">
              {doneCount} of {loggedIds.length}
            </strong>{' '}
            · {segments.length} segments played.
          </p>

          {/* Q21c: editable per-jump checklist — corrections persist via the effect above */}
          <ul className="mt-4 grid grid-cols-1 gap-1 sm:grid-cols-2">
            {loggedIds.map((id) => (
              <li key={id}>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={doneMap.get(id) === true}
                    onChange={() => toggleJump(id)}
                    className="h-4 w-4 rounded border-zinc-300 text-red-600 focus:ring-red-500"
                  />
                  <span>{labels.get(id) ?? id}</span>
                </label>
              </li>
            ))}
          </ul>

          {autoMarked ? (
            <p className="mt-4 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              Marked done automatically — setting
            </p>
          ) : alreadyYes ? (
            <p className="mt-4 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              Marked done ✓
            </p>
          ) : (
            <button
              type="button"
              onClick={markYes}
              className="mt-4 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Mark completed — YES
            </button>
          )}

          {def.maxOut ? (
            <MaxOutField
              workoutKey={key}
              programDayId={programDayId}
              date={day.date}
              session={session}
            />
          ) : null}
          <input
            type="text"
            aria-label={`Notes for ${formatLong(day.date)}`}
            value={session?.notes ?? ''}
            onChange={(e) => setSessionNotes(key, programDayId, e.target.value)}
            placeholder="Notes"
            className="mt-4 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
          <div className="mt-4">
            <Link
              to="/today"
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Back to Today
            </Link>
          </div>
        </Card>
      </Page>
    )
  }

  // ── Running / idle ────────────────────────────────────────────────────────
  const isRest = playback !== null && playback.phase === 'rest'
  // E17: an untimed work segment waits with endsAt null and pausedMs null —
  // the tick guard holds it forever until Done/Skip advances it.
  const isWait = playback !== null && playback.endsAt === null && playback.pausedMs === null
  const cursorIndex = following
    ? (spot?.index ?? segments.length - 1)
    : playback === null
      ? idx
      : playback.phase === 'work'
        ? playback.stepIndex
        : playback.stepIndex + 1
  const current = segments[Math.min(cursorIndex, segments.length - 1)]
  const isBreak = current?.kind === 'break'
  const countdownSec = following
    ? Math.ceil(spot?.remaining ?? 0)
    : playback === null
      ? (current?.seconds ?? 0)
      : Math.ceil(remainingMs(playback, nowTick) / 1000)
  const nextSeg = isRest ? segments[playback!.stepIndex + 1] : null
  /** seconds into this move; time added with "+10 s" is not in the video */
  const length = current?.seconds ?? 0
  const worked = Math.min(
    length,
    Math.max(0, length + (playback?.extendedMs ?? 0) / 1000 - countdownSec),
  )
  /** what the clock in the video shows, by the audio or else by the move and what is left of it */
  const videoClock = Math.floor(
    (following ? player.time : (current?.at ?? 0) + worked) - (timeline.clockStart ?? 0),
  )

  return (
    <Page
      title={def.name}
      subtitle={`Play mode · Week ${day.week} · ${formatLong(day.date)}`}
      actions={
        <Link
          to={`/workouts/${key}?day=${programDayId}`}
          className="flex h-9 items-center rounded-lg border border-zinc-300 px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Exit
        </Link>
      }
    >
      <Card>
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span>
            {current?.section} · Segment {Math.min(cursorIndex, segments.length - 1) + 1} of{' '}
            {segments.length}
          </span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
          aria-hidden
        >
          <div
            className="h-full rounded-full bg-red-600 transition-all"
            style={{
              width: `${((Math.min(cursorIndex, segments.length - 1) + 1) / segments.length) * 100}%`,
            }}
          />
        </div>

        {isRest ? (
          <>
            <h2 className="mt-4 text-xl font-semibold">Get ready — up next: {nextSeg?.name}</h2>
            {nextSeg?.cue ? (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{nextSeg.cue}</p>
            ) : null}
          </>
        ) : (
          <>
            <h2 className="mt-4 text-xl font-semibold">{current?.name}</h2>
            {current?.cue ? (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{current.cue}</p>
            ) : null}
          </>
        )}

        {playback === null && !following ? (
          <div className="mt-3">
            <GearList workoutKey={key} />
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {following ? (
            <>
              <span
                className={`rounded-md px-2 py-1 text-xs font-semibold tracking-wide text-white uppercase ${isBreak ? 'bg-emerald-600' : 'bg-red-600'}`}
              >
                {isBreak ? 'Break' : 'Work'}
              </span>
              <span
                role="timer"
                aria-label="Segment time remaining"
                className="text-2xl font-bold tabular-nums"
              >
                {mmss(countdownSec)}
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => (player.playing ? pauseAudio() : void resumeAudio())}
                  className={ghostBtn}
                >
                  {player.playing ? 'Pause' : 'Resume'}
                </button>
                <button type="button" onClick={onBackAudio} className={ghostBtn}>
                  Back
                </button>
                <button type="button" onClick={onSkipAudio} className={ghostBtn}>
                  Skip
                </button>
                <button type="button" onClick={closeAudio} className={ghostBtn}>
                  Stop
                </button>
              </div>
            </>
          ) : playback !== null ? (
            <>
              <span
                className={`rounded-md px-2 py-1 text-xs font-semibold tracking-wide uppercase ${
                  isRest
                    ? 'bg-zinc-600 text-white'
                    : isBreak
                      ? 'bg-emerald-600 text-white'
                      : 'bg-red-600 text-white'
                }`}
              >
                {isRest ? 'Get ready' : isBreak ? 'Break' : 'Work'}
              </span>
              {isWait ? (
                // E17: untimed rep drill — show the rep target instead of a countdown.
                <span className="text-2xl font-bold tabular-nums" aria-label="Rep target">
                  {current?.reps ? `${current.reps} reps` : 'Ready'}
                </span>
              ) : (
                <span
                  role="timer"
                  aria-label="Segment time remaining"
                  className="text-2xl font-bold tabular-nums"
                >
                  {mmss(countdownSec)}
                </span>
              )}
              <div className="flex flex-wrap gap-2">
                {isWait ? null : playback.pausedMs === null ? (
                  <button type="button" onClick={onPause} className={ghostBtn}>
                    Pause
                  </button>
                ) : (
                  <button type="button" onClick={onResume} className={ghostBtn}>
                    Resume
                  </button>
                )}
                {isWait ? (
                  // E17: Done records this drill done, then advances (Skip records not-done).
                  <button
                    type="button"
                    onClick={onDone}
                    className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    Done — next
                  </button>
                ) : (
                  <button type="button" onClick={onExtend} className={ghostBtn}>
                    +10 s
                  </button>
                )}
                <button type="button" onClick={onSkip} className={ghostBtn}>
                  Skip
                </button>
                <button type="button" onClick={onStop} className={ghostBtn}>
                  Stop
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="text-2xl font-bold tabular-nums">{mmss(countdownSec)}</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={ghostBtn}
                  disabled={idx === 0}
                  onClick={() => setIdx(idx - 1)}
                >
                  Previous
                </button>
                {canFollow ? (
                  <button
                    type="button"
                    className="rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700"
                    onClick={onPlayWithAudio}
                  >
                    Start with audio
                  </button>
                ) : null}
                <button
                  type="button"
                  className={
                    canFollow
                      ? ghostBtn
                      : 'rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700'
                  }
                  onClick={onPlay}
                >
                  {canFollow ? 'Start timer only' : 'Start'}
                </button>
                {idx < segments.length - 1 ? (
                  <button
                    type="button"
                    className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                    onClick={() => setIdx(idx + 1)}
                  >
                    Next
                  </button>
                ) : null}
              </div>
            </>
          )}
        </div>

        {/* E52: one tap at the first break; the log and the summary can correct it */}
        {def.maxOut && (following || playback !== null) ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {/* one button for both, so it keeps the focus */}
            <button
              type="button"
              disabled={maxedOut === null && videoClock < 1}
              onClick={() => {
                const now = Date.now()
                // a tired double tap must not take the time away again
                if (maxedOut !== null && now - maxedOut.at < 1000) return
                setMaxOutTime(key, programDayId, maxedOut === null ? videoClock : maxedOut.before)
                setMaxedOut(maxedOut === null ? { at: now, before: session?.maxOut ?? null } : null)
              }}
              className={
                maxedOut === null
                  ? 'rounded-lg bg-amber-600 px-5 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-40'
                  : ghostBtn
              }
            >
              {maxedOut === null ? 'I maxed out' : 'Undo'}
            </button>
            <span role="status" className="text-sm font-medium tabular-nums">
              {session?.maxOut === undefined
                ? null
                : `${maxedOut === null ? 'Saved so far:' : 'Maxed out at'} ${mmss(session.maxOut)}`}
            </span>
          </div>
        ) : null}

        {/* E27: launch/relaunch the session video/audio deeplink — kept visible
            during playback too, so the athlete can reopen media mid-session. */}
        <div className="mt-3 flex flex-wrap items-center gap-2 empty:hidden">
          <MediaLinks
            workoutKey={key}
            workoutName={def.name}
            programDayId={programDayId}
            ownAudioButton={canFollow}
          />
        </div>

        {following ? (
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            This screen follows the workout audio · {heard?.done.size ?? 0} of {loggedIds.length}{' '}
            moves done.
          </p>
        ) : null}

        {playback === null && !following ? (
          <div className="mt-3 flex flex-col gap-2">
            {timelinesFor(key).length > 1 ? (
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold">Timeline:</span>
                <div
                  role="group"
                  aria-label="Yoga timeline picker"
                  className="inline-flex rounded-lg border border-zinc-300 p-0.5 dark:border-zinc-700"
                >
                  {timelinesFor(key).map((t) => (
                    <button
                      key={t.variant}
                      type="button"
                      aria-pressed={chosenVariant === t.variant}
                      onClick={() => setChosenVariant(t.variant)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        chosenVariant === t.variant
                          ? 'bg-red-600 text-white'
                          : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {t.variant === 'classic' ? 'Classic (90 min)' : 'P90X3 (30 min)'}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <button
                type="button"
                onClick={toggleAutoMark}
                aria-pressed={settings.player.autoMarkDone}
                className={`rounded-lg border px-2.5 py-1.5 font-medium ${
                  settings.player.autoMarkDone
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-zinc-300 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                Auto-mark done
              </button>
              {/* E26: spoken announcements of the next exercise at rest/work switches */}
              <button
                type="button"
                onClick={toggleVoiceCues}
                aria-pressed={settings.player.voiceCues}
                className={`rounded-lg border px-2.5 py-1.5 font-medium ${
                  settings.player.voiceCues
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-zinc-300 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                Voice cues
              </button>
              <span>
                · Auto-mark sets YES at the end; with the timer, voice cues speak the next exercise
                aloud.
              </span>
            </div>
          </div>
        ) : null}
      </Card>
    </Page>
  )
}
