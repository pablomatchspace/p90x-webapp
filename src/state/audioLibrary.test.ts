// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  audioBlob,
  loadAudioLibrary,
  removeAudioFiles,
  storeAudioFile,
  useAudioLibrary,
} from './audioLibrary'

/** E48: the files in IndexedDB and the list the screens read, on a small fake database. */
const disk = new Map<string, unknown>()
/** 'full' = a write is aborted after its request succeeded, like a full disk does */
let mode: 'ok' | 'full' = 'ok'
/** runs before a transaction starts, to let something else happen in between */
let before: (() => void) | null = null

function fakeOpen() {
  const request: Record<string, unknown> = {}
  const db = {
    close() {},
    transaction(_store: string, access: string) {
      before?.()
      const tx: Record<string, () => void> = {}
      const draft = new Map(disk)
      const done = (result: unknown) => ({ result })
      const store = {
        put: (value: unknown, key: string) => (draft.set(key, value), done(key)),
        get: (key: string) => done(draft.get(key)),
        getAll: () => done([...draft.values()]),
        getAllKeys: () => done([...draft.keys()]),
        count: (key: string) => done(draft.has(key) ? 1 : 0),
        delete: (key: string) => (draft.delete(key), done(undefined)),
      }
      queueMicrotask(() => {
        if (access === 'readwrite' && mode === 'full') return tx.onabort()
        if (access === 'readwrite') {
          disk.clear()
          for (const [key, value] of draft) disk.set(key, value)
        }
        tx.oncomplete()
      })
      return Object.assign(tx, { objectStore: () => store })
    },
  }
  queueMicrotask(() => {
    request.result = db
    ;(request.onsuccess as () => void)()
  })
  return request
}

const mp3 = (bytes: number) => new File([new Uint8Array(bytes)], 'CVX.mp3', { type: 'audio/mpeg' })
const sizes = () =>
  Object.fromEntries(
    Object.entries(useAudioLibrary.getState().files).map(([key, { size }]) => [key, size]),
  )

beforeEach(() => {
  disk.clear()
  mode = 'ok'
  before = null
  vi.stubGlobal('indexedDB', { open: fakeOpen })
  useAudioLibrary.setState({ files: {} })
})

describe('audio library', () => {
  it('keeps a file for its workout, replaces it, and lists it again after a reload', async () => {
    expect(await storeAudioFile('x3-cvx', mp3(3))).toBe(true)
    expect(await storeAudioFile('x3-cvx', mp3(5))).toBe(true)
    expect(sizes()).toEqual({ 'x3-cvx': 5 })
    useAudioLibrary.setState({ files: {} })
    await loadAudioLibrary()
    expect(sizes()).toEqual({ 'x3-cvx': 5 })
    expect((await audioBlob('x3-cvx'))?.size).toBe(5)
    expect(await audioBlob('x3-mmx')).toBeNull()
  })

  it('says so when there is no room, and lists nothing that is not there', async () => {
    mode = 'full'
    expect(await storeAudioFile('x3-cvx', mp3(3))).toBe(false)
    expect(sizes()).toEqual({})
  })

  it('says so when the file cannot be read', async () => {
    const gone = Object.assign(mp3(3), { arrayBuffer: () => Promise.reject(new Error('gone')) })
    expect(await storeAudioFile('x3-cvx', gone)).toBe(false)
  })

  it('does not lose a file that is stored while the list is being read', async () => {
    await storeAudioFile('x3-mmx', mp3(7))
    useAudioLibrary.setState({ files: {} })
    before = () => {
      before = null
      useAudioLibrary.setState({ files: { 'x3-cvx': { size: 3 } } }) // finished in between
    }
    await loadAudioLibrary()
    expect(sizes()).toEqual({ 'x3-cvx': 3, 'x3-mmx': 7 })
  })

  it('reads keys and files as of the same moment', async () => {
    await storeAudioFile('b', mp3(7))
    useAudioLibrary.setState({ files: {} })
    let transactions = 0
    before = () => {
      // another tab stores a file that sorts first, between two reads
      if (++transactions === 2) {
        const rest = [...disk]
        disk.clear()
        disk.set('a', { size: 1, blob: new Blob() })
        for (const [key, value] of rest) disk.set(key, value)
      }
    }
    await loadAudioLibrary()
    expect(sizes()).toEqual({ b: 7 })
  })

  it('removes files, and keeps listing one that could not be removed', async () => {
    await storeAudioFile('x3-cvx', mp3(3))
    await storeAudioFile('x3-mmx', mp3(4))
    await removeAudioFiles(['x3-cvx'])
    expect(sizes()).toEqual({ 'x3-mmx': 4 })
    mode = 'full'
    await removeAudioFiles(['x3-mmx'])
    expect(sizes()).toEqual({ 'x3-mmx': 4 })
  })

  it('is empty without a database', async () => {
    vi.stubGlobal('indexedDB', undefined)
    await loadAudioLibrary()
    expect(sizes()).toEqual({})
    expect(await storeAudioFile('x3-cvx', mp3(3))).toBe(false)
  })
})
