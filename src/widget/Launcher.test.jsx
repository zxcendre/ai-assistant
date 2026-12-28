import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, act, cleanup, fireEvent } from '@testing-library/react'
import { Launcher } from './Launcher.jsx'
import { ChatWidget } from './ChatWidget.jsx'

const wave = (c) => c.querySelector('.chat-ripples')?.dataset.wave

describe('пульсация кнопки', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers() })
  afterEach(() => { cleanup(); vi.useRealTimers() })

  it('первая рябь сразу при появлении', () => {
    const { container } = render(<Launcher pulse badge={0} teaser={false} onOpen={() => {}} onDismiss={() => {}} />)
    expect(wave(container)).toBe('1')
  })

  it('новая рябь каждые 5 секунд', () => {
    const { container } = render(<Launcher pulse badge={0} teaser={false} onOpen={() => {}} onDismiss={() => {}} />)
    act(() => vi.advanceTimersByTime(4900))
    expect(wave(container)).toBe('1')
    act(() => vi.advanceTimersByTime(100))
    expect(wave(container)).toBe('2')
    act(() => vi.advanceTimersByTime(10000))
    expect(wave(container)).toBe('4')
  })

  it('без pulse ряби нет', () => {
    const { container } = render(<Launcher pulse={false} badge={0} teaser={false} onOpen={() => {}} onDismiss={() => {}} />)
    act(() => vi.advanceTimersByTime(20000))
    expect(wave(container)).toBeUndefined()
  })

  it('после первого нажатия пульсация прекращается навсегда', () => {
    const first = render(<ChatWidget />)
    expect(wave(first.container)).toBe('1')
    fireEvent.click(first.getByLabelText('Открыть чат'))
    expect(localStorage.getItem('ai-chat-engaged')).toBe('true')
    fireEvent.click(first.getByLabelText('Свернуть чат'))
    act(() => vi.advanceTimersByTime(20000))
    expect(wave(first.container)).toBeUndefined()
    first.unmount()
    const second = render(<ChatWidget />)
    expect(wave(second.container)).toBeUndefined()
  })
})
