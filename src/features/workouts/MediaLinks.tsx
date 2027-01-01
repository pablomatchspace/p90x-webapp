import { ExternalLink, Headphones, MonitorPlay, Play } from 'lucide-react'
import { MEDIA_KIND_LABELS, MEDIA_KINDS } from '@/lib/shared'
import { useAudioLibrary } from '@/state/audioLibrary'
import { useFeature, useWorkoutLinks } from '@/state/selectors'
import { playWorkoutAudio, usePlayer } from '@/state/workoutAudio'

const KIND_ICONS = { video: MonitorPlay, audio: Headphones } as const

/**
 * E23: launch buttons for a workout's configured media deeplinks. Renders
 * nothing until the athlete pastes a link in Settings; each link opens in a
 * new tab so the session video/audio plays alongside the log screens. The
 * settings layer only ever stores absolute http(s) URLs, and `noopener
 * noreferrer` keeps the opened tab off this window.
 *
 * E48: audio stored on this device plays inside the app and takes the place of
 * the audio link, unless the file turns out to be broken; its controls are in
 * the AudioDock.
 */
export function MediaLinks({
  workoutKey,
  workoutName,
  programDayId,
  ownAudioButton = false,
}: {
  workoutKey: string
  workoutName: string
  /** the day the screen is about, so the audio counts for it */
  programDayId?: string
  /** the screen has its own way to start the stored audio (E49) */
  ownAudioButton?: boolean
}) {
  const links = useWorkoutLinks(workoutKey)
  const linksOn = useFeature('workoutLinks')
  const stored = useAudioLibrary((s) => s.files[workoutKey] !== undefined)
  const playerOn = useFeature('workoutAudio')
  const loaded = usePlayer((s) => s.workoutKey === workoutKey && !s.failed)
  const failed = usePlayer((s) => s.workoutKey === workoutKey && s.failed)
  const inApp = playerOn && stored
  const kinds = MEDIA_KINDS.filter(
    (kind) => linksOn && links?.[kind] !== undefined && !(kind === 'audio' && inApp && !failed),
  )
  return (
    <>
      {inApp && !loaded && !ownAudioButton ? (
        <button
          type="button"
          aria-label={`Play ${workoutName} audio`}
          onClick={() => void playWorkoutAudio(workoutKey, workoutName, programDayId)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <Play className="h-4 w-4" aria-hidden />
          Play audio
        </button>
      ) : null}
      {kinds.map((kind) => {
        const Icon = KIND_ICONS[kind]
        return (
          <a
            key={kind}
            href={links?.[kind]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${workoutName} ${kind} in a new tab`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Icon className="h-4 w-4" aria-hidden />
            {MEDIA_KIND_LABELS[kind]}
            <ExternalLink className="h-3 w-3 text-zinc-400" aria-hidden />
          </a>
        )
      })}
    </>
  )
}
