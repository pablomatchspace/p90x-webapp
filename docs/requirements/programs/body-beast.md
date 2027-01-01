# Body Beast (HUGE Beast) — program data

Where [`src/data/programs/body-beast.json`](../../../src/data/programs/body-beast.json) comes from (E43). Facts only:
calendar, exercise names, sets and rep targets. Time stamps are `mm:ss` in the program's video. In move names,
`|reps` means bodyweight reps, `|sec` a timed hold, and no suffix reps and weight.

## Sources

- Official HUGE Beast calendar (2015), checked against the poster in the Book of Beast
- Official Body Beast worksheets
- Machine transcript of Beast: Abs, which has no worksheet
- Video lengths: BODi program page

## Workouts

Every sheet has a warm-up and cool-down row; these are left out (Lucky 7 page 12 shows the cool-down).
- Build: Chest/Tris (p3): Single Set 1, Super Set 1, Giant Set 1, Single Set 2, Super Set 2, Super Set 3 (60 sec).
- Build: Legs (p4): Single Set 1, Super Set 1, Giant Set 1, Giant Set 2 (30 sec).
- Build: Back/Bis (p2): Single Set 1, Super Set 1, Giant Set 1, Single Sets 2-6.
- Build: Shoulders (p5): Single Set 1, Super Set 1, Giant Set 1, Super Sets 2-3.
- Bulk: Chest (p8): Super Set 1, Force Set 1, Progressive Set 1, Combo Set 1, Multi Set 1.
- Bulk: Legs (p9): Single Set 1, Progressive Set 1, Force Set 1, Progressive Set 2, Super Sets 1-2.
- Bulk: Back (p7): Super Set 1, Progressive Set 1, Force Set 1, Single Set 1, Super Set 2.
- Bulk: Arms (p6): Progressive Set 1, Single Set 1, Force Set 1, Single Set 2, Progressive Sets 2-3, Single Set 3.
- Bulk: Shoulders (p10): Super Set 1, Progressive Set 1, Super Set 2, Progressive Set 2, Super Set 3.
- Beast: Cardio: completion.
- Beast: Abs (video, no sheet): 01:00 Crunch, 02:20 Russian Twist, 03:18 Hip Raise, 04:18 In and Out, 05:18 Cobra, 06:18 Spider-Man Plank, 07:06 Bucket Drop, 07:46 One Arm Open Plank, 09:13 Windshield Wiper, 10:10 Spell the Beast (forward, then backwards at 11:13). One round. Closing ads from 12:00 are not part of it.
- Beast: Total Body (p1, bonus): Circuit Sets 1-4, 2 rounds of 15.
- Lucky 7 (p11-12, bonus): 7 combos, 7 circuits, one weight and a rep count per circuit.
- Tempo: Chest/Tris (p14, bonus): Tempo Single Sets 1-4, Tempo Super Set 1.
- Tempo: Back/Bis (p13, bonus): Tempo Single Sets 1-5; Speed Mountain Climber (30 sec, no weight) left out as a timed cardio interval.

A/B/C block suffixes mark one sheet set whose moves have different set counts or reps.

### Calendar choices

- "X or TEMPO: X" days use X. "Cardio/Abs or Total Body/Abs" days use Cardio plus Abs.
- Left out: Beast Up workouts, Beast: Abs Classic, Rock-a-Bye Beast stretch, intro videos.

## Open points and choices

- Beast: Abs: Russian Twist is done with one weight for 20 reps, so it is logged as "Weighted Russian Twist".
- Build: Legs prints separate right and left weights for Straight Leg Deadlift, so that one may be single-leg; it is logged as Stiff-Leg Deadlift like the one in Bulk: Legs.
- Beast: Abs names not shown or said: "Hip Raise" (03:18) and "In and Out" (04:18, knees in and chest open; `|sec` to match the file). Cobra (05:18) is not named Cobra to Airplane because no airplane arm movement is described.
- Beast: Abs: no clear rep total for In and Out, Cobra, Spider-Man Plank, Bucket Drop. Minutes (13) kept from the tracker; the video file is 18:34 with ads.
- p2 Close-Grip Chin-Up: header reads 30, 30, 8 "Sec." with R fields. Logged as timed (`|sec`); the 8 may be a misprint.
- Other "Sec." rows with R fields are also `|sec`: calf raises and In and Out (p4), dips (p3), Cobra to Airplane (p2), Plank Rotation (p7), Russian Twist (p8), Plank Twist-Twist (p10).
- p9 "Beast Abs" (30 sec, completion box) is kept as one timed entry; the sheet does not name its moves.
- p3 second "Tricep Extension" has only R: named "Bodyweight Tricep Extension".
- p6 "Weighted Crunch" has only R: logged as reps without weight.
- Merged names (judgement): Single Arm Kickback = Tricep Kickback; Post Delt Raise = Rear Delt Raise; Straight/Stiff Leg Deadlift; Airplane Cobra = Cobra to Airplane; Dips on Bench and Dips = Bench Dip; Reverse Grip Row and Reverse Bent-Over Row = Reverse-Grip Row; Dumbbell Pull-Over = Pull-Over; Dumbbell/Incline Dumbbell names shortened; Reverse Alternating Lunge = Reverse Lunge.
- Lucky 7 combos are each logged as one move. Its sheet allows EZ bar or dumbbells.
- Cardio gear is left empty (no source). Abs gear comes from the video equipment card (mat, 1 weight).

## Guided timelines

[`src/data/timelines/body-beast.json`](../../../src/data/timelines/body-beast.json) (E49): the moves of each video with their start times, from machine
transcripts and video frames. Nobody watched the videos from start to end.

- **Beast: Cardio:** Warm-up 01:14 to 02:59, then 12 different moves from 03:22 to 29:20, each done once, with 25 to 75 s of rest and explanation in between, cool-down 29:53 to 31:22; the rest of the recording is advertising. Most moves are 90 s long and built in rounds without a break: 20 s of reps and a 10 s hold, three times (the Alternating Lunge Jump only twice); Toe Tap and Sumo Jump are one minute straight. Mountain Climber, Row and Plank is 2 rounds of 15 s each; the burpee is 2 rounds of 20 s plus a plank of 15 to 20 s; the last move is 3 rounds of plank work and a 20 s sprint. Names and times of the main part come from the on-screen bar and clock; ours are only the singular forms and 'with Hold' for '+ Hold' (screen: Alt. Lunge Jumps + Hold, Weighted Burpee + Stretch). The stretch in the burpee is really a high plank with the opposite arm and leg lifted, one side in round 1, the other in round 2. Dumbbells: Squat to Overhead Press, Sumo Squat (one), Mountain Climber with Row, Weighted Burpee, Squat to Upright Row; a bench or a heavy dumbbell for Toe Tap. Open: warm-up and cool-down switch times come from the speech and can be 2 to 3 s off; sides in the cool-down are the trainer's (Kneeling Hip Flexor Stretch: side = front leg), one of the others mirrors him. In the last move the count of elbow touches and twists per round is not clear (about four and two).
