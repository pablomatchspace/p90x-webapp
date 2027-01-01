# Epic E50 — What comes next

> **Status:** delivered · **Stories:** US-209 → US-211 · **Branch:** `claude/epic-e50-next`
> **Ships as:** package **1.50.211**, displayed **`1.E50.U211.B00`** · **Schema:** **v18 → v19** (`settings.nextProgram`) · **Depends on:** E28, E43
> **One-liner:** Plan the next program while one is running, and put the workouts with reminders into the phone's calendar.

---

## 1. Why

Programs are short, so the question "what next?" comes up often, and it used to start from an empty screen. The
app also had no way to remind anyone: a web page cannot wake the phone.

## 2. Decisions

| Topic | Decision |
|---|---|
| How many to plan | One program and its start date. A longer plan would rarely survive real life |
| Starting it | Never by itself (E28: the app does not change data on its own). The plan pre-fills the start screen and names the buttons |
| When it is offered | Once no round is open. A round whose start date was cleared still has its logs, and another program on top would take them over: such a round can only go on, as the program it is |
| Suggested date | The Monday after the last program day, or the next one from today if that has passed; every calendar here starts its weeks on a Monday |
| A planned date in the past | The start screen offers today instead |
| Reminders | A calendar file (.ics) for the phone's calendar app. Push messages would need a server (D3, PRD §3) |
| What is in the file | Training days from today on, at one time of day; no rest days and no skipped days |
| Updating it | Each event keeps its id when its day moves, so importing again updates it where the calendar app supports that |

## 3. Design

- `settings.nextProgram: { program, startDate } | null`. `beginProgram` clears it when it starts that program; `readyPlan` says when it
  can be offered.
- `suggestedNextStart(lastDay, today)` in `schedule/program.ts`.
- `calendarFile(schedule, options)` in `schedule/calendarFile.ts` writes RFC 5545 text: local times without a zone,
  one reminder per event, escaped and folded lines. Each event is as long as the day's videos.
- `ProgramPicker` is shared by the start screen and the plan.

## 4. Stories

### US-209 — Plan the next program (M, P0)
- AC1 Rounds shows what is planned; it can be set, changed and removed while a program runs.
- AC2 With no program running, every screen offers the planned one; the start screen has its program and date filled in.

### US-210 — Reminders through the calendar (M, P1)
- AC1 Schedule → Reminders downloads the workouts that are left, at the chosen time and with the chosen reminder.
- AC2 The page explains how to import the file, including Google Calendar.

### US-211 — E2E and release (S, P1)
- AC1 `e2e/next.spec.ts` on desktop and phone.

## 5. Out of scope

A queue of several programs; starting a program automatically; reading from or writing to a calendar account.

## 6. Limits

Google Calendar imports files only on a computer, and it may use its own default reminder.
