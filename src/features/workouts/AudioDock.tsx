import { Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react'
import { useEffect } from 'react'
import { onCue } from './audio'
import { mmss } from './timerUtils'
import { useFeature } from '@/state/selectors'
import {
  closeAudio,
  duckAudio,
  pauseAudio,
  resumeAudio,
  SEEK_SECONDS,
  seekAudioBy,
  seekAudioTo,
  usePlayer,
} from '@/state/workoutAudio'

const shape = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg'
const button = `${shape} text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800`

/**
 * Controls of the workout audio (E48), docked above the navigation on every
 * screen for as long as a workout's audio is loaded. Cues of the workout timer
 * turn it down while they sound.
 */
export function AudioDock() {
  const { workoutKey, title, playing, time, duration, failed } = usePlayer()
  const enabled = useFeature('workoutAudio')
  useEffect(() => (workoutKey === null ? undefined : onCue(duckAudio)), [workoutKey])
  useEffect(() => {
    if (!enabled) closeAudio()
  }, [enabled])
  if (workoutKey === null) return null
  return (
    <section
      aria-label="Workout audio"
      className="fixed inset-x-0 bottom-[calc(3.45rem+max(env(safe-area-inset-bottom),0.375rem))] z-30 border-t border-zinc-200 bg-white px-3 py-1.5 md:bottom-0 md:left-56 md:pr-[max(env(safe-area-inset-right),0.75rem)] md:pb-[max(env(safe-area-inset-bottom),0.375rem)] dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="mx-auto flex max-w-5xl items-center gap-1">
        {failed ? (
          <p role="alert" className="flex-1 text-sm text-rose-600 dark:text-rose-400">
            {title}: this file cannot be played. Load it again in Settings.
          </p>
        ) : (
          <>
            <button
              type="button"
              aria-label={playing ? 'Pause audio' : 'Play audio'}
              onClick={() => (playing ? pauseAudio() : void resumeAudio())}
              className={`${shape} bg-red-600 text-white hover:bg-red-700`}
            >
              {playing ? (
                <Pause className="h-5 w-5" aria-hidden />
              ) : (
                <Play className="h-5 w-5" aria-hidden />
              )}
            </button>
            <button
              type="button"
              aria-label={`Back ${SEEK_SECONDS} seconds`}
              onClick={() => seekAudioBy(-SEEK_SECONDS)}
              className={button}
            >
              <RotateCcw className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              aria-label={`Forward ${SEEK_SECONDS} seconds`}
              onClick={() => seekAudioBy(SEEK_SECONDS)}
              className={button}
            >
              <RotateCw className="h-5 w-5" aria-hidden />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate font-medium">{title}</span>
                <span className="whitespace-nowrap text-zinc-500 tabular-nums dark:text-zinc-400">
                  {mmss(Math.floor(time))} / {mmss(Math.floor(duration))}
                </span>
              </div>
              <input
                type="range"
                aria-label="Audio position"
                aria-valuetext={`${mmss(Math.floor(time))} of ${mmss(Math.floor(duration))}`}
                min={0}
                max={Math.max(1, Math.floor(duration))}
                value={Math.min(Math.floor(time), Math.max(1, Math.floor(duration)))}
                onChange={(e) => seekAudioTo(Number(e.target.value))}
                className="block h-5 w-full accent-red-600"
              />
            </div>
          </>
        )}
        <button type="button" aria-label="Close audio" onClick={closeAudio} className={button}>
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </section>
  )
}
