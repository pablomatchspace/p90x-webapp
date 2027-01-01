import { expect, test, type Page } from '@playwright/test'

/**
 * E48 — workout audio inside the app: load files once, play them from the
 * workout, keep playing on other screens, resume after a reload, offline.
 */

/** A minute of a quiet tone as a WAV file — real audio the browser can decode. */
function wav(seconds = 60): Buffer {
  const rate = 8000
  const samples = Buffer.alloc(rate * seconds)
  for (let i = 0; i < samples.length; i++) samples[i] = 128 + Math.round(8 * Math.sin(i / 4))
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + samples.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(1, 22)
  head.writeUInt32LE(rate, 24)
  head.writeUInt32LE(rate, 28)
  head.writeUInt16LE(1, 32)
  head.writeUInt16LE(8, 34)
  head.write('data', 36)
  head.writeUInt32LE(samples.length, 40)
  return Buffer.concat([head, samples])
}

const file = (name: string, buffer = wav()) => ({ name, mimeType: 'audio/wav', buffer })

async function startLiift4(page: Page) {
  await page.goto('#/start')
  await page.getByRole('radio', { name: /LIIFT4/ }).click()
  await page.getByRole('button', { name: 'Start program' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
}

async function load(page: Page, files: ReturnType<typeof file>[]) {
  await page.goto('#/more/settings')
  await page.getByLabel('Workout audio files').setInputFiles(files)
}

const dock = (page: Page) => page.getByRole('region', { name: 'Workout audio' })

test('load files once, play a workout, and keep listening on every screen', async ({ page }) => {
  await startLiift4(page)
  await load(page, [
    file('W1D1 Chest-Triceps - 50-50.wav'),
    file('W1D2 Back-Biceps - Circuit.wav'),
    file('holiday.wav'),
  ])
  await expect(page.getByText('Audio ready for 2 workouts.')).toBeVisible()
  await expect(page.getByText('No workout with this name: holiday.wav')).toBeVisible()

  await page.goto('#/today')
  await expect(dock(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Play W1D1 Chest/Triceps: 50/50 audio' }).click()
  await expect(dock(page)).toContainText('W1D1 Chest/Triceps: 50/50')
  await expect(dock(page)).toContainText('/ 1:00')
  await expect(dock(page)).toContainText(/0:0[1-9] \//)

  await dock(page).getByRole('button', { name: 'Close audio' }).click()
  await page.getByRole('link', { name: 'Log in focus mode' }).first().click()
  await page.getByRole('button', { name: 'Play W1D1 Chest/Triceps: 50/50 audio' }).click()
  await expect(dock(page)).toContainText(/0:0[1-9] \//)

  // still there, and still playing, on another screen
  await page.goto('#/schedule')
  await expect(dock(page).getByRole('button', { name: 'Pause audio' })).toBeVisible()
  await dock(page).getByRole('button', { name: 'Forward 15 seconds' }).click()
  await expect(dock(page)).toContainText(/0:(1[5-9]|2\d) \//)
  await dock(page).getByRole('button', { name: 'Pause audio' }).click()
  await dock(page).getByLabel('Audio position').fill('40')
  await expect(dock(page)).toContainText('0:40 / 1:00')
  await dock(page).getByRole('button', { name: 'Back 15 seconds' }).click()
  await expect(dock(page)).toContainText('0:25 / 1:00')

  await dock(page).getByRole('button', { name: 'Close audio' }).click()
  await expect(dock(page)).toHaveCount(0)
})

test('files stay after a reload, and the audio goes on where it was', async ({ page }) => {
  await startLiift4(page)
  await load(page, [file('W1D1 Chest-Triceps - 50-50.wav', wav(120))])
  await page.goto('#/today')
  await page.getByRole('button', { name: /^Play W1D1 .* audio$/ }).click()
  await expect(dock(page)).toContainText('/ 2:00')
  await dock(page).getByLabel('Audio position').fill('30')
  await expect(dock(page)).toContainText(/0:3[1-9] \//)
  await page.waitForTimeout(600) // the document is saved 300 ms after the last change

  await page.reload()
  await page.getByRole('button', { name: /^Play W1D1 .* audio$/ }).click()
  await expect(dock(page)).toContainText(/0:3\d \//)
})

test('stored audio takes the place of the audio link; removing it brings the link back', async ({
  page,
}) => {
  await startLiift4(page)
  await page.goto('#/more/settings')
  const link = page.getByLabel('W1D1 Chest/Triceps: 50/50 audio link')
  await link.fill('https://media.example/w1d1.mp3')
  await link.blur()
  await load(page, [file('W1D1 Chest-Triceps - 50-50.wav')])
  await expect(page.getByText('Audio ready for 1 workout.')).toBeVisible()

  await page.goto('#/today')
  const external = page.getByRole('link', { name: /audio in a new tab$/ })
  await expect(page.getByRole('button', { name: /^Play W1D1/ })).toBeVisible()
  await expect(external).toHaveCount(0)

  await page.goto('#/more/settings')
  // the one-time offline notice sits over the list on a phone
  await page.getByRole('button', { name: 'OK', exact: true }).click()
  await page.getByRole('button', { name: 'Remove audio of W1D1 Chest/Triceps: 50/50' }).click()
  await page.goto('#/today')
  await expect(external).toBeVisible()
  await expect(page.getByRole('button', { name: /^Play W1D1/ })).toHaveCount(0)
})

test('a file the browser cannot play says so', async ({ page }) => {
  await startLiift4(page)
  await load(page, [file('W1D1 Chest-Triceps - 50-50.mp3', Buffer.from('this is not audio'))])
  const link = page.getByLabel('W1D1 Chest/Triceps: 50/50 audio link')
  await link.fill('https://media.example/w1d1.mp3')
  await link.blur()
  await page.goto('#/today')
  const external = page.getByRole('link', { name: /audio in a new tab$/ })
  await expect(external).toHaveCount(0)
  await page.getByRole('button', { name: /^Play W1D1/ }).click()
  await expect(dock(page).getByRole('alert')).toContainText('this file cannot be played')
  await expect(external).toBeVisible() // the link still works

  // loading a good file repairs it, without closing the player first
  await load(page, [file('W1D1 Chest-Triceps - 50-50.wav')])
  await expect(page.getByText('Audio ready for 1 workout.')).toBeVisible()
  await expect(dock(page)).toHaveCount(0)
  await page.goto('#/today')
  await page.getByRole('button', { name: /^Play W1D1/ }).click()
  await expect(dock(page)).toContainText(/0:0[1-9] \//)
})

test('switching the player off stops it', async ({ page }) => {
  await startLiift4(page)
  await load(page, [file('W1D1 Chest-Triceps - 50-50.wav')])
  await expect(page.getByText('Audio ready for 1 workout.')).toBeVisible()
  await page.goto('#/today')
  await page.getByRole('button', { name: /^Play W1D1/ }).click()
  await expect(dock(page)).toContainText(/0:0[1-9] \//)
  await page.goto('#/more/features')
  await page.getByRole('switch', { name: 'Workout audio player', exact: true }).click()
  await expect(dock(page)).toHaveCount(0)
  await page.goto('#/today')
  await expect(page.getByRole('button', { name: /^Play W1D1/ })).toHaveCount(0)
  await page.goto('#/more/settings')
  await expect(page.getByRole('heading', { name: 'Workout audio' })).toHaveCount(0)
})

test('an audio goes on in its last minute, and starts over after its end', async ({ page }) => {
  await startLiift4(page)
  await load(page, [file('W1D1 Chest-Triceps - 50-50.wav', wav(120))])
  await page.goto('#/today')
  const play = page.getByRole('button', { name: /^Play W1D1/ })
  await play.click()
  await expect(dock(page)).toContainText('/ 2:00')
  await dock(page).getByLabel('Audio position').fill('110')
  await expect(dock(page)).toContainText(/1:5[1-9] \//)
  await dock(page).getByRole('button', { name: 'Close audio' }).click()
  await play.click()
  await expect(dock(page)).toContainText(/1:5\d \/ 2:00/)

  await dock(page).getByLabel('Audio position').fill('118')
  await expect(dock(page).getByRole('button', { name: 'Play audio' })).toBeVisible()
  await expect(dock(page)).toContainText('2:00 / 2:00')
  await dock(page).getByRole('button', { name: 'Close audio' }).click()
  await play.click()
  await expect(dock(page)).toContainText(/0:0\d \/ 2:00/)
})

test('files of other programs are removed only after a second tap', async ({ page }) => {
  await startLiift4(page)
  await load(page, [file('CVX.wav', wav(2)), file('W1D1 Chest-Triceps - 50-50.wav', wav(2))])
  await expect(page.getByText(/^1 file of programs other than LIIFT4/)).toBeVisible()
  await page.getByRole('button', { name: 'Remove these' }).click()
  await page.getByRole('button', { name: 'Keep' }).click()
  await expect(page.getByText(/^1 file of programs other than LIIFT4/)).toBeVisible()
  await page.getByRole('button', { name: 'Remove these' }).click()
  await page.getByRole('button', { name: 'Yes, remove 1 file' }).click()
  await expect(page.getByText(/of programs other than LIIFT4/)).toHaveCount(0)
  await expect(page.getByText(/^1 file ·/)).toBeVisible()
})

test('the guided play screen offers stored audio, also without any link', async ({ page }) => {
  await page.goto('#/start')
  await page.getByRole('radio', { name: /P90X Classic/ }).click()
  await page.getByRole('button', { name: 'Start program' }).click()
  await load(page, [file('Plyometrics.wav')])
  await expect(page.getByText('Audio ready for 1 workout.')).toBeVisible()
  await page.goto('#/workouts/plyometrics/play/d002')
  await page.getByRole('button', { name: 'Play Plyometrics audio' }).click()
  await expect(dock(page)).toContainText(/0:0[1-9] \//)

  // this timeline has no video times: the timer runs next to the audio
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.getByRole('timer', { name: 'Segment time remaining' })).toBeVisible()
  await expect(dock(page).getByRole('button', { name: 'Pause audio' })).toBeVisible()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(dock(page).getByRole('button', { name: 'Pause audio' })).toBeVisible()
})
