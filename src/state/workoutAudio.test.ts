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
    // like Chrome: a position set before the length is known counts as played up to there
    this.ranges.push([Number.isNaN(this.duration) ? 0 : time, time])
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
    this.dispatchEvent(new Event('loadedmetadata'))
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
async function start(key: string, day?: string) {
  await audio.playWorkoutAudio(key, key, day)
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
    FakeAudio.last.ready(600)
    expect(FakeAudio.last.currentTime).toBe(300)
  })

  it('is the start once the file is over, and after three hours', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-01-09T09:00:00Z') })
    await start('x3-cvx')
    FakeAudio.last.run(599.6)
    await start('x3-mmx')
    FakeAudio.last.run(570) // the last moves are still to come
    await start('x3-cvx')
    expect(FakeAudio.last.currentTime).toBe(0)
    await start('x3-mmx')
    expect(FakeAudio.last.currentTime).toBe(570)
    audio.closeAudio()
    vi.setSystemTime(new Date('2026-01-09T12:01:00Z'))
    await start('x3-mmx')
    expect(FakeAudio.last.currentTime).toBe(0)
  })

  it('is the start for another day, also while the audio of the first one is loaded', async () => {
    await start('x3-cvx', 'd005')
    FakeAudio.last.run(300)
    await start('x3-cvx', 'd005')
    expect(FakeAudio.last.currentTime).toBe(300)
    await start('x3-cvx', 'd012')
    expect(FakeAudio.last.currentTime).toBe(0)
    expect(runOf('x3-cvx').current).toMatchObject({ day: 'd012', heard: [] })
  })

  it('a screen that knows no day goes on with the run there is', async () => {
    await start('x3-cvx', 'd005')
    FakeAudio.last.run(300)
    audio.closeAudio()
    await start('x3-cvx')
    expect(FakeAudio.last.currentTime).toBe(300)
    expect(runOf('x3-cvx').current?.day).toBe('d005')
  })

  it('a paused audio that is resumed hours later starts over', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-01-09T09:00:00Z') })
    await start('x3-cvx', 'd005')
    FakeAudio.last.run(300)
    audio.pauseAudio()
    vi.setSystemTime(new Date('2026-01-16T09:00:00Z'))
    await audio.resumeAudio()
    FakeAudio.last.ready(600)
    FakeAudio.last.run(4)
    expect(runOf('x3-cvx').current).toMatchObject({ day: null, time: 4, heard: [[0, 4]] })
    expect(FakeAudio.last.paused).toBe(false)
  })
})

describe('what was heard', () => {
  const heardOf = (key: string) => runOf(key).current?.heard.filter(([from, to]) => to > from)

  it('is every stretch played without a jump, also those before a stop and a reload', async () => {
    await start('x3-cvx')
    FakeAudio.last.run(100)
    audio.seekAudioTo(200)
    FakeAudio.last.run(210)
    audio.closeAudio()
    expect(heardOf('x3-cvx')).toEqual([
      [0, 100],
      [200, 210],
    ])
    await loadPage()
    await start('x3-cvx')
    FakeAudio.last.run(250)
    expect(heardOf('x3-cvx')).toEqual([
      [0, 100],
      [200, 210],
      [210, 250],
    ])
    expect(runOf('x3-cvx').current?.duration).toBe(600)
  })

  it('stays when the file was played to its end and is started again', async () => {
    await start('x3-cvx', 'd005')
    FakeAudio.last.run(600)
    audio.closeAudio()
    await start('x3-cvx', 'd005')
    FakeAudio.last.run(5)
    expect(heardOf('x3-cvx')).toEqual([
      [0, 600],
      [0, 5],
    ])
  })

  it('belongs to the day whose play screen is opened while it plays', async () => {
    await start('x3-cvx')
    FakeAudio.last.run(100)
    audio.claimAudioRun('x3-cvx', 'd005')
    expect(runOf('x3-cvx').current).toMatchObject({ day: 'd005', heard: [[0, 100]] })
    audio.claimAudioRun('x3-cvx', 'd012') // it has one already
    FakeAudio.last.run(110)
    expect(runOf('x3-cvx').current).toMatchObject({ day: 'd005', heard: [[0, 110]] })
  })

  it('a finished run is gone at once, for a reload too, while its audio plays on', async () => {
    await start('x3-cvx', 'd005')
    FakeAudio.last.run(580)
    const run = runOf('x3-cvx')
    act(() => audio.finishAudioRun('x3-cvx'))
    FakeAudio.last.run(590)
    expect(run.current).toBeUndefined()
    expect(audio.usePlayer.getState()).toMatchObject({ workoutKey: 'x3-cvx', time: 590 })
    audio.pauseAudio()
    await audio.resumeAudio()
    expect(FakeAudio.last.currentTime).toBe(590)
    await loadPage()
    expect(runOf('x3-cvx').current).toBeUndefined()
  })
})

describe('the player', () => {
  it('keeps a position asked for while the stored file is still being read', async () => {
    const starting = audio.playWorkoutAudio('x3-cvx', 'CVX', 'd005')
    audio.seekAudioTo(120)
    await starting
    FakeAudio.last.ready(600)
    expect(FakeAudio.last.currentTime).toBe(120)
  })

  it('shows where it will go on while the stored file is still being read', async () => {
    await start('x3-cvx', 'd005')
    FakeAudio.last.run(300)
    audio.closeAudio()
    const starting = audio.playWorkoutAudio('x3-cvx', 'CVX', 'd005')
    expect(audio.usePlayer.getState().time).toBe(300)
    await starting
  })

  it('starts a shorter file at 0:00 when the old one was left further on', async () => {
    await start('x3-cvx', 'd005')
    FakeAudio.last.run(500)
    audio.closeAudio()
    await audio.playWorkoutAudio('x3-cvx', 'CVX', 'd005')
    FakeAudio.last.ready(400)
    expect(FakeAudio.last.currentTime).toBe(0)
  })

  it('goes to a position asked for before the file is loaded, without counting the way', async () => {
    await audio.playWorkoutAudio('x3-cvx', 'CVX', 'd005')
    audio.seekAudioTo(120)
    expect(audio.usePlayer.getState().time).toBe(120)
    FakeAudio.last.ready(600)
    expect(FakeAudio.last.currentTime).toBe(120)
    FakeAudio.last.run(125)
    expect(runOf('x3-cvx').current?.heard).toEqual([[120, 125]])
  })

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
