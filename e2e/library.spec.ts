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
  await expect(options).toHaveCount(19) // seventeen programs, two of them with a second calendar
  const names = await page.getByRole('radiogroup', { name: 'Program' }).innerText()
  expect(names.indexOf('INSANITY MAX:30, Ab Maximizer')).toBeLessThan(
    names.indexOf('INSANITY: Unhinged'),
  )
  expect(names).toContain('Adds Pulse on Saturdays and 10 to 15 minutes of abs')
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

test('INSANITY: the Fit Test logs reps and the next one shows them (E52)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-19T09:00:00Z') })
  await start(page, /^INSANITY 9 weeks/, '2026-01-05')
  await expect(page.getByText('Day 15 of 63', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Fit Test' })).toBeVisible()
  await page.goto('#/workouts/ins-fit-test?day=d001')
  await field(page, 'Power Jack reps').fill('55')
  await page.goto('#/today')
  await page.getByRole('link', { name: 'Open grid' }).click()
  await expect(field(page, 'Power Jack reps')).toHaveAttribute('placeholder', '55')

  // eighteen optional workouts would fill the screen: folded, one tap away
  await page.goto('#/today')
  const extra = page.getByRole('button', { name: '+ Insane Abs' })
  await expect(extra).toBeHidden()
  await page.getByText('Add an optional workout').click()
  await extra.click()
  await expect(page.getByRole('heading', { name: 'Insane Abs' })).toBeVisible()
})

test('MAX:30 Ab Maximizer: the Max Out time shows the last and the best one (E52)', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-01-19T09:00:00Z') })
  await start(page, /^INSANITY MAX:30, Ab Maximizer 8 weeks/, '2026-01-05')
  await expect(page.getByText('Day 15 of 56', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Max Out Abs' })).toBeVisible()

  const time = page.getByRole('group', { name: 'Max Out time' }).first()
  for (const [date, min, sec] of [
    ['2026-01-05', '14', '5'],
    ['2026-01-12', '12', '30'],
  ]) {
    await page.goto(`#/day/${date}`)
    await expect(
      page.getByText(date === '2026-01-05' ? 'Day 1 of 56' : 'Day 8 of 56'),
    ).toBeVisible()
    await time.getByLabel('Max Out minutes').pressSequentially(min)
    await time.getByLabel('Max Out seconds').click()
    await page.keyboard.type(sec)
    await time.getByLabel('Max Out seconds').blur()
  }
  await page.goto('#/day/2026-01-05')
  await expect(time.getByLabel('Max Out seconds')).toHaveValue('05')
  await expect(time.getByText(/Last/)).toHaveCount(0)
  await page.goto('#/today')
  await expect(time.getByText('Last 12:30 · best 14:05')).toBeVisible()

  // an emptied time is gone, not zero
  await page.goto('#/day/2026-01-12')
  await time.getByLabel('Max Out minutes').fill('')
  await time.getByLabel('Max Out seconds').fill('')
  await time.getByLabel('Max Out seconds').blur()
  await page.goto('#/today')
  await expect(time.getByText('Last 14:05 · best 14:05')).toBeVisible()

  // the whole time typed into the first box, and a second try behind it
  await time.getByLabel('Max Out minutes').pressSequentially('12.30')
  await expect(time.getByLabel('Max Out seconds')).toHaveValue('30')
  await expect(time.getByLabel('Max Out minutes')).toHaveValue('12')
  // cleared and left without leaving the field first: the time is gone, not half of it
  await time.getByLabel('Max Out minutes').fill('')
  await time.getByLabel('Max Out seconds').fill('')
  await page.goto('#/schedule')
  await page.goto('#/today')
  await expect(time.getByLabel('Max Out seconds')).toHaveValue('')
  await time.getByLabel('Max Out minutes').pressSequentially('1530')
  await expect(time.getByLabel('Max Out seconds')).toHaveValue('30')
  await page.goto('#/rounds/live')
  await expect(page.getByRole('row', { name: 'Cardio Challenge 14:05 15:30 15:30' })).toBeVisible()
  await expect(page.getByText('Strength outcome')).toHaveCount(0)
})

test('MAX:30 main calendar offers Pulse on its rest days (E52)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-10T09:00:00Z') })
  await start(page, /^INSANITY MAX:30 8 weeks/, '2026-01-05')
  await expect(page.getByRole('heading', { name: 'Rest day' })).toBeVisible()
  await page.getByRole('button', { name: '+ Pulse' }).click()
  await expect(page.getByRole('heading', { name: 'Pulse' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Max Out time' })).toBeVisible()
})

test('DIG IN: a week that belongs to two phases names both (E52)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T09:00:00Z') })
  await start(page, /^DIG IN 5 weeks/, '2026-01-05')
  await expect(page.getByText('Day 11 of 30', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Chest 2' })).toBeVisible()
  await page.goto('#/schedule')
  const week = (n: number) => page.getByRole('region', { name: `Week ${n}`, exact: true })
  await expect(week(1)).toContainText('Pressure Builds Power')
  await expect(week(2)).toContainText('Pressure Builds Power / The Controlled Burn')
})

test('Performance Academy: the weight of week 1 is the hint in week 2 (E53)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-12T09:00:00Z') })
  await start(page, /^Performance Academy 4 weeks/, '2026-01-05')
  await expect(page.getByText('Day 8 of 28', { exact: true })).toBeVisible()
  await page.goto('#/workouts/pa-strength-1?day=d001')
  await field(page, 'Romanian Deadlift round 1 weight').fill('24')
  await page.goto('#/today')
  await page.getByRole('link', { name: 'Open grid' }).click()
  await expect(field(page, 'Romanian Deadlift round 1 weight')).toHaveAttribute('placeholder', '24')
})
