import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Card, Page } from '@/components/Page'
import { applyUpdate, checkForUpdate, type UpdateCheck } from '@/components/swBridge'
import { formatAppVersion } from '@/lib/shared'

/**
 * Help / About (US-074). The abbreviations legend is transcribed from the
 * workbook's INSTRUCTIONS sheet; the audio guide covers E26 cues and E30
 * voice entry; the privacy note states the app's local-only data stance
 * (decision D3); and the About block shows the build version and links to
 * the source.
 */

const REPO = 'https://github.com/pablomatchspace/p90x-webapp'

const UPDATE_MESSAGES: Record<UpdateCheck | 'checking' | 'installing', string> = {
  checking: 'Checking for a newer version…',
  installing: 'New version found — installing and reloading…',
  'update-ready': 'New version found — installing and reloading…',
  'up-to-date': 'You’re on the latest version.',
  offline: 'You’re offline — connect to the internet to check.',
  unavailable: 'Updates are only available in the installed or deployed app.',
  error: 'Couldn’t check for updates — try again in a moment.',
}

/** E39: ask for the newest build and, if there is one, install it and reload. */
function CheckForUpdates() {
  const [status, setStatus] = useState<UpdateCheck | 'checking' | 'installing' | null>(null)
  const busy = status === 'checking' || status === 'installing'

  const run = async () => {
    setStatus('checking')
    const result = await checkForUpdate()
    if (result !== 'update-ready') {
      setStatus(result)
      return
    }
    setStatus('installing')
    applyUpdate() // reloads into the new version
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => void run()}
        disabled={busy}
        className="flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
      >
        <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} aria-hidden />
        Check for updates
      </button>
      <span role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
        {status === null ? '' : UPDATE_MESSAGES[status]}
      </span>
    </div>
  )
}

/** Verbatim from INSTRUCTIONS!A9–A14. */
const ABBREVIATIONS: [string, string][] = [
  ['R1 / R2', 'Reps — first repeat / second repeat'],
  ['W1 / W2', 'Weight — first repeat / second repeat'],
  ['NC / C', 'Pull-ups — no chair / chair-assisted'],
  ['N / K', 'Push-ups — normal / on knees'],
  ['RA / LA', 'Right arm / left arm'],
  ['RL / LL', 'Right leg / left leg'],
]

/** What the E30 mic understands — mirrors the voiceEntry grammar. */
const VOICE_PHRASES: [string, string][] = [
  ['“reps 22, knee 8”', 'fills the named fields — trailing works too (“22 reps, 8 knee”)'],
  ['“twenty-two” · “12.5”', 'bare numbers fill the card’s fields in order, first empty one first'],
  ['“round 2 reps 20”', 'targets a round when the card shows more than one'],
  ['“next” · “previous”', 'moves between exercises (while the timer runs, “next” skips the phase)'],
  ['“finish workout”', 'completes the session — same as the Finish button'],
]

export function HelpPage() {
  return (
    <Page title="Help &amp; About" subtitle="Abbreviations, privacy and version">
      <Card>
        <h2 className="text-base font-semibold">Abbreviations</h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          The shorthand used on the logging screens, from the workbook&rsquo;s legend.
        </p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {ABBREVIATIONS.map(([term, meaning]) => (
            <div key={term} className="contents">
              <dt className="font-mono font-semibold text-zinc-700 dark:text-zinc-200">{term}</dt>
              <dd className="text-zinc-600 dark:text-zinc-300">{meaning}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <h2 className="text-base font-semibold">Audio &amp; voice</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          <span className="font-medium">Hearing the workout:</span> during play and focus playback,
          rest starts with a lower two-tone beep so it sounds different from work, and with{' '}
          <span className="font-medium">Voice cues</span> on (the toggle on the play and focus
          screens) each exercise is announced right after the beep. Beeps are scheduled ahead, so
          they keep sounding if the screen turns off; spoken cues need the screen on. On iPhone, the
          silent switch mutes the beeps.
        </p>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          <span className="font-medium">Your own audio files:</span> load them in Settings → Workout
          audio. They play inside the app on every screen, offline and with the screen off. When
          play follows the workout&rsquo;s audio, the app adds no beeps or voice of its own.
        </p>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          <span className="font-medium">Speaking your reps:</span> in focus mode, tap{' '}
          <span className="font-medium">Voice entry</span> and say one phrase (English recognition):
        </p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {VOICE_PHRASES.map(([phrase, meaning]) => (
            <div key={phrase} className="contents">
              <dt className="font-medium text-zinc-700 dark:text-zinc-200">{phrase}</dt>
              <dd className="text-zinc-600 dark:text-zinc-300">{meaning}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">
          Turn on <span className="font-medium">Hands-free</span> next to the mic and it re-arms
          after every phrase (and after each spoken cue) until you switch it off or leave the screen
          — starting always takes a tap, so nothing listens on page load. The mic asks for browser
          permission the first time, and the button only appears in browsers with speech recognition
          (Chrome, Edge, Safari). Your browser&rsquo;s own speech engine turns audio into text — it
          may use an online service for that — but the app itself never records anything and stores
          only the numbers you log.
        </p>
      </Card>

      <Card>
        <h2 className="text-base font-semibold">Your data stays here</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          Everything you enter lives on this device — in your browser&rsquo;s local storage and in
          the backup files you export. There is no account and no analytics, and nothing is uploaded
          anywhere. Because a browser can clear local storage on its own, back up regularly with{' '}
          <span className="font-medium">Data → Export</span> and keep the file somewhere safe.
        </p>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          The one exception is <span className="font-medium">Cloud sync</span>, which is off unless
          you turn it on. It uploads to a backend <em>you</em> run, and encrypts everything on this
          device first with a passphrase only you know — the server stores data it cannot read.
        </p>
      </Card>

      <Card>
        <h2 className="text-base font-semibold">About</h2>
        <dl className="mt-2 space-y-1 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-zinc-500 dark:text-zinc-400">App</dt>
            <dd className="font-medium">PowerTracker</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-zinc-500 dark:text-zinc-400">Version</dt>
            <dd className="font-medium tabular-nums">{formatAppVersion(__APP_VERSION__)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-zinc-500 dark:text-zinc-400">Source</dt>
            <dd>
              <a
                href={REPO}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-red-600 hover:underline"
              >
                GitHub repository
              </a>
            </dd>
          </div>
        </dl>
        <CheckForUpdates />
        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
          P90X scores, its schedule and the body-fat calculators reproduce the P90Xcel workbook
          (v2.05). P90X®, INSANITY® and the other program names belong to Beachbody / BODi;
          PowerTracker is an independent personal tracker.
        </p>
      </Card>
    </Page>
  )
}
