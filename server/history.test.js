// @vitest-environment node
import { it, expect } from 'vitest'
import { recentTurns } from './history.js'

it('берёт последние 20 сообщений, начиная с вопроса, и обрезает длинные', () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', text: `${i}` }))
  const turns = recentTurns([...many, { role: 'user', text: 'я'.repeat(5000) }])
  expect(turns.length).toBeLessThanOrEqual(20)
  expect(turns[0].role).toBe('user')
  expect(turns.at(-1).text).toHaveLength(4000)
})
