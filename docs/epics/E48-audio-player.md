# Epic E48 — Workout audio inside the app

> **Status:** delivered · **Stories:** US-202 → US-205 · **Branch:** `claude/epic-e48-audio-player`
> **Ships as:** package **1.48.205**, displayed **`1.E48.U205.B00`** · **Schema:** unchanged (v18) · **Depends on:** E23, E38, E41
> **One-liner:** Load the audio of a program once and play it inside the app: offline, with the screen off, next to the log.

---

## 1. Why

The Audio link opens the file in another tab. That needs a connection and a signed-in browser, and the athlete
has to switch between the audio and the log.

## 2. Decisions

| Topic | Decision |
|---|---|
| Playing media in the app | Allowed for files the athlete loads. This replaces the "no playback inside the app" rule of E23 and E27 for audio; video stays a link |
| Source of the files | The device's file picker (on a phone it also lists cloud drives). No sign-in and no network call, so D3 holds |
| Where they live | IndexedDB, per device. Backup, export and cloud sync do not include them: a program is 100 to 600 MB |
| Finding the workout | By file name, compared by letters and digits only. The running program wins; another program matches only if the name is unique |
| Next to the link | Stored audio takes the place of the Audio link; removing it brings the link back |
| Timer cues | Beeps and spoken cues turn the audio down while they sound |
| Going on | A workout goes on where it was left, for the same program day and for up to three hours while the app stays open. Another day, later, or after the end of the file it starts at 0:00 |
| Changes while loaded | The player closes when it is switched off, or when its file is replaced or removed. If the file cannot be played, the Audio link comes back |
| Data reset | Keeps the files. They are media, not personal data, and take long to load again |

## 3. Design

- `src/lib/workouts/audioFiles.ts` — `matchAudioFile(fileName, suite)`.
- `src/state/audioLibrary.ts` — the files in IndexedDB, plus the list the screens read. It asks the browser for
  persistent storage, and a full disk is reported, not thrown.
- `src/state/workoutAudio.ts` — one `<audio>` element outside React, so it keeps playing between
  screens. Media Session gives lock-screen controls. An `AudioRun` per workout keeps its day, the position and
  the stretches that were played, in `sessionStorage` for a reload. The position is set only once the file's
  length is known, because Chrome counts everything up to an earlier one as played.
- `AudioDock` — play/pause, 15 seconds back and forward, position and close, docked above the navigation.
- `audio.ts` reports when a cue sounds (`onCue`), including cues scheduled on the audio clock.

## 4. Stories

### US-202 — Player and docked controls (M, P0)
- AC1 Play audio on Today, workout, focus and play screens starts it; controls stay on every screen until closed.
- AC2 After a reload it goes on where it was.

### US-203 — Load files on the device (M, P0)
- AC1 Several files at once; every workout of every program is found by its own name; unknown names are listed.
- AC2 Files can be removed one by one, or all those of other programs.

### US-204 — Lock screen and cues (S, P1)
- AC1 Lock-screen play, pause and seek; beeps and spoken cues turn the audio down.

### US-205 — E2E, switch and release (S, P1)
- AC1 `e2e/audio.spec.ts` on desktop and phone; More → Features has a switch.

## 5. Out of scope

Video inside the app; moving the focus card along with the audio; playback speed; loading from a cloud account.

## 6. Limits

iPhones ignore volume changes by a page, so cues do not turn the audio down there.
