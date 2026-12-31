# LIIFT MORE Super Block — program data

Where [`src/data/programs/liift-more.json`](../../../src/data/programs/liift-more.json) comes from (E43). Facts only:
calendar, exercise names, sets and rep targets. Time stamps are `mm:ss` in the program's video. In move names,
`|reps` means bodyweight reps, `|sec` a timed hold, and no suffix reps and weight.

## Sources

- Official calendar (3 weeks plus UP Week)
- Machine transcripts of the 17 workouts, unclear moves checked against video frames

## Workouts

Blocks 1 and 2 are always supersets of 3 rounds x 12 reps (12 per side for one-sided moves). Burnout, HIIT and core sets last 45 seconds, so they have no rep target. Time stamps are the start of the transcript paragraph.
Left out everywhere: warm-up, stretching, HIIT, bodyweight burnout moves and bodyweight core.

- W1D1: 02:30 Block 1; 09:03 Block 2. Left out: HIIT 16:32, core 24:32 (windmill heel tap, side crunch).
- W1D2: 02:32 Block 1; 10:54 Block 2; 19:47 Burnout with loop, 2 rounds per side. Left out: core 26:52 (static crunch, flutter kick).
- W1D3: 02:25 Block 1; 09:49 Block 2. Left out: HIIT 16:06, core 22:49 (plank leg lift, bicycle twist).
- W1D4: 01:59 Block 1; 10:06 Block 2; 17:57 Burnout with loop, 3 rounds. Left out: core 24:51 (prayer crunch, oblique drop without weight).
- W1D5: 01:58 Block 1; 09:45 Block 2. Left out: HIIT 18:24, core 25:29 (leg extension and straight-up crunch without weight).
- W2D1: 01:54 Block 1; 09:03 Block 2; 15:14 Burnout, 3 rounds of the fly. Left out: burnout push-ups on the bench, core 21:56.
- W2D2: 02:01 Block 1; 09:06 Block 2; 25:36 Core with one dumbbell (extension 2 rounds per side, crunch 3 rounds). Left out: HIIT 18:24.
- W2D3: 01:38 Block 1; 08:47 Block 2; 15:07 Burnout, 3 rounds of the renegade row. Left out: burnout Superman pull, core 22:21.
- W2D4: 01:56 Block 1; 10:42 Block 2. Left out: HIIT 18:45, core 26:04.
- W2D5: 01:59 Block 1; 09:05 Block 2; 15:12 Burnout, 3 rounds of bicep swimmers; 23:20 Core, 3 rounds of the weighted oblique drop. Left out: burnout sphinx push-up, core prayer crunch.
- W3D1: 01:56 Block 1; 08:35 Block 2; 23:08 Core with one dumbbell, 3 rounds. Left out: HIIT 15:51.
- W3D2: 01:59 Block 1; 10:37 Block 2; 21:09 Burnout with loop (side walk 3 rounds, kickback 2 rounds per side). Left out: core 27:40.
- W3D3: 02:02 Block 1; 07:48 Block 2; 22:58 Core, 3 rounds of the weighted oblique drop. Left out: HIIT 16:02, core prayer crunch.
- W3D4: 01:32 Block 1; 09:20 Block 2; 16:12 Burnout with loop (side leg lift 2 rounds per side, squat 3 rounds). Left out: core 23:38.
- W3D5: 02:24 Block 1; 08:52 Block 2. Left out: HIIT 18:33, core 25:15.
- MORE Upper: 01:33 Block 1; 10:28 Block 2; 17:23 Burnout, 3 rounds of bicep swimmers. Left out: burnout sphinx push-up, core 24:27.
- MORE Lower: 02:00 Block 1; 10:23 Block 2; 18:14 Burnout with loop, 2 rounds per side; 25:56 Core with one dumbbell. Left out: nothing else.

## Open points and choices

- UP Week: entered as week 4 without the recovery flag. The calendar says to use the week freely and does not call it a recovery week.
- The calendar and W3D5 (32:59) also mention bonus workouts (LIIFT Express, two "greatest hits" videos and a core video). There is no transcript for them, so they are not in the file.
- Banded burnouts are logged as bodyweight reps with the name "Banded ...", because the loop is resistance. The loop is optional on the calendar. To drop them, delete the blocks that start with "Burnout" in W1D2, W1D4, W3D2, W3D4 and MORE Lower.
- One-sided timed moves run side A, side B, then both sides alternating or together. That counts as 2 rounds per side (W1D2, W2D2, W3D2, W3D4, MORE Lower).
- Moves with unequal rounds are split into blocks named "Burnout ..." and "Core ..." (W2D2, W3D2, W3D4, MORE Lower).
- Dumbbell Overhead Leg Extension: one leg at a time in W2D2 and MORE Lower with a last set of both legs; both legs in every set in W3D1. One name for all.
- Single-Leg Deadlift: W1D2 keeps the back foot down as a kickstand, W2D2 and W3D2 lift it. The trainer presents this as a progression, so one name.
- Hip Thrust: always the sumo stance (knees and toes out), upper back on the bench.
- Wide-Leg Deadlift: feet wide but toes to the front and soft knees, so neither Sumo Deadlift nor Romanian Deadlift.
- Reverse Fly: always with the chest on the incline bench. Wide Row: chest on the bench in W1D3 and W3D3, seated without support in W2D3. One name each.
- Single-Arm Row: hand on the incline bench in W1D3 and W3D3, hand and knee on the flat bench in W2D3 and MORE Upper. One name.
- Lateral Raise, Front Raise (one dumbbell in both hands), Hammer Curl, Shoulder Press and Arnold Press are done seated.
- Half Pullover: only to above the forehead, for the chest and with a heavier dumbbell, so not the normal Pullover.
- Supinated Incline Chest Fly: light fly with the palms up. W2D1 15:48: the trainer mentions the flat bench, but the frames at 17:41, 18:01, 19:41 and 21:41 show the incline bench.
- "Neutral press" (dumbbells pressed together) is named Squeeze Press (W3D1) and Incline Squeeze Press (W2D1).
- Bicep Swimmer: curl up, open, lower wide and reverse; that is one rep. Lateral-to-Front Raise (MORE Upper): one side raise plus one front raise is one rep.
- 1 1/4 moves (W3D1, W3D5) have an extra quarter rep and use lighter dumbbells, so they have their own name.
- Calf Raise: the feet change per set (straight, toes in, toes out). One name.
- Banded Squat to Calf Raise: W3D4 adds a pulse at the bottom. One name.
- Gear: `mat` only where a part is done on the floor (sometimes only in the HIIT or core part). The calendar calls it optional.
- Minutes are the transcript duration, rounded to the nearest minute.
