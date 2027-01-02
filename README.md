# PowerTracker

A mobile-first, offline-capable **PWA** for home workout programs: pick a program,
follow its calendar, log reps and weights, and see your progress from one program
to the next. Client-only, without an account.

**Live:** https://pablomatchspace.github.io/p90x-webapp/

> **Your data stays on your device.** There is no account and no analytics.
> Everything lives in your browser's `localStorage` and in the JSON file you
> export. Workout audio you load is kept in this browser only (IndexedDB) and is
> not part of the export. The one exception is [cloud sync](#cloud-sync-optional-self-hosted) —
> **off by default**, end-to-end encrypted, and running on a backend **you** host.
> The public app and its tests use a **fabricated sample dataset** — no real
> personal data is in this repository (PRD decision D3).

## Why

Printed calendars and spreadsheets are painful on a phone in the middle of a
workout. PowerTracker puts the calendar, the log and the timer on one screen,
makes rescheduling a tap, and keeps one history over all programs. For P90X it
reproduces the scoring of a proven Excel workbook exactly.

## Features

- **Start in one step** — pick the date of your first workout and a program, and
  the whole schedule builds itself. No spreadsheet, no import, no account.
- **Seventeen programs** — P90X Classic, Lean and Generation Next, P90X3, P90X2, Body
  Beast, MAX BUILT, 10 Minute MAX BUILT, LIIFT4, LIIFT MORE Super Block, 25 Minute
  Speed Train, 6 Weeks of THE WORK, INSANITY, INSANITY MAX:30 (main or Ab Maximizer
  calendar), INSANITY: Unhinged (50 or 100 days), DIG IN and Performance Academy, each with its own
  calendar, exercises, sets and rep targets.
- **One history** — weigh-ins, last weights and personal records follow you from one
  program to the next. Plan the next program while one is running.
- **Today & Schedule** — a calendar with per-day status, phase bands, and
  one-tap logging; four rescheduling modes (skip/shift, move/swap, pull-forward,
  weekly template remap) with preview, undo, and an audit trail.
- **Reminders** — your remaining workouts as a calendar file for the calendar app on
  your phone.
- **Workout logging** — scores computed live (adjusted reps, penalties, R×W), a week
  grid, and a one-exercise-at-a-time focus
  mode with per-exercise history and a forward-looking target per exercise
  (beat your last net score — or your last round's on day 1 of a new round).
- **Voice rep entry** — a push-to-talk mic in focus mode: say
  _"reps 22, knee 8"_, _"next"_ or _"finish workout"_ and it happens; an
  opt-in hands-free mode re-arms the mic between sets so a whole session logs
  without touching the screen. English recognition, feature-detected —
  browsers without speech recognition simply don't show the button.
- **Guided play mode** — press Play and the workout runs itself: timelines made from
  the videos for the cardio, yoga and mobility workouts, plus a per-step timer in
  focus mode for strength days. Beeps distinguish rest from work, and spoken
  announcements name each exercise (toggleable).
- **Workout audio** — load the audio files of a program once and play them inside the
  app, offline and with the screen off. Guided play can follow the audio. Links to
  videos stay one tap away.
- **Rounds** — complete a round, archive it with one tap and start the
  next: an end-of-round report (adherence, strength, body deltas), a
  round-over-round comparison, and archived history that feeds the next
  round's targets. Later Settings changes never rewrite an archived round.
- **Body log** — daily scale entries with derived BMI / lean mass / FFMI +
  category, colour-coded against your SETUP targets and limits.
- **Dashboard & charts** — body-vs-target KPIs with an FFMI feasibility
  "reality check", adherence & pace with a cumulative trend, strength
  progression and body-composition charts (hand-rolled SVG, no chart library)
  with crosshair read-outs, phase bands and trend overlays, and a
  deterministic daily quote.
- **Nutrition targets** — an evidence-based, recomposition-aware calorie +
  macro recommendation derived from your own targets (balanced/low-carb diet
  styles), with the published P90X Nutrition Plan numbers (phase-aware
  calories + macro split) one disclosure away. Recommendations only — no
  food logging.
- **Settings & extras** — every SETUP field editable with guardrails, unit
  toggle, per-workout video/audio deeplinks, editable quote pack, free-form
  notes, Navy/3-site/7-site body-fat calculators, and a Help/About page.
- **Resilience** — a global error boundary, corrupted-storage quarantine +
  recovery, a one-slot backup written before every destructive action, and a
  storage-full warning.
- **Cloud sync (optional)** — keep two devices in step through a Cloudflare Worker
  you deploy yourself. Encrypted on your device; the server cannot read it.

## Getting started

The app **never auto-loads** data, so nothing happens until you choose one of
three ways in:

1. **Start a program** _(no import)_ — open the app, hit **Start a program**, pick
   the date of your first workout and choose a program. That's it: the
   schedule is derived from the start date, so you're logging immediately. Height,
   weight and targets are optional and can be filled in later under
   **More → Settings**.
2. **Import your workbook** — if you already tracked in Excel, convert and import
   it (below); your history comes with you.
3. **Try the sample** — **More → Data → Try sample data** loads the fabricated
   demo dataset so you can look around.

### Bringing in an existing workbook

Run the converter locally and import the resulting file:

```bash
python tools/convert_xlsm.py "P90X Classic ….xlsm" -o p90x-data.json
```

Then **More → Data → Choose file** and confirm the preview. The converter output
(`p90x-data*.json`) is gitignored and never leaves your machine. You can export a
backup at any time from the same screen; import→export→import is lossless.

## Cloud sync (optional, self-hosted)

Off by default. Turn it on and two devices stay in step — log on the phone, review
on the desktop, no files to shuffle.

**You run the backend.** There is no shared service and no account system: you
deploy [`worker/`](worker/) to **your own** free Cloudflare account, and the app
asks only for that endpoint's URL and a passphrase. It never asks for a Cloudflare
credential. Your data is encrypted on your device with a key derived from the
passphrase, so the Worker stores ciphertext it cannot read — and neither can
anyone else, including whoever runs this repo.

1. Deploy the Worker — paste one file into the Cloudflare dashboard, or use
   `wrangler`. Both paths are written out in [`worker/README.md`](worker/README.md).
2. In the app: **More → Cloud sync** → your Worker's URL + a passphrase.
3. Copy the `SYNC_TOKEN` the page shows onto the Worker, and sync.
4. On your second device: same URL, same passphrase.

A stale device can never silently overwrite a newer copy — the Worker rejects the
write and the app asks which one wins. Every download saves the replaced document
to the backup slot first. Losing the passphrase orphans the cloud copy only; the
data on your devices is untouched.

## Tech stack

Vite · React 19 + TypeScript · React Router (HashRouter) · Zustand + Immer ·
Zod (import validation) · Tailwind CSS · `vite-plugin-pwa` (Workbox) · Vitest +
Testing Library · Playwright · oxlint · Prettier · Lighthouse CI.

Design principles: **only raw inputs are stored** — every derived number (scores,
penalties, BMI, FFMI, adherence) is a pure function in `src/lib`, mirroring the
workbook's formula design. Dates are local-calendar ISO strings (`YYYY-MM-DD`,
no UTC conversion).

## Development

```bash
npm install
npm run dev           # Vite dev server
npm run build         # tsc -b + vite build (production bundle)
npm run preview       # serve the built app

npm run lint          # oxlint (zero warnings)
npm run typecheck     # tsc -b
npm run test          # Vitest unit/logic suites
npm run test:coverage # + coverage on src/lib and src/state
npm run e2e           # Playwright (build first) — desktop chromium + realme 16 Pro+
npm run lhci          # Lighthouse CI budget (build first)
npm run format        # Prettier
```

`npm run e2e` and `npm run lhci` serve the **built** app, so run `npm run build`
first if the source changed.

## Project structure

```
src/lib/        pure logic — scoring, schedule, body/setup math, adherence, charts (fully unit-tested)
src/state/      Zustand store, actions, localStorage persistence + recovery
src/features/   screens by area (start, today, schedule, workouts, body, dashboard, rounds, more)
src/components/ shared UI (Layout, Page, NoProgramCard, ErrorBoundary, SystemBanners, LineChart)
src/data/       generated static assets — Classic/Lean templates + exercise catalog, Generation Next and the BODi
                program library in programs/, guided timelines in timelines/ (no personal data)
public/         icons, favicon, and the fabricated sample-data.json
e2e/            Playwright specs — per-feature + cross-feature journeys
tools/          xlsm→JSON converter and the program/catalog generator
worker/         optional self-hosted cloud-sync Worker (never deployed by CI)
docs/           sanitized PRD.md, the story index, and per-epic write-ups
```

## Testing & CI

Every PR and push to `main` runs the **CI** workflow, whose three jobs go in
parallel:

- **validate** — lint, format check, typecheck, unit tests (+ coverage), build.
- **e2e** — the full Playwright suite on the desktop chromium and
  realme 16 Pro+ mobile profiles.
- **lighthouse** — Lighthouse CI asserting performance / accessibility /
  best-practices ≥ 90 on the built app.

Two more workflows run alongside it: **CodeQL** (security scanning) and, on
`main` only, **Deploy to GitHub Pages**. Dependabot is enabled.

## Attribution & disclaimer

Data model, schedule, exercise names and scoring rules are derived as **factual
data** from the P90Xcel v2.05 workbook (workoutsoft.com). This is a personal,
non-commercial tool. "P90X" and related marks belong to their respective owners;
this project ships **no** Beachbody/P90X branding or logo assets and is not
affiliated with or endorsed by them.

## Docs

- [`docs/PRD.md`](docs/PRD.md) — the product requirements (sanitized).
- [`docs/stories/`](docs/stories/) — the delivered user-story index.
- [`docs/epics/`](docs/epics/) — per-epic write-ups for work after v1.0.0.
- [`docs/requirements/`](docs/requirements/) — sourced requirement notes
  (workout timelines, nutrition targets, FFMI feasibility) with evidence tiers.
- [`worker/README.md`](worker/README.md) — deploy your own cloud-sync backend.
- [`CLAUDE.md`](CLAUDE.md) — conventions and the story-execution protocol for
  contributors (human or AI agent).
