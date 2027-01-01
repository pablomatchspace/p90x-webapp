import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

/** E50 — plan the next program while one runs, start it from the plan, and export reminders. */
async function start(page: Page, program: RegExp, day1: string) {
  await page.goto('#/start')
  await page.getByLabel('Start date').fill(day1)
  await page.getByRole('radio', { name: program }).click()
  await page.getByRole('button', { name: 'Start program' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  // the one-time offline notice covers the last button of a page on a phone
  await page
    .getByRole('button', { name: 'OK', exact: true })
    .click({ timeout: 3000 })
    .catch(() => {})
}

test('plan the next program, finish this one, and start from the plan', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-30T09:00:00Z') })
  await start(page, /^10 Minute MAX BUILT/, '2026-01-05') // 28 days, ends Sunday Feb 1
  await page.goto('#/rounds')
  await page.getByRole('link', { name: 'Plan the next program' }).click()
  await expect(page.getByLabel('Planned start date')).toHaveValue('2026-02-02')
  await page.getByLabel('Planned start date').fill('2026-01-31')
  await expect(page.getByText(/is before your running program ends \(Sun, Feb 1\)/)).toBeVisible()
  await page.getByLabel('Planned start date').fill('2026-02-09')
  await page.getByRole('radio', { name: /^LIIFT4/ }).click()
  await page.getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByText('LIIFT4 · starts Mon, Feb 9')).toBeVisible()

  await page.clock.setFixedTime(new Date('2026-02-02T09:00:00Z'))
  await page.goto('#/')
  await page.getByRole('link', { name: 'Archive & start LIIFT4' }).click()
  await page.getByRole('button', { name: 'Complete round & archive…' }).click()
  await page.getByRole('button', { name: 'Archive round', exact: true }).click()

  // with no program running, every screen offers the planned one
  await page.goto('#/today')
  await expect(page.getByRole('heading', { name: 'Up next: LIIFT4' })).toBeVisible()
  await page.getByRole('link', { name: 'Start LIIFT4' }).click()
  await expect(page.getByLabel('Start date')).toHaveValue('2026-02-09')
  await expect(page.getByRole('radio', { name: /^LIIFT4/ })).toBeChecked()
  await page.getByRole('button', { name: 'Start program' }).click()
  await page.goto('#/rounds')
  await expect(page.getByText('Nothing planned yet.')).toBeVisible()
})

test('a plan waits while the round before it only lost its start date', async ({ page }) => {
  await start(page, /^MAX BUILT/, '2026-01-05')
  await page.goto('#/workouts/mb-chest-1?day=d001')
  await page.getByRole('textbox', { name: 'Bench Press round 1 reps', exact: true }).fill('8')
  await page.goto('#/next')
  await page.getByRole('radio', { name: /^LIIFT4/ }).click()
  await page.getByRole('button', { name: 'Save plan' }).click()

  await page.goto('#/more/settings')
  await page.getByLabel('Start date').fill('')
  await page.getByRole('button', { name: 'Clear start date' }).click()
  for (const screen of ['#/today', '#/rounds', '#/workouts/mb-chest-1', '#/progress']) {
    await page.goto(screen)
    await expect(page.getByRole('heading', { name: 'Your round has no start date' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Start LIIFT4' })).toHaveCount(0)
  }

  // the round can only go on as what it is, with its log, and the plan is still there
  await page.getByRole('link', { name: 'Set the start date' }).click()
  await expect(page.getByRole('heading', { name: 'Going on with MAX BUILT' })).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Go on' })).toBeDisabled() // no date is offered
  await page.getByLabel('Start date').fill('2026-01-12')
  await page.getByRole('button', { name: 'Go on' }).click()
  await page.goto('#/workouts/mb-chest-1?day=d001')
  await expect(
    page.getByRole('textbox', { name: 'Bench Press round 1 reps', exact: true }),
  ).toHaveValue('8')
  await page.goto('#/rounds')
  await expect(page.getByText('LIIFT4 · starts')).toBeVisible()
  await page.getByRole('button', { name: 'Complete round & archive…' }).click()
  await page.getByRole('button', { name: 'Archive round', exact: true }).click()

  // now it can start, and Settings leads to it instead of starting the old one again
  await page.goto('#/more/settings')
  await page.getByRole('link', { name: 'Start LIIFT4' }).click()
  await expect(page.getByRole('radio', { name: /^LIIFT4/ })).toBeChecked()
})

test('a plan can be removed', async ({ page }) => {
  await start(page, /^LIIFT4/, '2026-01-05')
  await page.goto('#/next')
  await page.getByRole('button', { name: 'Save plan' }).click()
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByText('Nothing planned yet.')).toBeVisible()
})

test('the calendar file has the workouts that are left, at the chosen time', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-07T09:00:00Z') })
  await start(page, /^MAX BUILT/, '2026-01-05')
  await page.goto('#/schedule')
  await page.getByRole('link', { name: 'Reminders' }).click()
  await expect(page.getByText(/^43 workouts from Wed, Jan 7 to Sat, Mar 7\./)).toBeVisible()
  await page.getByLabel('Workout time').fill('18:30')
  await page.getByLabel('Reminder').selectOption({ label: '30 minutes before' })
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download calendar file' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('workouts-max-built.ics')
  const text = readFileSync(await download.path(), 'utf8')
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(43)
  expect(text).toContain('SUMMARY:Back 1')
  expect(text).toContain('DTSTART:20260107T183000')
  expect(text).toContain('TRIGGER:-PT30M')
})
