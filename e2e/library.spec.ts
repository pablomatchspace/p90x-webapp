import { expect, test, type Page } from '@playwright/test'

/**
 * E43 — BODi program library: pick a program that is not P90X, log weights,
 * see them come back as "last time" in another week's workout, and finish a
 * round that is not 90 days long.
 */
async function start(page: Page, program: RegExp, day1: string) {
  await page.goto('#/start')
  await page.getByLabel('Start date').fill(day1)
  await page.getByRole('radio', { name: program }).click()
  await page.getByRole('button', { name: 'Start program' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
}

const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })

test('LIIFT4: weights logged in week 1 come back in week 2, although the video is another one', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-01-12T09:00:00Z') })
  await start(page, /LIIFT4/, '2026-01-05')
  await expect(page.getByText('Day 8 of 56', { exact: true })).toBeVisible()

  await page.goto('#/workouts/l4-w1d1?day=d001')
  await field(page, 'Chest Press round 1 reps').fill('10')
  await field(page, 'Chest Press round 1 weight').fill('30')

  await page.goto('#/today')
  await page.getByRole('link', { name: 'Open grid' }).click()
  await expect(page.getByRole('heading', { name: 'W2D1 Chest/Triceps: Circuit' })).toBeVisible()
  await expect(page.getByText('Round 1 · 10 reps').first()).toBeVisible()
  await expect(field(page, 'Chest Press round 1 weight')).toHaveAttribute('placeholder', '30')

  await field(page, 'Chest Press round 1 reps').fill('10')
  await field(page, 'Chest Press round 1 weight').fill('35')
  await page.goto('#/progress')
  await expect(page.getByLabel('Workout')).toHaveValue('liift4:Chest/Triceps')
  await expect(page.getByRole('row', { name: /Chest Press 30 35 \+5/ })).toBeVisible()
})

test('rest days are plain rest, with the optional workouts one tap away', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-08T09:00:00Z') })
  await start(page, /^MAX BUILT/, '2026-01-05')
  await expect(page.getByRole('heading', { name: 'Rest day' })).toBeVisible()
  await expect(page.getByText('X Stretch')).toHaveCount(0)
  await page.getByRole('button', { name: '+ Abs' }).click()
  await expect(page.getByRole('heading', { name: 'Abs' })).toBeVisible()
  // the P90X booklet's macro phases belong to P90X only
  await expect(page.getByText('P90X booklet plan')).toHaveCount(0)
})

test('P90X3 offers Dynamix on its "Rest or Dynamix" days', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-11T09:00:00Z') })
  await start(page, /P90X3/, '2026-01-05')
  await expect(page.getByRole('heading', { name: 'Rest day' })).toBeVisible()
  await page.getByRole('button', { name: '+ Dynamix' }).click()
  await expect(page.getByRole('heading', { name: 'Dynamix' })).toBeVisible()
  await page.goto('#/schedule')
  await expect(page.getByRole('link', { name: /Jan 11: Rest — Done/ })).toBeVisible()
})

test('a 63-day round completes and the next program can start', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-09T09:00:00Z') })
  await start(page, /^MAX BUILT/, '2026-01-05')
  await page.goto('#/')
  await expect(page.getByText('Round complete — 63 days in the books')).toBeVisible()
  await page.goto('#/rounds')
  await page.getByRole('button', { name: /Complete round & archive/ }).click()
  await page.getByRole('button', { name: /^Archive/ }).click()
  await expect(page.getByText('No round running')).toBeVisible()
  await start(page, /Body Beast/, '2026-03-09')
  await expect(page.getByText('Day 1 of 84', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Build: Chest/Tris' })).toBeVisible()
})

test('the picker shows each program once and keeps one selected', async ({ page }) => {
  await page.goto('#/start')
  const options = page.getByRole('radiogroup', { name: 'Program' }).getByRole('radio')
  await expect(options).toHaveCount(14) // thirteen programs, INSANITY: Unhinged with two calendars
  await page.getByRole('radio', { name: /P90X3/ }).click()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(1)
  await expect(page.getByRole('radio', { name: /P90X3/ })).toBeChecked()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: /P90X2/ })).toBeChecked()
})

test('INSANITY: Unhinged runs on its 50-day or its 100-day calendar (E47)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-12T09:00:00Z') })
  await start(page, /^INSANITY: Unhinged 8 weeks/, '2026-01-05')
  await expect(page.getByText('Day 8 of 50', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Upper Body Power 2' })).toBeVisible()

  // the weight of week 1 is the hint in week 2, although the video is another one
  await page.goto('#/workouts/iu-upper-power-1?day=d001')
  await field(page, 'Upright Row round 1 reps').fill('15')
  await field(page, 'Upright Row round 1 weight').fill('12.5')
  await page.goto('#/workouts/iu-upper-power-2?day=d008')
  await expect(field(page, 'Upright Row round 1 weight')).toHaveAttribute('placeholder', '12.5')

  await page.goto('#/rounds')
  await page.getByRole('button', { name: 'Complete round & archive…' }).click()
  await page.getByRole('button', { name: 'Archive round', exact: true }).click()
  await start(page, /^INSANITY: Unhinged, 100 days 15 weeks/, '2026-01-05')
  await expect(page.getByText('Day 8 of 100', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Upper Body Power 1' })).toBeVisible()
  await page.goto('#/rounds')
  await expect(page.getByText(/INSANITY: Unhinged, 100 days · started/)).toBeVisible()
})
