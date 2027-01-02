import { appStateSchema, SCHEMA_VERSION, type AppState } from './schema'

export type MigrationResult =
  { ok: true; state: AppState; migrated: boolean } | { ok: false; error: string }

/**
 * Stepwise vN → vN+1 transforms (PRD US-004/US-012). Each mutates a private
 * clone in place and only adds what its version introduced; full Zod validation
 * runs once at the end, so old exports and old localStorage snapshots keep
 * importing through every entry path (boot, file import, backup, cloud pull).
 */
const MIGRATIONS: Record<number, (doc: Record<string, unknown>) => void> = {
  // v1 → v2 (E12): per-user focus-playback / rest-timer durations.
  1: (doc) => {
    const settings = doc.settings as { timer?: unknown } | undefined
    if (settings !== undefined && settings.timer === undefined) {
      settings.timer = { workSeconds: 60, restSeconds: 60 }
    }
  },
  // v2 → v3 (E14): normalized-FFMI target.
  2: (doc) => {
    const settings = doc.settings as { targets?: Record<string, unknown> } | undefined
    if (settings?.targets !== undefined && settings.targets.ffmi === undefined) {
      settings.targets.ffmi = null
    }
  },
  // v3 → v4 (E16): play-mode preferences (session.exerciseDone is optional — no backfill).
  3: (doc) => {
    const settings = doc.settings as { player?: unknown } | undefined
    if (settings !== undefined && settings.player === undefined) {
      settings.player = { autoMarkDone: false }
    }
  },
  // v4 → v5 (E19): yoga variant preference.
  4: (doc) => {
    const settings = doc.settings as { yoga?: unknown } | undefined
    if (settings !== undefined && settings.yoga === undefined) {
      settings.yoga = 'classic'
    }
  },
  // v5 → v6 (E20): resistance-training experience for feasibility.
  5: (doc) => {
    const settings = doc.settings as { training?: unknown } | undefined
    if (settings !== undefined && settings.training === undefined) {
      settings.training = 'intermediate'
    }
  },
  // v6 → v7 (E22): nutrition-plan overrides (the targets themselves stay derived).
  6: (doc) => {
    const settings = doc.settings as { nutrition?: unknown } | undefined
    if (settings !== undefined && settings.nutrition === undefined) {
      settings.nutrition = { phaseOverride: null, calorieOverride: null }
    }
  },
  // v7 → v8 (E23): per-workout media deeplinks.
  7: (doc) => {
    const settings = doc.settings as { workoutLinks?: unknown } | undefined
    if (settings !== undefined && settings.workoutLinks === undefined) {
      settings.workoutLinks = {}
    }
  },
  // v8 → v9 (E24 U136): diet-style preference for the target-based layer.
  8: (doc) => {
    const settings = doc.settings as { nutrition?: Record<string, unknown> } | undefined
    if (settings?.nutrition !== undefined && settings.nutrition.dietStyle === undefined) {
      settings.nutrition.dietStyle = 'balanced'
    }
  },
  // v9 → v10 (E26): spoken play-mode announcements, on by default.
  9: (doc) => {
    const settings = doc.settings as { player?: Record<string, unknown> } | undefined
    if (settings?.player !== undefined && settings.player.voiceCues === undefined) {
      settings.player.voiceCues = true
    }
  },
  // v10 → v11 (E28): archived rounds live alongside the active program.
  10: (doc) => {
    if (doc.rounds === undefined) doc.rounds = []
  },
  // v11 → v12 (E30): hands-free voice entry, off by default.
  11: (doc) => {
    const settings = doc.settings as { player?: Record<string, unknown> } | undefined
    if (settings?.player !== undefined && settings.player.voiceHandsFree === undefined) {
      settings.player.voiceHandsFree = false
    }
  },
  // v12 → v13 (E31 U156): ubiquitous-language renames — rounds → archivedRounds,
  // session.status → completion, exercise-round main/secondary → reps/assist
  // (docs/GLOSSARY.md). Values are untouched; renameLogs() walks two known
  // locations (doc.workoutLogs and each archived round's workoutLogs) — a
  // future field that holds another sessions-shaped structure needs a third
  // call site added here by hand; nothing enforces that automatically.
  12: (doc) => {
    type OldRound = { main?: unknown; secondary?: unknown; reps?: unknown; assist?: unknown }
    type OldSession = {
      status?: unknown
      completion?: unknown
      entries?: Record<string, { rounds?: OldRound[] }>
    }
    type Logs = Record<string, { sessions?: OldSession[] }>
    /**
     * Malformed-but-valid-JSON input (a hand-edited or partially-corrupted
     * document) must never throw here, at ANY depth: a well-formed array can
     * still hold a `null` (or otherwise non-object) element, not just a
     * wrong-typed container. `isRecord` gates every property access below, so
     * a malformed element is skipped rather than dereferenced — it still
     * falls through to the Zod validation at the end of migrateToCurrent as a
     * graceful `{ ok: false }` instead of crashing loadState() at boot.
     */
    const isRecord = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null
    const renameLogs = (logs: Logs | undefined) => {
      for (const log of Object.values(logs ?? {})) {
        if (!isRecord(log)) continue
        for (const session of Array.isArray(log.sessions) ? log.sessions : []) {
          if (!isRecord(session)) continue
          if (session.status !== undefined && session.completion === undefined) {
            session.completion = session.status
          }
          delete session.status
          for (const entry of Object.values((session.entries as object | undefined) ?? {})) {
            if (!isRecord(entry)) continue
            for (const round of Array.isArray(entry.rounds) ? entry.rounds : []) {
              if (!isRecord(round)) continue
              if (round.main !== undefined && round.reps === undefined) round.reps = round.main
              if (round.secondary !== undefined && round.assist === undefined) {
                round.assist = round.secondary
              }
              delete round.main
              delete round.secondary
            }
          }
        }
      }
    }
    // Move the archive under its new name without reshaping it: a malformed
    // `rounds`/`archivedRounds` value (wrong type, not just wrong key) is left
    // as-is so the Zod validation at the end of migrateToCurrent still rejects
    // it as corrupt — exactly like it did under the old field name. Only the
    // iteration below is guarded, so renaming never throws regardless of shape.
    if (doc.archivedRounds === undefined) {
      doc.archivedRounds = doc.rounds
    }
    delete doc.rounds
    renameLogs(doc.workoutLogs as Logs | undefined)
    for (const round of Array.isArray(doc.archivedRounds) ? doc.archivedRounds : []) {
      renameLogs(isRecord(round) ? (round.workoutLogs as Logs | undefined) : undefined)
    }
  },
  // v13 → v14 (E33 U160): program suites — the Classic/Lean string becomes a
  // { suite, variant } ref, live and in every archived round. Anything else is
  // left as-is for the final Zod validation to reject.
  13: (doc) => {
    const toRef = (holder: unknown) => {
      if (typeof holder !== 'object' || holder === null) return
      const h = holder as { program?: unknown }
      if (h.program === 'classic' || h.program === 'lean') {
        h.program = { suite: 'p90x', variant: h.program }
      }
    }
    toRef(doc.settings)
    for (const round of Array.isArray(doc.archivedRounds) ? doc.archivedRounds : []) toRef(round)
  },
  // v14 → v15 (E41): feature switches — everything stays on for an existing document.
  14: (doc) => {
    const settings = doc.settings as { disabledFeatures?: unknown } | undefined
    if (settings !== undefined && settings !== null && typeof settings === 'object') {
      if (settings.disabledFeatures === undefined) settings.disabledFeatures = []
    }
  },
  // v15 → v16 (E43): library programs, up to 10 rounds per exercise, remaps past
  // week 13. Only accepts more, so nothing to convert — the bump makes an older
  // app ask for an update instead of calling such a document corrupt.
  15: () => {},
  // v16 → v17 (E46): weigh-ins belong to the athlete, not to a round — each
  // archived round's bodyLog joins the one top-level log. Of two entries for a
  // date the newer log's values win (live, then the latest archive) and the
  // older one only fills what is missing. Anything malformed is carried along
  // or left in place of the log, so the final Zod validation still rejects it.
  16: (doc) => {
    const logs: unknown[] = []
    for (const round of Array.isArray(doc.archivedRounds) ? doc.archivedRounds : []) {
      if (typeof round !== 'object' || round === null) continue
      logs.push(round.bodyLog)
      delete round.bodyLog
    }
    logs.push(doc.bodyLog)
    const broken = logs.find((log) => !Array.isArray(log))
    if (broken !== undefined) {
      doc.bodyLog = broken
      return
    }
    const byDate = new Map<unknown, Record<string, unknown>>()
    const odd: unknown[] = []
    for (const entry of logs.flat()) {
      if (typeof entry !== 'object' || entry === null) {
        odd.push(entry)
        continue
      }
      const newer = Object.entries(entry).filter(([, value]) => value !== null)
      const date = (entry as { date?: unknown }).date
      byDate.set(date, { ...entry, ...byDate.get(date), ...Object.fromEntries(newer) })
    }
    doc.bodyLog = [
      ...[...byDate.values()].sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1)),
      ...odd,
    ]
  },
  // v17 → v18 (E47): INSANITY: Unhinged and its second calendar. Only accepts more.
  17: () => {},
  // v18 → v19 (E50): the planned next program, nothing planned for an existing document.
  18: (doc) => {
    const settings = doc.settings as { nextProgram?: unknown } | undefined
    if (typeof settings === 'object' && settings !== null && settings.nextProgram === undefined) {
      settings.nextProgram = null
    }
  },
  // v19 → v20 (E52): three more programs and session.maxOut, which is optional. Only accepts more.
  19: () => {},
  // v20 → v21 (E53): Performance Academy. Only accepts more.
  20: () => {},
}

export function migrateToCurrent(raw: unknown): MigrationResult {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, error: 'Not a data document (expected a JSON object).' }
  }
  const version = (raw as { schemaVersion?: unknown }).schemaVersion
  if (typeof version !== 'number') {
    return { ok: false, error: 'Missing schemaVersion — not a PowerTracker export.' }
  }
  if (version > SCHEMA_VERSION) {
    return {
      ok: false,
      error: `This file is from a newer app version (schema v${version}, app supports v${SCHEMA_VERSION}). Update the app first.`,
    }
  }
  let doc = raw as Record<string, unknown>
  let migrated = false
  if (version < SCHEMA_VERSION) {
    doc = structuredClone(doc)
    for (let v = version; v < SCHEMA_VERSION; v++) {
      const step = MIGRATIONS[v]
      if (step === undefined) {
        return { ok: false, error: `Unsupported schema version v${version}.` }
      }
      step(doc)
      doc.schemaVersion = v + 1
      migrated = true
    }
  }
  const parsed = appStateSchema.safeParse(doc)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    const where = first?.path.join('.') || '(root)'
    return { ok: false, error: `Invalid data at ${where}: ${first?.message ?? 'unknown error'}` }
  }
  return { ok: true, state: parsed.data, migrated }
}
