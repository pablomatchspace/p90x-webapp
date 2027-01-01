# Graph Report - p90x-webapp  (2026-11-10)

## Corpus Check
- 278 files · ~169,796 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .css 1, .toml 1)

## Summary
- 1646 nodes · 4937 edges · 83 communities (56 shown, 27 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 15 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `313ac708`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- body/body.ts
- Workbook Converter Tools
- with
- SettingsPage.tsx
- Scoring, Overload, Progression
- gen_sample.mjs
- programData.ts
- Nutrition Engine
- emptyState
- RoundCompareSection.tsx
- Store & Persistence
- BodyPage.tsx
- RescheduleSection.tsx
- VoiceEntryButton.tsx
- deploy.yml
- Charts
- Schema & Units
- Quotes
- steps
- Body-Fat Calculators
- feasibility.ts
- analyze
- Card
- roundReport.ts
- vitest
- package.json
- state/sync.ts
- with
- App TS Config
- vite.config.ts
- Repomix Config
- updates
- Data Import/Export
- NutritionCard.tsx
- features.spec.ts
- Node TS Config
- materialize.ts
- setup.test.ts
- ffmi.ts
- BodyPage.tsx
- architecture.test.ts
- @testing-library/jest-dom
- Sync Worker
- npm Scripts
- progression.test.ts
- TodayPage.tsx
- @playwright/test
- lucide-react
- Body Log Actions
- Runtime Dependencies
- Sync E2E Spec
- Oxlint Config
- CI Workflow
- Voice E2E Spec
- Play E2E Spec
- Prettier Config
- Pages Deploy
- Root TS Config
- FocusPage.tsx
- compareISO
- actions.test.ts
- Dependabot
- CodeQL
- App Shell HTML
- isISODate

## God Nodes (most connected - your core abstractions)
1. `Card()` - 83 edges
2. `vitest` - 67 edges
3. `SettingsPage()` - 59 edges
4. `useStore` - 54 edges
5. `Page()` - 51 edges
6. `FocusPage()` - 50 edges
7. `getWorkout()` - 48 edges
8. `useSettings()` - 42 edges
9. `react` - 39 edges
10. `todayISO()` - 39 edges

## Surprising Connections (you probably didn't know these)
- `enable()` --indirect_call--> `fetch()`  [INFERRED]
  src/state/sync.test.ts → worker/index.js
- `FfmiPlan` --references--> `Kg`  [EXTRACTED]
  src/lib/body/ffmi.ts → src/lib/shared/units.ts
- `lb()` --calls--> `kg()`  [EXTRACTED]
  src/lib/nutrition/nutrition.test.ts → src/lib/shared/units.ts
- `settingsWith()` --calls--> `emptyState()`  [EXTRACTED]
  src/lib/nutrition/nutrition.test.ts → src/lib/shared/schema.ts
- `entry()` --calls--> `kg()`  [EXTRACTED]
  src/lib/nutrition/nutrition.test.ts → src/lib/shared/units.ts

## Import Cycles
- None detected.

## Communities (83 total, 27 thin omitted)

### Community 0 - "body/body.ts"
Cohesion: 0.14
Nodes (26): BAND_COLOR, FfmiCard(), FfmiScale(), pct(), signed(), Stat(), summary, BodySettings (+18 more)

### Community 1 - "Workbook Converter Tools"
Cohesion: 0.05
Nodes (38): convert(), main(), num(), read_settings(), length(), mass(), build_catalog(), build_templates() (+30 more)

### Community 2 - "with"
Cohesion: 0.08
Nodes (30): concurrency, cancel-in-progress, group, runs-on, steps, CI, jobs, e2e (+22 more)

### Community 3 - "SettingsPage.tsx"
Cohesion: 0.12
Nodes (30): Derived(), GainModelBar(), Heading(), NUTRITION_GOAL_LABEL, NUTRITION_GOAL_TONE, NUTRITION_PHASES, RECOMP_TONE, Row() (+22 more)

### Community 4 - "Scoring, Overload, Progression"
Cohesion: 0.12
Nodes (23): ProgramDay, workoutOccurrences(), ArchivedRound, ExerciseRound, ScoringSettings, Session, archiveLatestNets(), OverloadTarget (+15 more)

### Community 5 - "gen_sample.mjs"
Cohesion: 0.13
Nodes (12): arxDays, bodyLog, cardioPlan, catalog, out, root, state, strengthPlan (+4 more)

### Community 6 - "programData.ts"
Cohesion: 0.08
Nodes (32): InfoPanel(), InfoTip(), InfoToggle(), Demo(), InfoTipState, useInfoTip(), LinkField(), commit() (+24 more)

### Community 7 - "Nutrition Engine"
Cohesion: 0.09
Nodes (44): KG_PER_LB, averageExerciseKcal(), BMR_UNCERTAINTY, BmrEstimate, BmrMethod, cunningham(), DAILY_LIFE_FACTOR, estimateBmr() (+36 more)

### Community 8 - "emptyState"
Cohesion: 0.22
Nodes (20): entry(), entry(), settings(), liveDoc(), pushUps(), round(), pushUps(), roundData() (+12 more)

### Community 9 - "RoundCompareSection.tsx"
Cohesion: 0.23
Nodes (13): BODY_KEYS, BODY_META, CompareCandidate, DAY_TICKS, RoundCompareSection(), toDisplaySeries(), bodySeriesByDay(), comparableWorkouts() (+5 more)

### Community 10 - "Store & Persistence"
Cohesion: 0.15
Nodes (21): Pending, AppState, BackupEnvelope, createDebouncedSaver(), daysSinceExport(), DebouncedSaver, LoadIssue, LoadResult (+13 more)

### Community 11 - "BodyPage.tsx"
Cohesion: 0.17
Nodes (28): BodyMetric, buildBodyMetrics(), expectedProgressPct(), MetricKey, progressToTarget(), sample, TONE_CHIP, BodyTrendsPage() (+20 more)

### Community 12 - "RescheduleSection.tsx"
Cohesion: 0.22
Nodes (18): contentLabel(), Mode, RescheduleSection(), describeOp(), newRemapOp(), newSkipOp(), newSwapOp(), nextProgramDateAfter() (+10 more)

### Community 13 - "VoiceEntryButton.tsx"
Cohesion: 0.06
Nodes (46): isSpeaking(), onSpeaking(), fieldAria(), mainLabel(), SECONDARY_LABELS, RoundInputs(), FATAL_ERRORS, pill() (+38 more)

### Community 14 - "deploy.yml"
Cohesion: 0.07
Nodes (30): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, runs-on (+22 more)

### Community 15 - "Charts"
Cohesion: 0.18
Nodes (20): axisDomain(), Band, ChartSeries, LineChart(), onMove(), pointerX(), LineChartProps, M (+12 more)

### Community 16 - "Schema & Units"
Cohesion: 0.06
Nodes (32): zod@^4.6.2, zod, MigrationResult, MIGRATIONS, assertNoUnmappedKeys(), baseDoc(), appStateSchema, archivedRoundSchema (+24 more)

### Community 17 - "Quotes"
Cohesion: 0.23
Nodes (16): QuotesPage(), add(), activeQuotes(), addQuote(), BUILTIN_QUOTES, deleteQuote(), Quote, QuoteList (+8 more)

### Community 18 - "steps"
Cohesion: 0.08
Nodes (25): concurrency, cancel-in-progress, group, CI, GH_TOKEN, jobs, update, name (+17 more)

### Community 19 - "Body-Fat Calculators"
Cohesion: 0.18
Nodes (18): react, BodyFatCalculatorsPage(), confirmSave(), Field(), Method, METHODS, NumberField(), mToUnit() (+10 more)

### Community 20 - "feasibility.ts"
Cohesion: 0.18
Nodes (16): ARAGON_PCT, assessFatLoss(), assessLeanGain(), Band, bandVerdict(), ceilingStatus(), Experience, FAT_LOSS_BAND (+8 more)

### Community 21 - "analyze"
Cohesion: 0.11
Nodes (18): permissions, runs-on, steps, jobs, analyze, name, on, pull_request (+10 more)

### Community 22 - "Card"
Cohesion: 0.06
Nodes (89): react-router-dom, App(), BodyFatCalculatorsPage, BodyPage, BodyTrendsPage, DataPage, FeaturesPage, FocusPage (+81 more)

### Community 23 - "roundReport.ts"
Cohesion: 0.18
Nodes (17): BODY_KEYS, BodyOutcome, bodyOutcome(), BodySample, buildRoundReport(), RoundReport, RoundTopMover, WorkoutOutcome (+9 more)

### Community 24 - "vitest"
Cohesion: 0.06
Nodes (59): vitest, cardioX, FLEX_FLOOR, FLEX_STANDING, gnActiveFlexibility, gnActiveMobility, gnMyofascialRelease, MOBILITY_FLOW (+51 more)

### Community 25 - "package.json"
Cohesion: 0.09
Nodes (31): devDependencies, jsdom@^29.1.1, @lhci/cli@^0.15.1, oxlint@^1.82.0, @playwright/test@^1.63.0, prettier@^3.9.6, repomix@^1.18.0, tailwindcss@^4.3.2 (+23 more)

### Community 26 - "state/sync.ts"
Cohesion: 0.05
Nodes (92): EnableForm(), onSubmit(), STATUS_LABEL, SyncPage(), TokenCard(), base64, Cipher, cipherSchema (+84 more)

### Community 27 - "with"
Cohesion: 0.11
Nodes (17): CI, jobs, update, name, on, workflow_dispatch, env, run (+9 more)

### Community 28 - "App TS Config"
Cohesion: 0.09
Nodes (21): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+13 more)

### Community 29 - "vite.config.ts"
Cohesion: 0.18
Nodes (8): @tailwindcss/vite@^4.3.3, vite@^8.3.0, vite-plugin-pwa@^1.3.0, @vitejs/plugin-react@^6.1.1, @tailwindcss/vite, vite, vite-plugin-pwa, @vitejs/plugin-react

### Community 30 - "Repomix Config"
Cohesion: 0.10
Nodes (20): sortByChanges, sortByChangesMaxCommits, ignore, customPatterns, useDefaultPatterns, useGitignore, include, output (+12 more)

### Community 31 - "updates"
Cohesion: 0.20
Nodes (9): minor-and-patch, update-types, interval, updates, directory, groups, package-ecosystem, schedule (+1 more)

### Community 32 - "Data Import/Export"
Cohesion: 0.26
Nodes (12): DataPage(), doExport(), handleParsed(), loadSample(), onFile(), exportFilename(), ImportSummary, parseImport() (+4 more)

### Community 33 - "NutritionCard.tsx"
Cohesion: 0.31
Nodes (8): GOAL_LABEL, GOAL_TONE, kcal(), Macro(), NutritionCard(), pace(), NutritionGoal, NutritionPhase

### Community 35 - "Node TS Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, allowJs, checkJs, erasableSyntaxOnly, lib, module, moduleDetection (+10 more)

### Community 36 - "materialize.ts"
Cohesion: 0.19
Nodes (9): fast-check@^4.10.0, fast-check, Content, GapDay, IgnoredOp, materialize(), ScheduleDay, slotId() (+1 more)

### Community 37 - "setup.test.ts"
Cohesion: 0.57
Nodes (5): targetWeight(), settingsWarnings(), SetupDerived, setupDerived(), sample

### Community 38 - "ffmi.ts"
Cohesion: 0.52
Nodes (5): FfmiPlan, leanMassForFfmi(), planFromFfmi(), weightForLeanMass(), TargetComposition

### Community 39 - "BodyPage.tsx"
Cohesion: 0.23
Nodes (19): BodyPage(), Bounds, boundsFrom(), CHIP_TONE, chipTone(), EntryRow(), PercentField(), TEXT_TONE (+11 more)

### Community 40 - "architecture.test.ts"
Cohesion: 0.13
Nodes (11): ALLOWED, Context, CONTEXTS, LIB, LIB_ROOT_EXCEPTIONS, libFiles, outsideFiles, specCache (+3 more)

### Community 42 - "Sync Worker"
Cohesion: 0.23
Nodes (13): authorized(), corsHeaders(), fetch(), handleRequest(), json(), putState(), readMeta(), call() (+5 more)

### Community 43 - "npm Scripts"
Cohesion: 0.14
Nodes (14): scripts, build, dev, e2e, format, format:check, lhci, lint (+6 more)

### Community 44 - "progression.test.ts"
Cohesion: 0.31
Nodes (6): migrateToCurrent(), sampleFixture(), sampleProgression(), workoutProgression(), candidates, localFile

### Community 45 - "TodayPage.tsx"
Cohesion: 0.19
Nodes (20): dayNumberAt(), ProgramStatusBar(), DayCell(), LEGEND, SchedulePage(), Week(), CELL_CLASSES, DAY_STATUS_LABELS (+12 more)

### Community 48 - "lucide-react"
Cohesion: 0.07
Nodes (23): lucide-react, ErrorBoundary, Props, State, Layout(), navClasses(), PageFallback(), tabs (+15 more)

### Community 50 - "Body Log Actions"
Cohesion: 0.36
Nodes (5): removeEntry(), upsertEntry(), beginProgram(), canStartProgram(), deleteBodyEntry()

### Community 51 - "Runtime Dependencies"
Cohesion: 0.20
Nodes (10): dependencies, immer@^11.1.18, lucide-react@^1.45.0, react@^19.3.0, react-dom@^19.3.0, react-router-dom@^7.18.3, zustand@^5.0.15, immer (+2 more)

### Community 53 - "Sync E2E Spec"
Cohesion: 0.47
Nodes (4): dismissToast(), enableSync(), FakeWorker, startProgram()

### Community 54 - "Oxlint Config"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 55 - "CI Workflow"
Cohesion: 0.40
Nodes (5): CI workflow, CI e2e job (Playwright on built app), CI lighthouse job (lhci, perf/a11y/best-practices >= 90), CI validate job (lint, format:check, typecheck, test:coverage, build), Update smoke snapshots (linux) workflow

### Community 58 - "Prettier Config"
Cohesion: 0.50
Nodes (3): printWidth, semi, singleQuote

### Community 59 - "Pages Deploy"
Cohesion: 0.67
Nodes (3): Deploy build job (uploads dist as pages artifact), Deploy job (actions/deploy-pages), Deploy to GitHub Pages workflow

### Community 61 - "FocusPage.tsx"
Cohesion: 0.06
Nodes (68): audioContext(), beep(), BEEP_MS, BeepKind, cancelCues(), cueScheduledAt(), listeners, say() (+60 more)

### Community 70 - "compareISO"
Cohesion: 0.24
Nodes (15): adherenceTrend(), computeAdherence(), isRestDay(), sampleAdherence(), sampleFixture(), WeekBar, DayStatus, dayStatus() (+7 more)

### Community 71 - "actions.test.ts"
Cohesion: 0.11
Nodes (26): applySnapshot(), buildArchivedRound(), defaultRoundLabel(), latestStartStats(), cleanupSession(), upsertSession(), WorkoutLogs, writeRoundValue() (+18 more)

### Community 84 - "isISODate"
Cohesion: 0.27
Nodes (12): day1Of(), StartPage(), submit(), VARIANTS, addDays(), fromISO(), isISODate(), longFmt (+4 more)

## Knowledge Gaps
- **8 isolated node(s):** `CI lighthouse job (lhci, perf/a11y/best-practices >= 90)`, `CI validate job (lint, format:check, typecheck, test:coverage, build)`, `Update smoke snapshots (linux) workflow`, `Deploy build job (uploads dist as pages artifact)`, `Deploy to GitHub Pages workflow` (+3 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 522 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `body/body.ts`, `Scoring, Overload, Progression`, `programData.ts`, `Nutrition Engine`, `emptyState`, `Store & Persistence`, `BodyPage.tsx`, `RescheduleSection.tsx`, `VoiceEntryButton.tsx`, `Charts`, `Schema & Units`, `Quotes`, `Body-Fat Calculators`, `feasibility.ts`, `Card`, `package.json`, `state/sync.ts`, `vite.config.ts`, `Data Import/Export`, `materialize.ts`, `setup.test.ts`, `ffmi.ts`, `BodyPage.tsx`, `architecture.test.ts`, `Sync Worker`, `progression.test.ts`, `lucide-react`, `Body Log Actions`, `FocusPage.tsx`, `compareISO`, `actions.test.ts`, `isISODate`?**
  _High betweenness centrality (0.139) - this node is a cross-community bridge._
- **What connects `CI lighthouse job (lhci, perf/a11y/best-practices >= 90)`, `CI validate job (lint, format:check, typecheck, test:coverage, build)`, `Update smoke snapshots (linux) workflow` to the rest of the system?**
  _8 weakly-connected nodes found - possible missing edges._
- **Should `body/body.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13911290322580644 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `@playwright/test` to `package.json`, `features.spec.ts`, `body.spec.ts`, `focus-play.spec.ts`, `gennext.spec.ts`, `Sync E2E Spec`, `Voice E2E Spec`, `Play E2E Spec`, `Dashboard E2E`, `FFMI Feasibility E2E`, `FFMI Target E2E`, `Journeys E2E`, `ffmi-scale.spec.ts`, `Nutrition E2E`, `lean.spec.ts`, `logging.spec.ts`, `Rounds E2E`, `Schedule E2E`, `Settings E2E`, `Trends E2E`, `quotes.spec.ts`, `reschedule.spec.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **Should `Workbook Converter Tools` be split into smaller, more focused modules?**
  _Cohesion score 0.053946053946053944 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Body-Fat Calculators` to `SettingsPage.tsx`, `programData.ts`, `BodyPage.tsx`, `RoundCompareSection.tsx`, `Store & Persistence`, `BodyPage.tsx`, `RescheduleSection.tsx`, `TodayPage.tsx`, `VoiceEntryButton.tsx`, `Charts`, `lucide-react`, `Quotes`, `Runtime Dependencies`, `isISODate`, `Card`, `package.json`, `state/sync.ts`, `FocusPage.tsx`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `with` be split into smaller, more focused modules?**
  _Cohesion score 0.07956989247311828 - nodes in this community are weakly interconnected._