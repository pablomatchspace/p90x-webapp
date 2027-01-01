import { create } from 'zustand'
import { audioBlob } from '@/state/audioLibrary'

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

export const SEEK_SECONDS = 15
const DUCKED = 0.25
/** where the audio was, so a reload in the middle of a workout does not start over */
const POSITION_KEY = 'workout-audio-position'
/** left this close to the end, the workout was over: the next time starts at 0:00 */
const OVER_SECONDS = 60

let element: HTMLAudioElement | null = null
let url: string | null = null

function savedPosition(workoutKey: string): number {
  try {
    const saved = JSON.parse(sessionStorage.getItem(POSITION_KEY) ?? 'null') as {
      key?: string
      time?: number
    } | null
    return saved?.key === workoutKey && typeof saved.time === 'number' ? saved.time : 0
  } catch {
    return 0
  }
}

function savePosition(key: string, time: number): void {
  try {
    sessionStorage.setItem(POSITION_KEY, JSON.stringify({ key, time }))
  } catch {
    // no storage — a reload then starts at 0:00
  }
}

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
    if (workoutKey === null) return
    const over = audio.duration - audio.currentTime < OVER_SECONDS
    savePosition(workoutKey, over ? 0 : audio.currentTime)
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

/** Start a workout's audio, where it was left in this session. */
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
    url = URL.createObjectURL(blob)
    audio.src = url
    audio.currentTime = savedPosition(workoutKey)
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
  audio.currentTime = Math.max(0, Math.min(end, seconds))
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
    element.load()
  }
  if (url !== null) URL.revokeObjectURL(url)
  url = null
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = null
  usePlayer.setState(IDLE)
}
