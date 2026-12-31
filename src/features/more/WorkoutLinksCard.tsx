import { useEffect, useRef, useState } from 'react'
import { FileUp } from 'lucide-react'
import { InfoTip } from '@/components/InfoTip'
import { Card } from '@/components/Page'
import { MEDIA_KINDS, parseLinkInput, parseLinksFile, type MediaKind } from '@/lib/shared'
import { workoutsFor } from '@/lib/shared'
import { loadWorkoutLinks, updateWorkoutLink } from '@/state/actions'
import { useFeature, useSettings } from '@/state/selectors'

/**
 * E23: one URL field per workout × media kind. Values commit on blur (or
 * Enter); a non-http(s) input is flagged inline and never reaches the store —
 * the same rule the schema and the action enforce. Blanking a field clears
 * the link, which removes its launch button everywhere.
 */
function LinkField({
  workoutKey,
  workoutName,
  kind,
  value,
}: {
  workoutKey: string
  workoutName: string
  kind: MediaKind
  value: string | undefined
}) {
  const [draft, setDraft] = useState(value ?? '')
  const [invalid, setInvalid] = useState(false)

  // re-seed when the stored value changes underneath (import, restore, sync pull)
  useEffect(() => {
    setDraft(value ?? '')
    setInvalid(false)
  }, [value])

  function commit() {
    const parsed = parseLinkInput(draft)
    if (!parsed.ok) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    if (parsed.url !== (value ?? null)) updateWorkoutLink(workoutKey, kind, parsed.url)
  }

  const label = `${workoutName} ${kind} link`
  return (
    <div className="min-w-0 flex-1">
      <label
        className="block text-xs text-zinc-500 dark:text-zinc-400"
        htmlFor={`link-${workoutKey}-${kind}`}
      >
        {kind === 'video' ? 'Video' : 'Audio'}
      </label>
      <input
        id={`link-${workoutKey}-${kind}`}
        type="url"
        inputMode="url"
        aria-label={label}
        aria-invalid={invalid}
        placeholder="https://…"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        className={`mt-0.5 w-full rounded-lg border bg-white px-3 py-1.5 text-sm dark:bg-zinc-950 ${
          invalid ? 'border-rose-400 dark:border-rose-700' : 'border-zinc-300 dark:border-zinc-700'
        }`}
      />
      {invalid ? (
        <p role="alert" className="mt-0.5 text-xs text-rose-600 dark:text-rose-400">
          Enter a full http(s) link
        </p>
      ) : null}
    </div>
  )
}

/**
 * E45: load the links of every program from one private JSON file. The file stays with
 * the athlete, because this app and its code are public.
 */
function LoadLinksFile() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  async function onFile(file: File) {
    // an unreadable file (a Drive file while offline) gets the same error as a wrong one
    const parsed = parseLinksFile(await file.text().catch(() => ''))
    if (!parsed.ok) {
      setResult({ ok: false, text: parsed.error })
      return
    }
    const count = loadWorkoutLinks(parsed.links)
    setResult({ ok: true, text: `Links loaded for ${count} workout${count === 1 ? '' : 's'}.` })
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-3">
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        aria-label="Workout links file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void onFile(f)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="flex items-center gap-1.5 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
      >
        <FileUp className="h-4 w-4" aria-hidden />
        Load links file…
      </button>
      {result !== null ? (
        <p
          role={result.ok ? 'status' : 'alert'}
          className={`text-sm ${
            result.ok
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {result.text}
        </p>
      ) : null}
    </div>
  )
}

export function WorkoutLinksCard() {
  const { workoutLinks: links, program } = useSettings()
  const enabled = useFeature('workoutLinks')
  if (!enabled) return null
  return (
    <Card>
      <InfoTip
        label="Workout links"
        help="Paste a video and/or audio link for each routine — a launch button then appears on that workout’s cards and opens the session in a new tab. Links must be full http(s) URLs (a streaming site, your media server…). Blank a field to remove its button. A links file fills in every program at once: its links replace yours for the same workout, and your other links stay."
      >
        {(toggle) => (
          <div className="flex items-center gap-1">
            <h2 className="text-base font-semibold">Workout links</h2>
            {toggle}
          </div>
        )}
      </InfoTip>
      <LoadLinksFile />
      <div className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
        {workoutsFor(program.suite)
          .filter((w) => w.style !== 'rest')
          .map((w) => (
            <div key={w.key} className="py-2">
              <div className="text-sm font-medium">{w.name}</div>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:gap-3">
                {MEDIA_KINDS.map((kind) => (
                  <LinkField
                    key={kind}
                    workoutKey={w.key}
                    workoutName={w.name}
                    kind={kind}
                    value={links[w.key]?.[kind]}
                  />
                ))}
              </div>
            </div>
          ))}
      </div>
    </Card>
  )
}
