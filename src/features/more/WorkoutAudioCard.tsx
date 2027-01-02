import { useRef, useState } from 'react'
import { FileAudio, Trash2 } from 'lucide-react'
import { InfoTip } from '@/components/InfoTip'
import { Card } from '@/components/Page'
import { programLabel, workoutsFor } from '@/lib/shared'
import { matchAudioFile } from '@/lib/workouts'
import { removeAudioFiles, storeAudioFile, useAudioLibrary } from '@/state/audioLibrary'
import { useFeature, useSettings } from '@/state/selectors'

const megabytes = (bytes: number) => `${Math.max(1, Math.round(bytes / 1e6))} MB`

interface Result {
  stored: number
  unknown: string[]
  /** could not be read or did not fit */
  failed: string[]
}

/**
 * E48: copy the audio of workouts into this browser, so it plays offline inside
 * the app. Files find their workout by name.
 */
export function WorkoutAudioCard() {
  const { program } = useSettings()
  const enabled = useFeature('workoutAudio')
  const files = useAudioLibrary((s) => s.files)
  const fileRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [confirming, setConfirming] = useState(false)
  if (!enabled) return null

  async function onFiles(list: File[]) {
    const next: Result = { stored: 0, unknown: [], failed: [] }
    setResult(null)
    for (const [i, file] of list.entries()) {
      setProgress(`Copying ${i + 1} of ${list.length}…`)
      const key = matchAudioFile(file.name, program.suite)
      if (key === null) next.unknown.push(file.name)
      else if (await storeAudioFile(key, file)) next.stored++
      else next.failed.push(file.name)
    }
    setProgress(null)
    setResult(next)
  }

  const own = workoutsFor(program.suite).filter((w) => files[w.key] !== undefined)
  const ownKeys = new Set(own.map((w) => w.key))
  const others = Object.keys(files).filter((key) => !ownKeys.has(key))
  const size = (keys: string[]) => keys.reduce((sum, key) => sum + files[key].size, 0)
  const total = Object.keys(files).length
  const ghostBtn =
    'rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800'

  return (
    <Card>
      <InfoTip
        label="Workout audio"
        help="Pick the audio files of your program, for example MP3s on this device or in your cloud drive. They are copied into this browser and play inside the app, offline and with the screen off. A file finds its workout by its name, so name it like the workout. The files stay on this device: backups and cloud sync do not include them."
      >
        {(toggle) => (
          <div className="flex items-center gap-1">
            <h2 className="text-base font-semibold">Workout audio</h2>
            {toggle}
          </div>
        )}
      </InfoTip>
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.m4a,.ogg,.wav"
        aria-label="Workout audio files"
        className="hidden"
        onChange={(e) => {
          const list = [...(e.target.files ?? [])]
          if (list.length > 0) void onFiles(list)
          e.target.value = ''
        }}
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={progress !== null}
          onClick={() => fileRef.current?.click()}
          className={`flex items-center gap-1.5 ${ghostBtn}`}
        >
          <FileAudio className="h-4 w-4" aria-hidden />
          Load audio files…
        </button>
        {total > 0 ? (
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            {total} {total === 1 ? 'file' : 'files'} · {megabytes(size(Object.keys(files)))}
          </span>
        ) : null}
      </div>
      {progress !== null ? (
        <p role="status" className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {progress} Keep this page open.
        </p>
      ) : null}
      {result !== null ? (
        <div className="mt-2 text-sm">
          {result.stored > 0 ? (
            <p role="status" className="text-emerald-700 dark:text-emerald-400">
              Audio ready for {result.stored} {result.stored === 1 ? 'workout' : 'workouts'}.
            </p>
          ) : null}
          {result.unknown.length > 0 ? (
            <p role="alert" className="text-rose-600 dark:text-rose-400">
              No workout with this name: {result.unknown.join(', ')}. If several programs have it,
              put the program in front: &ldquo;DIG IN - Chest 1.mp3&rdquo;.
            </p>
          ) : null}
          {result.failed.length > 0 ? (
            <p role="alert" className="text-rose-600 dark:text-rose-400">
              Could not be copied (unreadable, or not enough space): {result.failed.join(', ')}
            </p>
          ) : null}
        </div>
      ) : null}
      {own.length > 0 ? (
        <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
          {own.map((w) => (
            <li key={w.key} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{w.name}</span>
              <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                {megabytes(files[w.key].size)}
              </span>
              <button
                type="button"
                aria-label={`Remove audio of ${w.name}`}
                onClick={() => void removeAudioFiles([w.key])}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {others.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-zinc-500 dark:text-zinc-400">
            {others.length} {others.length === 1 ? 'file' : 'files'} of programs other than{' '}
            {programLabel(program)} · {megabytes(size(others))}
          </span>
          {confirming ? (
            <span className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirming(false)
                  void removeAudioFiles(others)
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
              >
                Yes, remove {others.length} {others.length === 1 ? 'file' : 'files'}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className={ghostBtn}>
                Keep
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className={ghostBtn}>
              Remove these
            </button>
          )}
        </div>
      ) : null}
    </Card>
  )
}
