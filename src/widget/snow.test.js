import { describe, it, expect } from 'vitest'
import { createSnow, step, COLS, CAP } from './snow.js'

// Детерминированный генератор, чтобы тесты не зависели от случая.
const seeded = (seed = 1) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
const total = (s) => s.heights.reduce((a, b) => a + b, 0)
const run = (s, seconds) => { for (let i = 0; i < seconds * 20; i++) step(s, 0.05) }

describe('snow', () => {
  it('снежинки падают вниз', () => {
    const s = createSnow({ w: 300, h: 400, count: 10, rand: seeded() })
    s.flakes.forEach((f) => { f.y = 100 })
    const before = s.flakes.map((f) => f.y)
    step(s, 0.1)
    expect(s.flakes.every((f, i) => f.y > before[i])).toBe(true)
  })

  it('количество снежинок не меняется', () => {
    const s = createSnow({ w: 300, h: 400, count: 25, rand: seeded() })
    run(s, 60)
    expect(s.flakes).toHaveLength(25)
  })

  it('сугробы растут со временем', () => {
    const s = createSnow({ w: 300, h: 400, count: 40, rand: seeded() })
    expect(total(s)).toBe(0)
    run(s, 30)
    const early = total(s)
    expect(early).toBeGreaterThan(0)
    run(s, 60)
    expect(total(s)).toBeGreaterThan(early)
  })

  it('сугробы не выше предела', () => {
    const s = createSnow({ w: 300, h: 400, count: 80, rand: seeded(), growth: 0.2 })
    run(s, 120)
    expect(Math.max(...s.heights)).toBeLessThanOrEqual(CAP + 1e-9)
  })

  it('севшая снежинка появляется заново над верхним краем', () => {
    const s = createSnow({ w: 300, h: 400, count: 1, rand: seeded() })
    s.flakes[0].y = 399
    step(s, 0.5)
    expect(s.flakes[0].y).toBeLessThan(0)
    expect(total(s)).toBeGreaterThan(0)
  })

  it('сохранённые сугробы возвращаются при новом создании', () => {
    const s = createSnow({ w: 300, h: 400, count: 40, rand: seeded() })
    run(s, 30)
    const again = createSnow({ w: 500, h: 300, count: 10, heights: s.heights })
    expect(Array.from(again.heights)).toEqual(Array.from(s.heights))
    expect(again.heights).toHaveLength(COLS)
  })

  it('игнорирует повреждённые сохранённые сугробы', () => {
    const s = createSnow({ w: 300, h: 400, count: 5, heights: [1, 2, 3] })
    expect(s.heights).toHaveLength(COLS)
    expect(total(s)).toBe(0)
  })
})
