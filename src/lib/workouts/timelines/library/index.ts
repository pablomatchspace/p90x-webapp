import insanityUnhinged from '@/data/timelines/insanity-unhinged.json'
import p90x3 from '@/data/timelines/p90x3.json'
import type { PlayTimeline } from '../types'
import { videoTimeline, type VideoSpec } from './build'

/** E49: the guided timelines of the library programs, one file per program. */
export const VIDEO_SPECS: Record<string, VideoSpec> = { ...p90x3, ...insanityUnhinged }

export const libraryTimelines: PlayTimeline[] = Object.entries(VIDEO_SPECS).map(([key, spec]) =>
  videoTimeline(key, spec),
)
