# Epic E49 — Guided player for library workouts

> **Status:** delivered · **Stories:** US-206 → US-208 · **Branch:** `claude/epic-e49-guided-player`
> **Ships as:** package **1.49.208**, displayed **`1.E49.U208.B00`** · **Schema:** unchanged (v18) · **Depends on:** E16, E43, E48
> **One-liner:** Cardio, yoga and mobility days of the library play move by move, on a timer or along with the workout's audio.

---

## 1. Why

In the nine library programs of E43 and E44, 102 of 451 scheduled workouts could only be ticked off; in P90X3 it was
54 of 77. The guided player of E16 existed, but only P90X and Generation Next had timelines for it.

## 2. Decisions

| Topic | Decision |
|---|---|
| Which workouts | Every scheduled workout that has no log of its own. Lifting days keep focus mode |
| Source | Machine transcripts plus video frames; the moves and their start times are written down, nothing is quoted |
| Pauses in the video | Shown as "Rest" with the next move, so the timeline is as long as the video |
| Both sides of a move | Two steps, one entry in the done list |
| Following the audio | When the workout's audio is on the device (E48), the position in the audio decides the move. The app's own clock, beeps and voice stay silent, because the trainer already speaks |
| Done while following | Derived from the stretches of audio that were played (`audio.played`), so it is right with another screen open or the phone locked. A move counts when it was heard to its end. Jumping over it says nothing; leaving one of its rounds half-way takes it back |
| Skip and Back while following | They move the audio. Skip on the last move ends the workout and its audio |
| The end | The last move was heard to its end, or as far as the file goes. The run ends when the summary appears, so a reload cannot save it again over the athlete's corrections; leaving the summary puts the audio away |
| Which day | The audio counts for the day it was started for: Today, focus and play know it. Started from a screen that does not, it counts for the play screen that is opened while it is in the dock |
| Hearing a part again | Takes no saved move back: the summary starts from the moves that were done before |
| Timer and audio together | P90X and Generation Next have no video times, so there the timer runs next to the audio and never touches it |

## 3. Design

- `src/data/timelines/<program>.json`: per workout the video length, the end, and sections with rows like
  `"04:28-05:28 Press Jack | Medium pace, top speed on call"`. Notes and open points are in
  [`docs/requirements/programs/`](../requirements/programs/).
- `timelines/library/build.ts`: `videoTimeline` turns a file into the E16 segments, each with its second in the video
  (`at`). Wrong order, missing names or overlapping times stop the tests and the build of the data.
- `segmentAt(timeline, seconds)` finds the move for a position in the audio; `heardMoves` says which moves the
  played stretches cover.
- `PlayPage` follows the audio when the timeline has video times and the audio is loaded.

## 4. Stories

### US-206 — Timelines from video times, P90X3 (L, P0)
- AC1 Every scheduled P90X3 workout can be logged or played; each timeline fits its video.

### US-207 — Follow the audio (M, P0)
- AC1 Start with audio: the screen shows the move the audio is at, also after seeking; Pause, Back, Skip and Stop work.
- AC2 Without stored audio the player works on its timer as before.

### US-208 — The other programs and release (L, P1)
- AC1 The same for P90X2, Body Beast, LIIFT4, 25 Minute Speed Train, 6 Weeks of THE WORK and INSANITY: Unhinged.
- AC2 `e2e/guided.spec.ts` on desktop and phone.

## 5. Out of scope

Following the audio in focus mode; timelines for the lifting days; timelines for most optional workouts.

## 6. Limits

Start times come from speech and from frames about 12 seconds apart. Switches inside warm-ups, cool-downs and flows can be
a few seconds off.
