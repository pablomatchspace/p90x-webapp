// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { emptyState } from '@/lib/shared'
import { useWorkoutSessions } from '@/state/selectors'
import { useStore } from '@/state/store'
import { MaxOutField } from './MaxOutField'

const KEY = 'm30-tabata-power'

function Field() {
  const session = useWorkoutSessions(KEY).get('d002')
  return (
    <>
      <MaxOutField workoutKey={KEY} programDayId="d002" date="2026-01-06" session={session} />
      <output>{session?.maxOut ?? 'none'}</output>
    </>
  )
}
const box = (name: 'minutes' | 'seconds') =>
  screen.getByLabelText<HTMLInputElement>(`Max Out ${name}`)
const stored = () => screen.getByRole('status').textContent

/** key by key into whatever box has the focus, as a keyboard does */
function keys(text: string) {
  for (const key of text) {
    const input = document.activeElement as HTMLInputElement
    const [from, to] = [input.selectionStart ?? 0, input.selectionEnd ?? 0]
    fireEvent.change(input, {
      target: { value: input.value.slice(0, from) + key + input.value.slice(to) },
    })
  }
}

beforeEach(() => {
  useStore.setState((s) => ({ ...s, data: emptyState() }))
})
afterEach(cleanup)

describe('MaxOutField (E52)', () => {
  it.each(['12.30', '12:30', '1230'])('%s typed key by key into the first box is 12:30', (text) => {
    render(<Field />)
    box('minutes').focus()
    keys(text)
    expect(stored()).toBe('750')
    expect([box('minutes').value, box('seconds').value]).toEqual(['12', '30'])
  })

  it('goes from box to box, and a time over an old one replaces it', () => {
    render(<Field />)
    for (const [min, sec] of [
      ['14', '05'],
      ['9', '40'],
    ]) {
      box('minutes').focus()
      keys(min)
      box('seconds').focus()
      keys(sec)
      act(() => box('seconds').blur())
      expect(stored()).toBe(String(Number(min) * 60 + Number(sec)))
    }
  })

  it('a cleared time is gone when the field is left or the page is closed, never half of it', () => {
    for (const leave of [() => act(() => box('seconds').blur()), cleanup]) {
      render(<Field />)
      box('minutes').focus()
      keys('1230')
      fireEvent.change(box('minutes'), { target: { value: '' } })
      expect(stored()).toBe('750') // it may only be retyped
      fireEvent.change(box('seconds'), { target: { value: '' } })
      box('seconds').focus()
      leave()
      cleanup()
      render(<Field />)
      expect(stored()).toBe('none')
      cleanup()
    }
  })

  it('seconds alone are a time as well', () => {
    render(<Field />)
    box('seconds').focus()
    keys('45')
    act(() => box('seconds').blur())
    expect(stored()).toBe('45')
  })
})
