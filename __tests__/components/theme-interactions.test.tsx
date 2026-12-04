import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

import { ThemeProvider } from '@/components/theme-provider'
import { ThemeToggle } from '@/components/theme-toggle'

const THEME_MODE_STORAGE_KEY = 'theme-mode'

type FakeMediaQuery = EventTarget & {
  matches: boolean
  addListener: (listener: (mql: FakeMediaQuery) => void) => void
  removeListener: (listener: (mql: FakeMediaQuery) => void) => void
}

function createMediaQuery(initialMatches: boolean): FakeMediaQuery {
  return Object.assign(new EventTarget(), {
    matches: initialMatches,
    addListener: vi.fn(),
    removeListener: vi.fn(),
  })
}

function fireMediaChange(media: FakeMediaQuery) {
  // next-themes 使用旧版 addListener API 注册监听，这里手动触发已注册的回调
  for (const [listener] of (media.addListener as ReturnType<typeof vi.fn>).mock.calls) {
    listener(media)
  }
}

function renderTheme(children: React.ReactNode = <div>content</div>) {
  return render(<ThemeProvider>{children}</ThemeProvider>)
}

afterEach(() => {
  cleanup()
  localStorage.removeItem(THEME_MODE_STORAGE_KEY)
  vi.unstubAllGlobals()
})

it('applies the system theme on mount and follows system changes when no explicit choice is stored', async () => {
  const media = createMediaQuery(true)
  vi.stubGlobal('matchMedia', vi.fn(() => media))

  renderTheme()
  await act(async () => {})
  expect(document.documentElement.classList.contains('dark')).toBe(true)

  media.matches = false
  act(() => {
    fireMediaChange(media)
  })
  expect(document.documentElement.classList.contains('dark')).toBe(false)
})

it('keeps an explicit stored theme regardless of the system theme', async () => {
  const media = createMediaQuery(false)
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  localStorage.setItem(THEME_MODE_STORAGE_KEY, 'dark')

  renderTheme()
  await act(async () => {})
  expect(document.documentElement.classList.contains('dark')).toBe(true)
})

it('applies the picked theme and stores it when selecting from the toggle', async () => {
  const media = createMediaQuery(false)
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  const user = userEvent.setup()

  renderTheme(<ThemeToggle />)
  await act(async () => {})

  await user.click(screen.getByRole('button', { name: '主题模式：自动' }))
  await user.click(screen.getByRole('menuitem', { name: /暗黑/ }))

  expect(document.documentElement.classList.contains('dark')).toBe(true)
  expect(localStorage.getItem(THEME_MODE_STORAGE_KEY)).toBe('dark')
})

it('returns to following the system after picking 自动, even while the system changes', async () => {
  const media = createMediaQuery(true)
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  localStorage.setItem(THEME_MODE_STORAGE_KEY, 'dark')
  const user = userEvent.setup()

  renderTheme(<ThemeToggle />)
  await act(async () => {})
  expect(document.documentElement.classList.contains('dark')).toBe(true)

  await user.click(screen.getByRole('button', { name: '主题模式：暗黑' }))
  await user.click(screen.getByRole('menuitem', { name: /自动/ }))

  expect(localStorage.getItem(THEME_MODE_STORAGE_KEY)).toBe('system')
  expect(document.documentElement.classList.contains('dark')).toBe(true)

  media.matches = false
  act(() => {
    fireMediaChange(media)
  })
  expect(document.documentElement.classList.contains('dark')).toBe(false)
})
