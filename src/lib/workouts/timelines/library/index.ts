import bodyBeast from '@/data/timelines/body-beast.json'
import insanity from '@/data/timelines/insanity.json'
import insanityMax30 from '@/data/timelines/insanity-max-30.json'
import insanityUnhinged from '@/data/timelines/insanity-unhinged.json'
import liift4 from '@/data/timelines/liift4.json'
import p90x2 from '@/data/timelines/p90x2.json'
import p90x3 from '@/data/timelines/p90x3.json'
import performanceAcademy from '@/data/timelines/performance-academy.json'
import speedTrain from '@/data/timelines/speed-train.json'
import theWork from '@/data/timelines/the-work.json'
import type { PlayTimeline } from '../types'
import { videoTimeline, type VideoSpec } from './build'

/** E49: the guided timelines of the library programs, one file per program. */
export const VIDEO_SPECS: Record<string, VideoSpec> = {
  ...p90x3,
  ...p90x2,
  ...bodyBeast,
  ...liift4,
  ...speedTrain,
  ...theWork,
  ...insanity,
  ...insanityMax30,
  ...insanityUnhinged,
  ...performanceAcademy,
}

export const libraryTimelines: PlayTimeline[] = Object.entries(VIDEO_SPECS).map(([key, spec]) =>
  videoTimeline(key, spec),
)
