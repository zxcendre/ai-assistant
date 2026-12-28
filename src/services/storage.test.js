import { describe, it, expect, beforeEach } from 'vitest'
import { load, save } from './storage.js'

describe('storage', () => {
  beforeEach(() => localStorage.clear())
  it('возвращает сохранённое', () => {
    save('k', [1])
    expect(load('k', [])).toEqual([1])
  })
  it('даёт fallback на повреждённом JSON', () => {
    localStorage.setItem('k', '{oops')
    expect(load('k', 'x')).toBe('x')
  })
})
