import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { SnowCanvas } from './SnowCanvas.jsx'

afterEach(cleanup)

describe('SnowCanvas', () => {
  it('рисует декоративный canvas и не падает без поддержки 2D-контекста', () => {
    const { container } = render(<SnowCanvas />)
    const canvas = container.querySelector('canvas')
    expect(canvas).not.toBeNull()
    expect(canvas.getAttribute('aria-hidden')).toBe('true')
  })
})
