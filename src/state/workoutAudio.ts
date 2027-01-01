import { create } from 'zustand'
import type { Stretch } from '@/lib/workouts'
import { audioBlob, useAudioLibrary } from '@/state/audioLibrary'

/**
 * The one audio player (E48). A single <audio> element lives outside React, so
 * the workout keeps playing while the athlete moves between screens, and the
 * phone's lock screen can control it (Media Session).
 */
export interface PlayerState {
  /** workout whose audio is loaded; null = nothing to control, the dock is hidden */
  workoutKey: string | null
  title: string
  playing: boolean
  time: number
  duration: number
  /** the stored file is gone or the browser cannot play it */
  failed: boolean
}

const IDLE: PlayerState = {
  workoutKey: null,
  title: '',
  playing: false,
  time: 0,
  duration: 0,
  failed: false,
}
export const usePlayer = create<PlayerState>()(() => IDLE)

/** One workout done on one day, as far as its audio was played: where to go on, and what was heard. */
export interface AudioRun {
  /** the program day; null while no screen that knows it has played or followed the audio */
  day: string | null
  time: number
  duration: number
  heard: readonly Stretch[]
  /** when it last played, in ms */
  at: number
}

export const SEEK_SECONDS = 15
const DUCKED = 0.25
/** the runs, so a reload in the middle of a workout does not start over */
const RUNS_KEY = 'workout-audio-runs'
/** a workout left longer ago is not gone on with */
const RUN_MS = 3 * 60 * 60 * 1000

let element: HTMLAudioElement | null = null
let url: string | null = null
/** what was heard of the loaded workout before its file was loaded this time */
let heardBefore: readonly Stretch[] = []
/** where the file being loaded has to go on */
let startAt = 0
/** counts what is loaded or closed, so a file that arrives late is not used any more */
let turn = 0

type Runs = Record<string, AudioRun | undefined>
const useRuns = create<Runs>()(() => {
  try {
    return JSON.parse(sessionStorage.getItem(RUNS_KEY) ?? '{}') as Runs
  } catch {
    return {}
  }
})

function saveRun(workoutKey: string, run: AudioRun | undefined): void {
  useRuns.setState({ [workoutKey]: run })
  try {
    sessionStorage.setItem(RUNS_KEY, JSON.stringify(useRuns.getState()))
  } catch {
    // no storage — a reload then starts at 0:00
  }
}

const fresh = (run: AudioRun | undefined) =>
  run !== undefined && Date.now() - run.at < RUN_MS ? run : undefined

/** A workout's audio as far as it was played in the last hours, loaded or not. */
export function useAudioRun(workoutKey: string): AudioRun | undefined {
  return useRuns((runs) => fresh(runs[workoutKey]))
}

/** The run belongs to this day, unless it has one already. */
export function claimAudioRun(workoutKey: string, day: string): void {
  const run = useRuns.getState()[workoutKey]
  if (run?.day === null) saveRun(workoutKey, { ...run, day })
}

/** The workout is done and saved: the next time starts over. Its audio plays on. */
export function finishAudioRun(workoutKey: string): void {
  saveRun(workoutKey, undefined)
}

/** Put the audio of a workout away, if it is the loaded one. */
export function closeWorkoutAudio(workoutKey: string): void {
  if (usePlayer.getState().workoutKey === workoutKey) closeAudio()
}

// the file of the loaded workout was replaced or removed
useAudioLibrary.subscribe((now, before) => {
  const { workoutKey } = usePlayer.getState()
  if (workoutKey !== null && now.files[workoutKey] !== before.files[workoutKey]) closeAudio()
})

function player(): HTMLAudioElement {
  if (element !== null) return element
  const audio = new Audio()
  audio.preload = 'auto'
  const sync = () =>
    usePlayer.setState({
      playing: !audio.paused && !audio.ended,
      time: audioPosition(),
      duration: Number.isFinite(audio.duration) ? audio.duration : 0,
    })
  for (const event of ['play', 'pause', 'ended', 'seeked', 'durationchange', 'timeupdate']) {
    audio.addEventListener(event, sync)
  }
  // Not before the metadata: Chrome would count everything up to there as played.
  audio.addEventListener('loadedmetadata', () => {
    // a shorter file than the one that was left starts over
    if (startAt > 0 && !(startAt >= audio.duration - 1)) audio.currentTime = startAt
  })
  audio.addEventListener('timeupdate', () => {
    const { workoutKey } = usePlayer.getState()
    const run = workoutKey === null ? undefined : useRuns.getState()[workoutKey]
    const { currentTime, duration, played } = audio
    // no run: it is finished. No length: a closed file still sends its last event
    if (workoutKey === null || run === undefined || Number.isNaN(duration)) return
    saveRun(workoutKey, {
      ...run,
      time: currentTime,
      duration: Number.isFinite(duration) ? duration : 0,
      // the browser keeps these itself, so they are right with the screen off too
      heard: [
        ...heardBefore,
        ...Array.from(
          { length: played.length },
          (_, i) => [played.start(i), played.end(i)] as const,
        ),
      ],
      at: Date.now(),
    })
  })
  audio.addEventListener('error', () => {
    if (audio.src !== '') usePlayer.setState({ playing: false, failed: true })
  })
  element = audio
  return audio
}

function lockScreenControls(title: string): void {
  if (!('mediaSession' in navigator)) return
  const session = navigator.mediaSession
  session.metadata = new MediaMetadata({ title })
  const on = (action: MediaSessionAction, run: (d: MediaSessionActionDetails) => void) => {
    try {
      session.setActionHandler(action, run)
    } catch {
      // this browser does not know the action
    }
  }
  on('play', () => void resumeAudio())
  on('pause', pauseAudio)
  on('seekbackward', (d) => seekAudioBy(-(d.seekOffset ?? SEEK_SECONDS)))
  on('seekforward', (d) => seekAudioBy(d.seekOffset ?? SEEK_SECONDS))
  on('seekto', (d) => d.seekTime !== undefined && seekAudioTo(d.seekTime))
}

/**
 * Start a workout's audio for a program day, where it was left in the last
 * hours. Another day is a run of its own; a screen that knows no day goes on
 * with the run there is.
 */
export async function playWorkoutAudio(
  workoutKey: string,
  title: string,
  day: string | null = null,
): Promise<void> {
  const audio = player()
  const current = usePlayer.getState()
  const loaded = current.workoutKey === workoutKey && !current.failed
  const left = fresh(useRuns.getState()[workoutKey])
  const same = day === null || left?.day === day || (loaded && left?.day === null)
  if (!loaded || left === undefined || !same) {
    closeAudio()
    const mine = turn
    usePlayer.setState({ ...IDLE, workoutKey, title })
    const run =
      left !== undefined && same ? left : { day, time: 0, duration: 0, heard: [], at: Date.now() }
    saveRun(workoutKey, { ...run, at: Date.now() })
    heardBefore = run.heard
    const ended = run.duration > 0 && run.duration - run.time < 1
    startAt = ended ? 0 : run.time // set now: Skip or the slider may move it while the file is read
    usePlayer.setState({ time: startAt })
    const blob = await audioBlob(workoutKey)
    if (turn !== mine) return // closed or changed meanwhile
    if (blob === null) {
      usePlayer.setState({ failed: true })
      return
    }
    url = URL.createObjectURL(blob)
    audio.src = url
    lockScreenControls(title)
  }
  if (day !== null) claimAudioRun(workoutKey, day)
  await resumeAudio()
}

export async function resumeAudio(): Promise<void> {
  const { workoutKey, title } = usePlayer.getState()
  const run = workoutKey === null ? undefined : useRuns.getState()[workoutKey]
  if (workoutKey !== null && run !== undefined && fresh(run) === undefined) {
    return playWorkoutAudio(workoutKey, title) // paused hours ago: this is another workout
  }
  try {
    await player().play()
  } catch {
    // the browser wants another tap, or the file is broken ('error' reports that)
    usePlayer.setState({ playing: false })
  }
}

export function pauseAudio(): void {
  player().pause()
}

/** Where the audio is, in seconds; while the file is loading, where it will start. */
function audioPosition(): number {
  if (element === null) return 0
  return Number.isNaN(element.duration) ? startAt : element.currentTime
}

/** Quieter while something else has to be heard. */
export function duckAudio(quiet: boolean): void {
  player().volume = quiet ? DUCKED : 1
}

export function seekAudioTo(seconds: number): void {
  const audio = player()
  const end = Number.isFinite(audio.duration) ? audio.duration : seconds
  const time = Math.max(0, Math.min(end, seconds))
  if (Number.isNaN(audio.duration)) startAt = time
  else audio.currentTime = time
  usePlayer.setState({ time }) // the element reports it only once it is there
}

export function seekAudioBy(seconds: number): void {
  seekAudioTo(audioPosition() + seconds)
}

/** Stop and put the dock away. */
export function closeAudio(): void {
  turn++
  if (element !== null) {
    element.pause()
    element.volume = 1 // closed in the middle of a cue
    element.removeAttribute('src')
    element.load() // called in a tap, it is also what lets an iPhone play after the file is read
  }
  if (url !== null) URL.revokeObjectURL(url)
  url = null
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = null
  usePlayer.setState(IDLE)
}
