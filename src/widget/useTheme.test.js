import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTheme } from './useTheme.js'

const system = (dark) => { window.matchMedia = () => ({ matches: dark, addEventListener() {}, removeEventListener() {} }) }

describe('useTheme', () => {
  beforeEach(() => localStorage.clear())
  it('берёт системную тему', () => {
    system(true)
    expect(renderHook(() => useTheme()).result.current.theme).toBe('dark')
  })
  it('запоминает ручной выбор', () => {
    system(true)
    const first = renderHook(() => useTheme())
    act(() => first.result.current.toggle())
    first.unmount()
    expect(renderHook(() => useTheme()).result.current.theme).toBe('light')
  })
})
