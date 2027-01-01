import { expect, test, type Page } from '@playwright/test'

/**
 * E49 — guided play for library workouts: the moves of the video on the app's
 * own timer, or following the workout's audio when it is on this device.
 */
function wav(seconds: number): Buffer {
  const rate = 8000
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

  // a fresh start counts from zero again
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.getByRole('button', { name: 'Start with audio' }).click()
  await expect(page.getByText(/· 0 of \d+ moves done/)).toBeVisible()
})
