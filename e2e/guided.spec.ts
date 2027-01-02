import { expect, test, type Page } from '@playwright/test'

/**
 * E49 — guided play for library workouts: the moves of the video on the app's
 * own timer, or following the workout's audio when it is on this device.
 */
function wav(seconds: number, rate = 8000): Buffer {
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + rate * seconds, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(1, 22)
  head.writeUInt32LE(rate, 24)
  head.writeUInt32LE(rate, 28)
  head.writeUInt16LE(1, 32)
  head.writeUInt16LE(8, 34)
  head.write('data', 36)
  head.writeUInt32LE(rate * seconds, 40)
  return Buffer.concat([head, Buffer.alloc(rate * seconds, 128)])
}

async function startP90X3(page: Page) {
  await page.goto('#/start')
  await page.getByRole('radio', { name: /^P90X3/ }).click()
  await page.getByRole('button', { name: 'Start program' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await page
    .getByRole('button', { name: 'OK', exact: true })
    .click({ timeout: 3000 })
    .catch(() => {})
}

const CVX = '#/workouts/x3-cvx/play/d005'

async function loadCvx(page: Page, seconds: number) {
  await page.goto('#/more/settings')
  await page
    .getByLabel('Workout audio files')
    .setInputFiles([{ name: 'CVX.wav', mimeType: 'audio/wav', buffer: wav(seconds, 4000) }])
  await expect(page.getByText('Audio ready for 1 workout.')).toBeVisible()
}

/** The moves of CVX that are stored as done. */
const savedMoves = (page: Page) =>
  page.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('p90x.state') ?? '{}')
    const done = doc.workoutLogs?.['x3-cvx']?.sessions?.[0]?.exerciseDone ?? {}
    return Object.keys(done)
      .filter((id) => done[id])
      .sort()
  })

test('a cardio day of the library plays move by move on the timer', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-09T09:00:00Z') })
  await startP90X3(page)
  await page.goto('#/workouts/x3-cvx')
  await page.getByRole('link', { name: 'Play workout' }).first().click()
  await expect(page.getByRole('heading', { name: 'Press Jack' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start with audio' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.clock.fastForward(61_000)
  await expect(page.getByRole('heading', { name: /^Atlas Twist/ })).toBeVisible()
})

test('with the audio on the device, the screen follows the audio', async ({ page }) => {
  await startP90X3(page)
  await page.goto('#/more/settings')
  await page
    .getByLabel('Workout audio files')
    .setInputFiles([{ name: 'CVX.wav', mimeType: 'audio/wav', buffer: wav(170) }])
  await expect(page.getByText('Audio ready for 1 workout.')).toBeVisible()
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Start with audio' }).click()
  await expect(page.getByText(/^This screen follows the workout audio/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()

  await expect(page.getByRole('region', { name: 'Workout audio' })).toContainText('/ 2:50')

  // wherever the audio goes, the move goes too
  const position = page.getByLabel('Audio position')
  await position.fill('100')
  await expect(page.getByRole('heading', { name: 'Press Jack' })).toBeVisible()
  await position.fill('145')
  await expect(page.getByRole('heading', { name: /^Atlas Twist — / })).toBeVisible()

  // and the screen's own buttons move the audio
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Press Jack' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await expect(page.getByRole('heading', { name: /^Atlas Twist/ })).toBeVisible()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Start with audio' })).toBeVisible()
})

test('moves heard while another screen is open still count as done', async ({ page }) => {
  await startP90X3(page)
  await page.goto('#/more/settings')
  await page
    .getByLabel('Workout audio files')
    .setInputFiles([{ name: 'CVX.wav', mimeType: 'audio/wav', buffer: wav(200) }])
  await expect(page.getByText('Audio ready for 1 workout.')).toBeVisible()
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Start with audio' }).click()
  const dock = page.getByRole('region', { name: 'Workout audio' })
  await expect(dock).toContainText('/ 3:20')
  await page.getByLabel('Audio position').fill('133')
  await expect(page.getByRole('heading', { name: 'Press Jack' })).toBeVisible()
  await expect(page.getByText(/· 0 of \d+ moves done/)).toBeVisible()

  await page.goto('#/body') // the move ends at 2:16
  await expect(dock).toContainText(/2:1[789] \//, { timeout: 10_000 })
  await page.goto(CVX)
  await expect(page.getByRole('heading', { name: 'Atlas Twist — Right' })).toBeVisible()
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible()

  // a jump made on another screen is not listening
  await page.goto('#/body')
  await page.getByLabel('Audio position').fill('195')
  await page.goto(CVX)
  await expect(page.getByRole('heading', { name: 'Atlas Twist — Left' })).toBeVisible()
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible()
})

test('after a stop and a reload, the moves done go on with the audio', async ({ page }) => {
  await startP90X3(page)
  await loadCvx(page, 300)
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Start with audio' }).click()
  const dock = page.getByRole('region', { name: 'Workout audio' })
  await expect(dock).toContainText('/ 5:00')
  await page.getByLabel('Audio position').fill('134')
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible({ timeout: 10_000 })

  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.getByRole('button', { name: 'Start with audio' }).click()
  await expect(dock).toContainText(/2:[12]\d \/ 5:00/)
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible()

  await page.waitForTimeout(600) // the document is saved 300 ms after the last change
  await page.reload()
  await page.getByRole('button', { name: 'Start with audio' }).click()
  await expect(dock).toContainText(/2:[1-3]\d \/ 5:00/)
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible()
})

test('going on in the middle counts nothing that was not heard', async ({ page }) => {
  await startP90X3(page)
  await loadCvx(page, 2095)
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Start with audio' }).click()
  const dock = page.getByRole('region', { name: 'Workout audio' })
  await expect(dock).toContainText('/ 34:55')
  await page.getByLabel('Audio position').fill('1500')
  await expect(dock).toContainText(/25:0[1-9] \//)
  for (const again of ['stop', 'reload']) {
    if (again === 'stop') await page.getByRole('button', { name: 'Stop', exact: true }).click()
    else {
      await page.waitForTimeout(600) // the document is saved 300 ms after the last change
      await page.reload()
    }
    await page.getByRole('button', { name: 'Start with audio' }).click()
    await expect(dock).toContainText(/25:(0[2-9]|[1-5]\d) \//)
    await expect(page.getByText(/· 0 of \d+ moves done/)).toBeVisible()
  }
})

test('a stop in the last minute keeps the moves, a reload on the summary the corrections', async ({
  page,
}) => {
  await startP90X3(page)
  await loadCvx(page, 2095)
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Start with audio' }).click()
  const dock = page.getByRole('region', { name: 'Workout audio' })
  await expect(dock).toContainText('/ 34:55')
  await page.getByLabel('Audio position').fill('134')
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible({ timeout: 10_000 })
  await page.getByLabel('Audio position').fill('2045')
  await expect(dock).toContainText(/34:0[5-9] \//)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.getByRole('button', { name: 'Start with audio' }).click()
  // with its length: the slider cannot move before that is known
  await expect(dock).toContainText(/34:\d\d \/ 34:55/)
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible()

  await page.getByLabel('Audio position').fill('2074')
  await expect(page.getByRole('heading', { name: /^Workout complete/ })).toBeVisible({
    timeout: 10_000,
  })
  await expect(dock.getByRole('button', { name: 'Pause audio' })).toBeVisible() // its last words
  await page.getByRole('checkbox', { name: 'Press Jack' }).uncheck()
  await page.getByRole('checkbox', { name: 'March and Reach' }).check()
  await expect.poll(() => savedMoves(page)).toEqual(['march-and-reach'])
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start with audio' })).toBeVisible()
  await page.waitForTimeout(600)
  expect(await savedMoves(page)).toEqual(['march-and-reach'])
})

for (const kept of [false, true])
  test(`audio started without a day, ${kept ? 'kept open' : 'closed'} at its end`, async ({
    page,
  }) => {
    await startP90X3(page)
    await loadCvx(page, 2078)
    // the workout is not on today's calendar, so this screen knows no day
    await page.goto('#/workouts/x3-cvx')
    await page.getByRole('button', { name: 'Play CVX audio' }).click()
    const dock = page.getByRole('region', { name: 'Workout audio' })
    await expect(dock).toContainText('/ 34:38')
    await page.getByLabel('Audio position').fill('2070')
    await expect(dock.getByRole('button', { name: 'Play audio' })).toBeVisible({ timeout: 15_000 })
    // still in the dock, it belongs to the play screen that is opened; closed, to none
    if (kept) {
      await page.goto('#/workouts/x3-cvx/play/d012')
      await expect(page.getByRole('heading', { name: /^Workout complete/ })).toBeVisible()
      return
    }
    await dock.getByRole('button', { name: 'Close audio' }).click()
    await page.goto('#/workouts/x3-cvx/play/d012')
    await expect(page.getByRole('button', { name: 'Start with audio' })).toBeVisible()
    await page.getByRole('button', { name: 'Start with audio' }).click()
    await expect(dock).toContainText(/0:0\d \/ 34:38/)

    // started for day 12, it is not day 5's audio
    await page.goto(CVX)
    await expect(page.getByRole('button', { name: 'Start with audio' })).toBeVisible()
    await expect(dock).toBeVisible()
    await page.goto('#/workouts/x3-cvx/play/d012')
    await expect(page.getByText(/^This screen follows the workout audio/)).toBeVisible()
  })

test('Back takes a mistaken Skip back', async ({ page }) => {
  await startP90X3(page)
  await loadCvx(page, 300)
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Start with audio' }).click()
  await expect(page.getByRole('region', { name: 'Workout audio' })).toContainText('/ 5:00')
  await page.getByLabel('Audio position').fill('130')
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Atlas Twist — Right' })).toBeVisible()
  await expect(page.getByText(/· 0 of \d+ moves done/)).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Press Jack' })).toBeVisible()
  await page.getByLabel('Audio position').fill('134')
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible({ timeout: 10_000 })
})

test('the end of the audio is the end of the workout, once', async ({ page }) => {
  await startP90X3(page)
  await loadCvx(page, 2076.5) // the last move ends at 34:37, half a second after the file
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Auto-mark done' }).click()
  await page.getByRole('button', { name: 'Start with audio' }).click()
  const dock = page.getByRole('region', { name: 'Workout audio' })
  await expect(dock).toContainText('/ 34:36')
  await page.getByLabel('Audio position').fill('134')
  await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible({ timeout: 10_000 })
  await page.getByLabel('Audio position').fill('2074')
  await expect(page.getByRole('heading', { name: /^Workout complete/ })).toBeVisible({
    timeout: 10_000,
  })
  await expect(page.getByText(/^Moves done 1 of \d+/)).toBeVisible()
  await page.getByRole('checkbox', { name: 'March and Reach' }).check()
  await expect(page.getByText(/^Moves done 2 of \d+/)).toBeVisible()

  // leaving the summary puts the audio away, and the next visit starts over
  await page.getByRole('link', { name: 'Back to Today' }).click()
  await expect(dock).toHaveCount(0)
  await page.goto(CVX)
  await expect(page.getByRole('button', { name: 'Start with audio' })).toBeVisible()
  await expect.poll(() => savedMoves(page)).toEqual(['march-and-reach', 'press-jack'])
  await page.getByRole('button', { name: 'Start with audio' }).click()
  await expect(dock).toContainText(/0:0\d \/ 34:36/)
  await expect(page.getByText(/· 0 of \d+ moves done/)).toBeVisible()
})

test('hearing a part again takes no saved move back', async ({ page }) => {
  await startP90X3(page)
  await loadCvx(page, 2078)
  await page.goto(CVX)
  const dock = page.getByRole('region', { name: 'Workout audio' })
  for (const from of ['134', '2074']) {
    await page.getByRole('button', { name: 'Start with audio' }).click()
    await expect(dock).toContainText('/ 34:38')
    await page.getByLabel('Audio position').fill(from)
    if (from === '134') {
      await expect(page.getByText(/· 1 of \d+ moves done/)).toBeVisible({ timeout: 10_000 })
      await page.getByLabel('Audio position').fill('2074')
    }
    await expect(page.getByRole('heading', { name: /^Workout complete/ })).toBeFocused({
      timeout: 15_000,
    })
    await expect(page.getByText(/^Moves done 1 of \d+/)).toBeVisible()
    await page.goto('#/today')
    await page.goto(CVX)
  }
})

test('Skip after the last move shows the summary', async ({ page }) => {
  await startP90X3(page)
  await loadCvx(page, 2095)
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Start with audio' }).click()
  await expect(page.getByRole('region', { name: 'Workout audio' })).toContainText('/ 34:55')
  await page.getByLabel('Audio position').fill('2085')
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await expect(page.getByRole('heading', { name: /^Workout complete/ })).toBeVisible()
  await expect(page.getByText(/^Moves done 0 of \d+/)).toBeVisible()
})

test('a workout that is a choice on a rest day can be played on it', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-11T09:00:00Z') }) // day 7: rest or Dynamix
  await page.goto('#/start')
  await page.getByLabel('Start date').fill('2026-01-05')
  await page.getByRole('radio', { name: /^P90X3/ }).click()
  await page.getByRole('button', { name: 'Start program' }).click()
  await page.getByRole('button', { name: '+ Dynamix' }).click()
  await page.getByRole('link', { name: 'Play workout' }).click()
  await expect(page.getByText('Play mode · Week 1')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
})

test('MAX:30: one tap keeps the time on the clock in the video (E52)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-05T09:00:00Z') })
  await page.goto('#/start')
  await page.getByLabel('Start date').fill('2026-01-05')
  await page.getByRole('radio', { name: /^INSANITY MAX:30 8 weeks/ }).click()
  await page.getByRole('button', { name: 'Start program' }).click()
  await page.getByRole('link', { name: 'Play workout' }).click()
  const maxOut = page.getByRole('button', { name: 'I maxed out' })
  await expect(maxOut).toHaveCount(0) // not before the start
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.clock.fastForward(20_000)
  await maxOut.click()
  // the first move starts on the video's own clock at 0:00, the file is 31 s further by then
  await expect(page.getByText(/^Maxed out at 0:2\d$/)).toBeVisible() // the clock also runs by itself
  await page.getByRole('button', { name: 'Undo' }).click() // a double tap changes nothing
  await expect(page.getByText(/^Maxed out at 0:2\d$/)).toBeVisible()
  await page.clock.fastForward(1_500)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('Maxed out at')).toHaveCount(0)
  // the phone slept for two minutes: the timer goes on where the video is
  await page.clock.fastForward(120_000)
  await maxOut.click()
  await expect(page.getByText(/^Maxed out at 2:[2-4]\d$/)).toBeVisible()
  await page
    .getByRole('link', { name: 'Back to Today' })
    .or(page.getByRole('link', { name: 'Exit' }))
    .first()
    .click()
  await expect(page.getByLabel('Max Out seconds').first()).toHaveValue(/^[2-4]\d$/)
})

test('a play run left open for hours is paused where it was, not finished (E52)', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-01-09T09:00:00Z') })
  await startP90X3(page)
  await page.goto(CVX)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.clock.fastForward(61_000)
  await expect(page.getByRole('heading', { name: /^Atlas Twist/ })).toBeVisible()
  await page.clock.fastForward(12 * 3600_000)
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Atlas Twist/ })).toBeVisible()
  expect(await savedMoves(page)).toEqual([])
})
