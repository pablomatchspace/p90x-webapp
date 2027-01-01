import { lazy } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { DashboardPage } from '@/features/dashboard/DashboardPage'

// The landing route (Dashboard) is imported eagerly: it is the most-visited
// page and the one the Lighthouse budget audits, so it must paint without a
// second chunk fetch. Every other page is code-split (US-081) so it stays out
// of the initial bundle; Layout wraps the outlet in Suspense to cover the load.
const StartPage = lazy(() =>
  import('@/features/start/StartPage').then((m) => ({ default: m.StartPage })),
)
const TodayPage = lazy(() =>
  import('@/features/today/TodayPage').then((m) => ({ default: m.TodayPage })),
)
const SchedulePage = lazy(() =>
  import('@/features/schedule/SchedulePage').then((m) => ({ default: m.SchedulePage })),
)
const WeeklyEditorPage = lazy(() =>
  import('@/features/schedule/WeeklyEditorPage').then((m) => ({ default: m.WeeklyEditorPage })),
)
const HistoryPage = lazy(() =>
  import('@/features/schedule/HistoryPage').then((m) => ({ default: m.HistoryPage })),
)
const WorkoutsPage = lazy(() =>
  import('@/features/workouts/WorkoutsPage').then((m) => ({ default: m.WorkoutsPage })),
)
const WorkoutDetailPage = lazy(() =>
  import('@/features/workouts/WorkoutDetailPage').then((m) => ({ default: m.WorkoutDetailPage })),
)
const FocusPage = lazy(() =>
  import('@/features/workouts/FocusPage').then((m) => ({ default: m.FocusPage })),
)
const PlayPage = lazy(() =>
  import('@/features/workouts/PlayPage').then((m) => ({ default: m.PlayPage })),
)
const BodyPage = lazy(() =>
  import('@/features/body/BodyPage').then((m) => ({ default: m.BodyPage })),
)
const RoundsPage = lazy(() =>
  import('@/features/rounds/RoundsPage').then((m) => ({ default: m.RoundsPage })),
)
const RoundReportPage = lazy(() =>
  import('@/features/rounds/RoundReportPage').then((m) => ({ default: m.RoundReportPage })),
)
const BodyTrendsPage = lazy(() =>
  import('@/features/dashboard/BodyTrendsPage').then((m) => ({ default: m.BodyTrendsPage })),
)
const StrengthProgressPage = lazy(() =>
  import('@/features/dashboard/StrengthProgressPage').then((m) => ({
    default: m.StrengthProgressPage,
  })),
)
const NextProgramPage = lazy(() =>
  import('@/features/rounds/NextProgramPage').then((m) => ({ default: m.NextProgramPage })),
)
const RemindersPage = lazy(() =>
  import('@/features/schedule/RemindersPage').then((m) => ({ default: m.RemindersPage })),
)
const RecordsPage = lazy(() =>
  import('@/features/dashboard/RecordsPage').then((m) => ({ default: m.RecordsPage })),
)
const MorePage = lazy(() =>
  import('@/features/more/MorePage').then((m) => ({ default: m.MorePage })),
)
const DataPage = lazy(() =>
  import('@/features/more/DataPage').then((m) => ({ default: m.DataPage })),
)
const TimerPage = lazy(() =>
  import('@/features/workouts/TimerPage').then((m) => ({ default: m.TimerPage })),
)
const QuotesPage = lazy(() =>
  import('@/features/more/QuotesPage').then((m) => ({ default: m.QuotesPage })),
)
const SettingsPage = lazy(() =>
  import('@/features/more/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
const NotesPage = lazy(() =>
  import('@/features/more/NotesPage').then((m) => ({ default: m.NotesPage })),
)
const BodyFatCalculatorsPage = lazy(() =>
  import('@/features/more/BodyFatCalculatorsPage').then((m) => ({
    default: m.BodyFatCalculatorsPage,
  })),
)
const SyncPage = lazy(() =>
  import('@/features/more/SyncPage').then((m) => ({ default: m.SyncPage })),
)
const FeaturesPage = lazy(() =>
  import('@/features/more/FeaturesPage').then((m) => ({ default: m.FeaturesPage })),
)
const HelpPage = lazy(() =>
  import('@/features/more/HelpPage').then((m) => ({ default: m.HelpPage })),
)

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="start" element={<StartPage />} />
          <Route path="today" element={<TodayPage />} />
          <Route path="day/:date" element={<TodayPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="schedule/weekly" element={<WeeklyEditorPage />} />
          <Route path="schedule/history" element={<HistoryPage />} />
          <Route path="schedule/reminders" element={<RemindersPage />} />
          <Route path="workouts" element={<WorkoutsPage />} />
          <Route path="workouts/:key" element={<WorkoutDetailPage />} />
          <Route path="workouts/:key/focus/:programDayId" element={<FocusPage />} />
          <Route path="workouts/:key/play/:programDayId" element={<PlayPage />} />
          <Route path="body" element={<BodyPage />} />
          <Route path="rounds" element={<RoundsPage />} />
          <Route path="next" element={<NextProgramPage />} />
          <Route path="rounds/:id" element={<RoundReportPage />} />
          <Route path="trends" element={<BodyTrendsPage />} />
          <Route path="progress" element={<StrengthProgressPage />} />
          <Route path="records" element={<RecordsPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="more/data" element={<DataPage />} />
          <Route path="more/timer" element={<TimerPage />} />
          <Route path="more/quotes" element={<QuotesPage />} />
          <Route path="more/settings" element={<SettingsPage />} />
          <Route path="more/notes" element={<NotesPage />} />
          <Route path="more/calculators" element={<BodyFatCalculatorsPage />} />
          <Route path="more/sync" element={<SyncPage />} />
          <Route path="more/features" element={<FeaturesPage />} />
          <Route path="more/help" element={<HelpPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
