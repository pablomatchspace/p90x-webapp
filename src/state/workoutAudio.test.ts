// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** E48/E49: the one audio player, on a fake <audio> element and fake stored files. */
class FakeAudio extends EventTarget {
  static last: FakeAudio
  src = ''
  preload = ''
  volume = 1
  duration = NaN
  paused = true
  ended = false
  ranges: [number, number][] = []
  private at = 0
  constructor() {
    super()
    FakeAudio.last = this
  }
  get currentTime() {
    return this.at
  }
  set currentTime(time: number) {
    this.at = time
    this.ranges.push([time, time])
  }
  get played() {
    return {
      length: this.ranges.length,
      start: (i: number) => this.ranges[i][0],
      end: (i: number) => this.ranges[i][1],
    }
  }
  play() {
    this.paused = false
    this.dispatchEvent(new Event('play'))
    return Promise.resolve()
  }
  pause() {
    this.paused = true
    this.dispatchEvent(new Event('pause'))
  }
  removeAttribute() {
    this.src = ''
  }
  load() {
    this.duration = NaN
    this.ranges = []
    this.at = 0
    this.paused = true
  }
  /** the file's length is known */
  ready(duration: number) {
    this.duration = duration
    this.dispatchEvent(new Event('durationchange'))
  }
  /** play on without a jump */
  run(to: number) {
    if (this.ranges.length === 0) this.ranges.push([this.at, this.at])
    this.ranges[this.ranges.length - 1][1] = to
    this.at = to
    this.dispatchEvent(new Event('timeupdate'))
  }
}

const blob = vi.fn(async (_key: string): Promise<Blob | null> => new Blob(['x']))
vi.mock('@/state/audioLibrary', async (original) => ({
  ...(await original<typeof import('./audioLibrary')>()),
  audioBlob: (key: string) => blob(key),
}))

type Player = typeof import('./workoutAudio')
type Library = typeof import('./audioLibrary')
let audio: Player
let library: Library

/** A page load: the modules start new, sessionStorage stays. */
async function loadPage() {
  vi.resetModules()
  audio = await import('./workoutAudio')
  library = await import('./audioLibrary')
}

/** Start a workout's audio of ten minutes. */
async function start(key: string) {
  await audio.playWorkoutAudio(key, key)
  FakeAudio.last.ready(600)
}
const runOf = (key: string) => renderHook(() => audio.useAudioRun(key)).result

beforeEach(async () => {
  vi.stubGlobal('Audio', FakeAudio)
  URL.createObjectURL = () => 'blob:test'
  URL.revokeObjectURL = () => {}
  sessionStorage.clear()
  blob.mockClear()
  await loadPage()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('where the audio goes on', () => {
  it('is where it was left, for each workout by itself', async () => {
    await start('x3-cvx')
    FakeAudio.last.run(300)
    await start('x3-mmx')
    FakeAudio.last.run(20)
    await start('x3-cvx')
    expect(FakeAudio.last.currentTime).toBe(300)
    await start('x3-mmx')
    expect(FakeAudio.last.currentTime).toBe(20)
  })

  it('survives a reload, and a broken file that is loaded again', async () => {
    await start('x3-cvx')
    FakeAudio.last.run(300)
    await loadPage()
    await start('x3-cvx')
    expect(FakeAudio.last.currentTime).toBe(300)

    FakeAudio.last.dispatchEvent(new Event('error'))
    expect(audio.usePlayer.getState().failed).toBe(true)
    await start('x3-cvx')
    expect(FakeAudio.last.currentTime).toBe(300)
    expect(audio.usePlayer.getState().failed).toBe(false)
  })

  it('is not changed by the last events of a closed file', async () => {
    await start('x3-cvx')
    FakeAudio.last.run(300)
    const again = audio.playWorkoutAudio('x3-cvx', 'x3-cvx')
    await again
    audio.closeAudio()
    const next = audio.playWorkoutAudio('x3-cvx', 'x3-cvx')
    FakeAudio.last.dispatchEvent(new Event('timeupdate')) // still queued from before
    await next
    expect(FakeAudio.last.currentTime).toBe(300)
  })

  it('is the start after the last minute, and after three hours', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-01-09T09:00:00Z') })
    await start('x3-cvx')
    FakeAudio.last.run(570)
    await start('x3-mmx')
    FakeAudio.last.run(300)
    await start('x3-cvx')
    expect(FakeAudio.last.currentTime).toBe(0)
    vi.setSystemTime(new Date('2026-01-09T12:01:00Z'))
    await start('x3-mmx')
    expect(FakeAudio.last.currentTime).toBe(0)
  })
})

describe('what was heard', () => {
  it('is every stretch played without a jump, also those before a stop and a reload', async () => {
    await start('x3-cvx')
    FakeAudio.last.run(100)
    audio.seekAudioTo(200)
    FakeAudio.last.run(210)
    audio.closeAudio()
    const run = runOf('x3-cvx')
    const stretches = () => run.current?.heard.filter(([from, to]) => to > from)
    expect(stretches()).toEqual([
      [0, 100],
      [200, 210],
    ])
    await loadPage()
    await start('x3-cvx')
    FakeAudio.last.run(250)
    const after = runOf('x3-cvx')
    expect(after.current?.heard.filter(([from, to]) => to > from)).toEqual([
      [0, 100],
      [200, 210],
      [210, 250],
    ])
    expect(after.current?.duration).toBe(600)
  })

  it('starts empty again when the audio starts over', async () => {
    await start('x3-cvx')
    FakeAudio.last.run(580)
    expect(runOf('x3-cvx').current?.heard).toHaveLength(1)
    audio.closeAudio()
    await start('x3-cvx')
    FakeAudio.last.run(5)
    expect(runOf('x3-cvx').current?.heard).toEqual([[0, 5]])
  })

  it('is forgotten with its player when the workout is done', async () => {
    await start('x3-cvx')
    FakeAudio.last.run(580)
    const run = runOf('x3-cvx')
    act(() => audio.forgetAudioRun('x3-cvx'))
    expect(run.current).toBeUndefined()
    expect(audio.usePlayer.getState().workoutKey).toBeNull()
  })

  it('forgetting one workout leaves the audio of another one alone', async () => {
    await start('x3-cvx')
    audio.forgetAudioRun('x3-mmx')
    expect(audio.usePlayer.getState().workoutKey).toBe('x3-cvx')
  })
})

describe('the player', () => {
  it('shows a new position at once, before the element reports it', async () => {
    await start('x3-cvx')
    audio.seekAudioTo(42)
    expect(audio.usePlayer.getState().time).toBe(42)
    audio.seekAudioTo(9999)
    expect(audio.usePlayer.getState().time).toBe(600)
  })

  it('stays closed when it was closed while the file was still loading', async () => {
    const starting = audio.playWorkoutAudio('x3-cvx', 'CVX')
    audio.closeAudio()
    await starting
    expect(audio.usePlayer.getState().workoutKey).toBeNull()
    expect(FakeAudio.last.paused).toBe(true)
  })

  it('reports a stored file that is gone', async () => {
    blob.mockResolvedValueOnce(null)
    await audio.playWorkoutAudio('x3-cvx', 'CVX')
    expect(audio.usePlayer.getState().failed).toBe(true)
  })

  it('closes when its file is replaced or removed, not when another one is', async () => {
    const files = (names: Record<string, number>) =>
      library.useAudioLibrary.setState({
        files: Object.fromEntries(Object.entries(names).map(([key, size]) => [key, { size }])),
      })
    files({ 'x3-cvx': 1 })
    await start('x3-cvx')
    const { files: now } = library.useAudioLibrary.getState()
    library.useAudioLibrary.setState({ files: { ...now, 'x3-mmx': { size: 1 } } })
    expect(audio.usePlayer.getState().workoutKey).toBe('x3-cvx')
    library.useAudioLibrary.setState({ files: { ...now, 'x3-cvx': { size: 2 } } })
    expect(audio.usePlayer.getState().workoutKey).toBeNull()
    await start('x3-cvx')
    library.useAudioLibrary.setState({ files: {} })
    expect(audio.usePlayer.getState().workoutKey).toBeNull()
  })
})
