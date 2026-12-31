import { hasWorkout } from './programData'

/**
 * E23: per-workout media deeplinks. The athlete pastes a video and/or audio URL
 * for each routine in Settings; the Today card and workout screens then offer
 * an "open in a new tab" launch button. Only absolute http(s) URLs are ever
 * stored or rendered — anything else (javascript:, data:, relative paths…)
 * is rejected at every layer, so a pasted link can never run script in the app.
 */

export type MediaKind = 'video' | 'audio'

export const MEDIA_KINDS: readonly MediaKind[] = ['video', 'audio']

export const MEDIA_KIND_LABELS: Record<MediaKind, string> = {
  video: 'Video',
  audio: 'Audio',
}

/** True when `raw` parses as an absolute URL with an http or https scheme. */
export function isHttpUrl(raw: string): boolean {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return false
  }
  return url.protocol === 'http:' || url.protocol === 'https:'
}

export type LinkParse =
  | { ok: true; url: string | null } // null = cleared (empty input)
  | { ok: false }

/**
 * Interpret a settings-field value: blank clears the link, a valid http(s) URL
 * stores it trimmed, anything else is invalid (kept out of state entirely so
 * the UI can flag it without half-saving).
 */
export function parseLinkInput(raw: string): LinkParse {
  const trimmed = raw.trim()
  if (trimmed === '') return { ok: true, url: null }
  return isHttpUrl(trimmed) ? { ok: true, url: trimmed } : { ok: false }
}

/**
 * Per-workout media deeplinks (E23): set or clear one workout's video/audio
 * link on the settings slice. Live mutation bypasses Zod, so the http(s)-only
 * rule is enforced here too — anything else is ignored rather than stored.
 * `null` clears; a workout whose links all clear drops out of the record.
 * Unknown workout keys are ignored.
 */
export function applyWorkoutLink(
  links: Record<string, { video?: string; audio?: string }>,
  workoutKey: string,
  kind: MediaKind,
  url: string | null,
): void {
  if (!hasWorkout(workoutKey)) return
  const trimmed = url?.trim() ?? null
  if (trimmed !== null && !isHttpUrl(trimmed)) return
  if (trimmed === null) {
    const entry = links[workoutKey]
    if (entry === undefined) return
    delete entry[kind]
    if (entry.video === undefined && entry.audio === undefined) delete links[workoutKey]
  } else {
    ;(links[workoutKey] ??= {})[kind] = trimmed
  }
}

/**
 * E45: merge a loaded links file. A link in the file replaces the stored one of the
 * same workout and kind; every other link stays. Returns how many workouts it covered.
 */
export function mergeWorkoutLinks(
  links: Record<string, { video?: string; audio?: string }>,
  incoming: Record<string, { video?: string; audio?: string }>,
): number {
  const known = Object.entries(incoming).filter(([key]) => hasWorkout(key))
  for (const [key, link] of known)
    for (const kind of MEDIA_KINDS)
      if (link[kind] !== undefined) applyWorkoutLink(links, key, kind, link[kind])
  return known.length
}
