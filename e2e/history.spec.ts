import { expect, test, type Page } from '@playwright/test'

/**
 * E46 — one history across programs: a weight logged in LIIFT4 is the hint for
 * the same move in MAX BUILT, records span both, and weigh-ins stay when a
 * program ends, is restored, or is followed by another one.
 */
const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })

async function start(page: Page, program: RegExp, day1: string) {
  await page.goto('#/start')
  await page.getByLabel('Start date').fill(day1)
  await page.getByRole('radio', { name: program }).click()
  await page.getByRole('button', { name: 'Start program' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
}

async function finishProgram(page: Page) {
  await page.goto('#/rounds')
  await page.getByRole('button', { name: 'Complete round & archive…' }).click()
  await expect(page.getByText('Your weigh-ins stay in the body log.')).toBeVisible()
  await page.getByRole('button', { name: 'Archive round', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'No round running' })).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-10T09:00:00Z') })
  await start(page, /LIIFT4/, '2026-01-05')
  await page.goto('#/workouts/l4-w1d3?day=d004')
  await field(page, 'Upright Row round 1 reps').fill('10')
  await field(page, 'Upright Row round 1 weight').fill('17.5')
  await page.goto('#/body')
  await field(page, 'Weight (kg)').fill('80')
  await page.getByLabel('Entry date').fill('2026-01-05')
  await field(page, 'Weight (kg)').fill('81')
  await finishProgram(page)
})

test('the last weight and the all-time best of a move follow into the next program', async ({
  page,
}) => {
  await start(page, /^MAX BUILT/, '2026-01-10')
  await page.goto('#/workouts/mb-shoulders-1/focus/d005')
  while (!(await page.getByRole('heading', { name: 'Upright Row' }).isVisible())) {
    await page.getByRole('button', { name: 'Next', exact: true }).click()
  }
  await expect(
    page.getByText('Last time, and your best: 17.5 × 10 · LIIFT4, Jan 8, 2026'),
  ).toBeVisible()
  const weight = field(page, 'Upright Row round 1 weight')
  await expect(weight).toHaveAttribute('placeholder', '17.5')
  await expect(field(page, 'Upright Row round 1 reps')).toHaveAttribute('placeholder', '')

  await field(page, 'Upright Row round 1 reps').fill('12')
  await weight.fill('20')
  const finish = page.getByRole('button', { name: 'Finish workout' })
  while (!(await finish.isVisible())) {
    await page.getByRole('button', { name: 'Next', exact: true }).click()
  }
  await finish.click()
  await expect(page.getByText('New all-time best: Upright Row 20 × 12')).toBeVisible()
  await expect(page.getByText('First time you log this workout in this program.')).toBeVisible()

  await page.goto('#/more')
  await page.getByRole('link', { name: /^Personal records/ }).click()
  const row = page.getByRole('listitem').filter({ hasText: 'Upright Row' })
  await expect(row).toContainText('20 × 12')
  await expect(row).toContainText('MAX BUILT · Jan 14, 2026 · logged 2 times')
  await page.getByLabel('Find a move').fill('up-right row')
  await expect(row).toBeVisible() // hyphens and spaces do not matter
  await page.getByLabel('Find a move').fill('nothing like this')
  await expect(page.getByText('No move matches that name.')).toBeVisible()
})

test('records off hides the page and the hints of other programs', async ({ page }) => {
  await start(page, /^MAX BUILT/, '2026-01-10')
  const weight = field(page, 'Upright Row round 1 weight')
  await page.goto('#/workouts/mb-shoulders-1?day=d005')
  await expect(weight).toHaveAttribute('placeholder', '17.5')
  await page.goto('#/more/features')
  await page.getByRole('switch', { name: 'Personal records', exact: true }).click()
  await page.goto('#/workouts/mb-shoulders-1?day=d005')
  await expect(weight).toHaveAttribute('placeholder', '')
  await page.goto('#/more')
  await expect(page.getByRole('link', { name: /^Personal records/ })).toHaveCount(0)
})

test('a new program starts from its own start weight, an old weigh-in keeps its own', async ({
  page,
}) => {
  const startWeight = page.getByRole('textbox', { name: 'Start weight (kg)' })
  await page.goto('#/rounds')
  await page.getByRole('button', { name: 'Restore' }).click()
  await page.goto('#/more/settings')
  await startWeight.fill('85')
  await startWeight.blur()
  await page.goto('#/body')
  const row = page.getByRole('button', { name: 'Edit 2026-01-05' })
  await expect(row).toContainText('Loss 4 kg')
  await finishProgram(page) // the latest weigh-in, 80 kg, becomes the next start weight
  await page.goto('#/body')
  await expect(row).toContainText('Loss 4 kg')

  // months later: no weigh-in yet, so the start weight counts, not the one from January
  await page.clock.setFixedTime(new Date('2026-06-01T09:00:00Z'))
  await page.goto('#/more/settings')
  await expect(startWeight).toHaveValue('80')
  await startWeight.fill('90')
  await startWeight.blur()
  await start(page, /^P90X Classic/, '2026-06-01')
  await expect(page.getByText(/kcal from your start weight/)).toBeVisible()
  await page.goto('#/')
  await expect(page.getByText('Log a weigh-in to see your numbers against target.')).toBeVisible()
})

test('weigh-ins stay when a program ends and when it is restored', async ({ page }) => {
  await page.goto('#/body')
  await expect(page.getByText('2 entries')).toBeVisible()
  await page.clock.setFixedTime(new Date('2026-01-12T09:00:00Z'))
  await page.goto('#/today')
  await page.goto('#/body')
  await field(page, 'Weight (kg)').fill('79')
  await expect(page.getByText('3 entries')).toBeVisible()

  await page.goto('#/rounds')
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByRole('heading', { name: 'Current round' })).toBeVisible()
  await page.goto('#/body')
  await expect(page.getByText('3 entries')).toBeVisible()
})

test('the body chart covers every program and can show just the running one', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-02-02T09:00:00Z'))
  await start(page, /^MAX BUILT/, '2026-02-02')
  await page.goto('#/body')
  await field(page, 'Weight (kg)').fill('78')
  await page.goto('#/trends')
  const chart = page.getByRole('img', { name: /^Weight trend/ })
  await expect(chart.getByText('LIIFT4')).toBeVisible()
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'This program' }).click()
  await expect(chart.getByText('LIIFT4')).toHaveCount(0)
})
