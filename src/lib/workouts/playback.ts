/**
 * Pure focus-playback engine (E12): work → rest (same step) → work (next step)
 * … → finished after the last step's work (no trailing rest). Every function
 * takes `now` (epoch ms) — no Date.now() inside, so tests are exact and the UI
 * drives it from an interval. Invariant: `endsAt === null` ⇒ either paused
 * (remaining time parked in `pausedMs`) or an untimed wait (E17: `pausedMs` is
 * null too — advance only via skip/Done, never auto-advance).
 */
export type PlaybackPhase = 'work' | 'rest'

export interface PlaybackState {
  phase: PlaybackPhase
  stepIndex: number
  endsAt: number | null
  pausedMs: number | null
  /** by how much this phase was made longer (+10 s) */
  extendedMs?: number
}

export interface PlaybackOpts {
  stepCount: number
  workSeconds: number
  restSeconds: number
  /** E16/E17: per-step work-duration overrides (index = stepIndex); missing entry → workSeconds; null ⇒ untimed wait (advance via skip/Done) */
  stepSeconds?: (number | null)[]
  /** E16: rest after step i; missing entry → restSeconds; 0 ⇒ skip the rest phase entirely */
  restAfter?: number[]
}

export type PlaybackEvent = 'rest-started' | 'step-advanced' | 'sequence-finished'

export interface TickResult {
  /** null when the sequence finished */
  state: PlaybackState | null
  event: PlaybackEvent | null
}

export function startPlayback(
  stepIndex: number,
  workSeconds: number | null,
  now: number,
): PlaybackState {
  // E17: null workSeconds ⇒ untimed wait — endsAt null makes the tick guard hold forever.
  return {
    phase: 'work',
    stepIndex,
    endsAt: workSeconds === null ? null : now + workSeconds * 1000,
    pausedMs: null,
  }
}

export function pausePlayback(state: PlaybackState, now: number): PlaybackState {
  if (state.endsAt === null) return state
  return { ...state, endsAt: null, pausedMs: Math.max(0, state.endsAt - now) }
}

export function resumePlayback(state: PlaybackState, now: number): PlaybackState {
  if (state.pausedMs === null) return state
  return { ...state, endsAt: now + state.pausedMs, pausedMs: null }
}

/** +N ms onto whichever phase is counting — running or paused. */
export function extendPlayback(state: PlaybackState, ms: number): PlaybackState {
  const extendedMs = (state.extendedMs ?? 0) + ms
  if (state.pausedMs !== null) return { ...state, pausedMs: state.pausedMs + ms, extendedMs }
  if (state.endsAt !== null) return { ...state, endsAt: state.endsAt + ms, extendedMs }
  return state
}

export function remainingMs(state: PlaybackState, now: number): number {
  if (state.pausedMs !== null) return state.pausedMs
  return state.endsAt === null ? 0 : Math.max(0, state.endsAt - now)
}

/** E16/E17: resolve work duration for a step. An explicit null override ⇒ untimed
 *  wait (returns null); an undefined hole (no override at that index) ⇒ uniform. */
const workFor = (opts: PlaybackOpts, step: number): number | null => {
  const override = opts.stepSeconds?.[step]
  return override === undefined ? opts.workSeconds : override
}

/** E16: resolve rest duration after a step (override or uniform). */
const restFor = (opts: PlaybackOpts, step: number): number =>
  opts.restAfter?.[step] ?? opts.restSeconds

/** Returns the SAME state reference when nothing changed (cheap no-op detect). */
export function tickPlayback(state: PlaybackState, opts: PlaybackOpts, now: number): TickResult {
  if (state.pausedMs !== null || state.endsAt === null || now < state.endsAt) {
    return { state, event: null }
  }
  if (state.phase === 'work') {
    if (state.stepIndex >= opts.stepCount - 1) {
      return { state: null, event: 'sequence-finished' }
    }
    // E16: per-step rest duration; 0 ⇒ skip rest phase entirely
    const rest = restFor(opts, state.stepIndex)
    if (rest <= 0) {
      // E17: the next step may be untimed (workFor → null) ⇒ wait state.
      const w = workFor(opts, state.stepIndex + 1)
      return {
        state: {
          phase: 'work',
          stepIndex: state.stepIndex + 1,
          endsAt: w === null ? null : now + w * 1000,
          pausedMs: null,
        },
        event: 'step-advanced',
      }
    }
    return {
      state: {
        phase: 'rest',
        stepIndex: state.stepIndex,
        endsAt: now + rest * 1000,
        pausedMs: null,
      },
      event: 'rest-started',
    }
  }
  // E16/E17: per-step work duration for the next step (null ⇒ untimed wait).
  const w = workFor(opts, state.stepIndex + 1)
  return {
    state: {
      phase: 'work',
      stepIndex: state.stepIndex + 1,
      endsAt: w === null ? null : now + w * 1000,
      pausedMs: null,
    },
    event: 'step-advanced',
  }
}

/** Force-complete the current phase (works while paused too). */
export function skipPhase(state: PlaybackState, opts: PlaybackOpts, now: number): TickResult {
  const running = state.pausedMs === null ? state : resumePlayback(state, now)
  return tickPlayback({ ...running, endsAt: now }, opts, now)
}

/**
 * E52: a tick for a player that runs next to a video. Each phase starts when the
 * one before it ended, not when the tick noticed it; so late ticks do not add up
 * to a delay, and a page that slept goes straight to where the video is now.
 * `finishedSteps`: the steps whose work ran out on the way. `overdueMs`: how long
 * ago the sequence ended, 0 while it goes on.
 */
export function catchUpPlayback(
  state: PlaybackState,
  opts: PlaybackOpts,
  now: number,
): TickResult & { finishedSteps: number[]; overdueMs: number } {
  let result: TickResult = { state, event: null }
  let overdueMs = 0
  const finishedSteps: number[] = []
  for (;;) {
    const current = result.state
    if (current === null || current.pausedMs !== null) break
    if (current.endsAt === null || now < current.endsAt) break
    if (current.phase === 'work') finishedSteps.push(current.stepIndex)
    result = tickPlayback(current, opts, current.endsAt)
    if (result.state === null) overdueMs = now - current.endsAt
  }
  return { ...result, finishedSteps, overdueMs }
}

export interface PlaybackCue {
  /** epoch ms the phase boundary falls at */
  at: number
  event: PlaybackEvent
}

/**
 * Every phase boundary still ahead of a running state, in order, found by
 * replaying `tickPlayback` at each `endsAt`. Lets the audio layer schedule all
 * beeps on the audio clock up front, so they keep sounding when the screen is
 * off and the page's timers are frozen. Empty while paused; stops at an untimed
 * wait (its end is a tap, not a time).
 */
export function futureCues(state: PlaybackState, opts: PlaybackOpts, now: number): PlaybackCue[] {
  const cues: PlaybackCue[] = []
  let current: PlaybackState | null = state
  // each step has at most a work and a rest boundary — the bound is a safety net
  for (let i = 0; i < opts.stepCount * 2 + 2; i++) {
    if (current === null || current.pausedMs !== null || current.endsAt === null) break
    const at = Math.max(current.endsAt, now)
    const result: TickResult = tickPlayback(current, opts, at)
    if (result.event === null) break
    cues.push({ at: current.endsAt, event: result.event })
    current = result.state
  }
  return cues
}
