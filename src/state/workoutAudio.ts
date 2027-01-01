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

/** One workout's audio as far as it was played: where to go on, and what was heard. */
export interface AudioRun {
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
/** left this close to the end, the workout was over: the next time starts at 0:00 */
const OVER_SECONDS = 60
/** a workout left longer ago is not gone on with */
const RUN_MS = 3 * 60 * 60 * 1000

let element: HTMLAudioElement | null = null
let url: string | null = null
/** what was heard of the loaded workout before its file was loaded this time */
let heardBefore: readonly Stretch[] = []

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

/** The workout is done: put its audio away, and start over the next time. */
export function forgetAudioRun(workoutKey: string): void {
  if (usePlayer.getState().workoutKey === workoutKey) closeAudio()
  saveRun(workoutKey, undefined)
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
      time: audio.currentTime,
      duration: Number.isFinite(audio.duration) ? audio.duration : 0,
    })
  for (const event of ['play', 'pause', 'ended', 'seeked', 'durationchange', 'timeupdate']) {
    audio.addEventListener(event, sync)
  }
  audio.addEventListener('timeupdate', () => {
    const { workoutKey } = usePlayer.getState()
    // a closed file still sends its last event, when the next one is not loaded yet
    if (workoutKey === null || !Number.isFinite(audio.duration)) return
    const { currentTime, duration, played } = audio
    saveRun(workoutKey, {
      time: duration - currentTime < OVER_SECONDS ? 0 : currentTime,
      duration,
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

/** Start a workout's audio, where it was left in the last hours. */
export async function playWorkoutAudio(workoutKey: string, title: string): Promise<void> {
  const audio = player()
  const current = usePlayer.getState()
  if (current.workoutKey !== workoutKey || current.failed) {
    closeAudio()
    usePlayer.setState({ ...IDLE, workoutKey, title })
    const blob = await audioBlob(workoutKey)
    if (usePlayer.getState().workoutKey !== workoutKey) return // closed or changed meanwhile
    if (blob === null) {
      usePlayer.setState({ failed: true })
      return
    }
    const run = fresh(useRuns.getState()[workoutKey])
    if (run === undefined || run.time === 0) saveRun(workoutKey, undefined) // starts over
    heardBefore = (run?.time ?? 0) > 0 ? (run?.heard ?? []) : []
    url = URL.createObjectURL(blob)
    audio.src = url
    audio.currentTime = run?.time ?? 0
    lockScreenControls(title)
  }
  await resumeAudio()
}

export async function resumeAudio(): Promise<void> {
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

/** Where the audio is, in seconds. */
export function audioPosition(): number {
  return element?.currentTime ?? 0
}

/** Quieter while something else has to be heard. */
export function duckAudio(quiet: boolean): void {
  player().volume = quiet ? DUCKED : 1
}

export function seekAudioTo(seconds: number): void {
  const audio = player()
  const end = Number.isFinite(audio.duration) ? audio.duration : seconds
  const time = Math.max(0, Math.min(end, seconds))
  audio.currentTime = time
  usePlayer.setState({ time }) // the element reports it only once it is there
}

export function seekAudioBy(seconds: number): void {
  seekAudioTo(player().currentTime + seconds)
}

/** Stop and put the dock away. */
export function closeAudio(): void {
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
