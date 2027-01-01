import { create } from 'zustand'

/**
 * The athlete's own workout audio (E48), kept in IndexedDB under the workout
 * key. The files are copied in once and never leave the browser: they are not
 * part of the state document, so export, backup and cloud sync skip them, and
 * a data reset keeps them. Everything resolves instead of throwing — without
 * IndexedDB (private mode) the library is simply empty.
 */
const DB_NAME = 'workout-audio'
const STORE = 'files'

interface StoredFile {
  name: string
  size: number
  blob: Blob
}

export interface AudioLibrary {
  /** false until the stored list has been read once */
  ready: boolean
  /** by workout key */
  files: Record<string, { name: string; size: number }>
}

export const useAudioLibrary = create<AudioLibrary>()(() => ({ ready: false, files: {} }))

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    let request: IDBOpenDBRequest
    try {
      request = indexedDB.open(DB_NAME, 1)
    } catch {
      return resolve(null) // private mode can throw outright
    }
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
    request.onblocked = () => resolve(null)
  })
}

/** Run one transaction; undefined when it failed (a full disk aborts it after the request). */
async function transact<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T | undefined> {
  const db = await openDb()
  if (db === null) return undefined
  try {
    return await new Promise<T | undefined>((resolve) => {
      const tx = db.transaction(STORE, mode)
      const request = action(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(request.result)
      tx.onerror = tx.onabort = () => resolve(undefined)
    })
  } catch {
    return undefined
  } finally {
    db.close()
  }
}

/** Read the list of stored files. Called once when the app starts. */
export async function loadAudioLibrary(): Promise<void> {
  const keys = (await transact('readonly', (s) => s.getAllKeys())) ?? []
  const stored = ((await transact('readonly', (s) => s.getAll())) ?? []) as StoredFile[]
  const files = Object.fromEntries(
    keys.flatMap((key, i) =>
      stored[i] === undefined
        ? []
        : [[String(key), { name: stored[i].name, size: stored[i].size }]],
    ),
  )
  useAudioLibrary.setState({ ready: true, files })
}

/** Copy a file in for a workout, replacing the one it had. False when the browser has no room. */
export async function storeAudioFile(workoutKey: string, file: File): Promise<boolean> {
  // keep the copy when the disk runs low; the browser may decline, which is fine
  void navigator.storage?.persist?.().catch(() => false)
  let blob: Blob
  try {
    // read it now: a file picked from a cloud drive is not on the device yet
    blob = new Blob([await file.arrayBuffer()], { type: file.type || 'audio/mpeg' })
  } catch {
    return false
  }
  const record: StoredFile = { name: file.name, size: blob.size, blob }
  const key = await transact('readwrite', (s) => s.put(record, workoutKey))
  if (key === undefined) return false
  useAudioLibrary.setState((state) => ({
    files: { ...state.files, [workoutKey]: { name: record.name, size: record.size } },
  }))
  return true
}

export async function audioBlob(workoutKey: string): Promise<Blob | null> {
  const record = (await transact('readonly', (s) => s.get(workoutKey))) as StoredFile | undefined
  return record?.blob ?? null
}

export async function removeAudioFiles(workoutKeys: readonly string[]): Promise<void> {
  for (const workoutKey of workoutKeys) {
    await transact('readwrite', (s) => s.delete(workoutKey))
  }
  useAudioLibrary.setState((state) => ({
    files: Object.fromEntries(
      Object.entries(state.files).filter(([key]) => !workoutKeys.includes(key)),
    ),
  }))
}
