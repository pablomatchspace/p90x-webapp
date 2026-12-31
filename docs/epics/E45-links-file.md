# Epic E45 — Workout links from one file

> **Status:** delivered · **Stories:** US-194 · **Branch:** `claude/epic-e45-drive-links`
> **Ships as:** package **1.45.194**, displayed **`1.E45.U194.B00`** · **Schema:** unchanged (v16) · **Depends on:** E23, E43
> **One-liner:** One private JSON file fills in the Video and Audio links of every workout in every program.

---

## 1. Why

E23 gave each workout a Video and an Audio link, pasted by hand. With twelve programs (E43, E44) that is more
than 200 workouts and 400 fields.

## 2. Design

- **The links stay private (D3, E23 §4).** The app and its code are public, so neither ships media links. The
  athlete keeps the file, loads it once, and the links live in `settings.workoutLinks` like pasted ones. They
  travel with export, backup and the encrypted cloud sync.
- **File format:** the stored shape and nothing else.

  ```json
  { "workoutLinks": { "x3-cvx": { "video": "https://…", "audio": "https://…" } } }
  ```

- **All or nothing.** `parseLinksFile` checks the file with the same `workoutLinkSchema` as the state document
  (absolute http(s) only). One bad link, broken JSON, another document or an empty list rejects the whole file.
- **Merge.** `mergeWorkoutLinks` replaces a stored link of the same workout and kind, and keeps every other
  link. It skips workout keys the app does not know, and the message counts only known workouts.
- **All programs at once.** The card lists the running program's workouts, but the file covers every program,
  so changing program later needs no second load.

## 3. Story

### US-194 — Load a links file (S, P1)

**AC:** [x] loading a valid file shows the buttons on day, detail, focus and play screens · [x] an invalid file
shows an error and changes nothing · [x] links not in the file stay · [x] nothing script-capable can enter state.

## 4. Out of scope

Playing media inside the app; exporting a links file; asking before a stored link is replaced.
