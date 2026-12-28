// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { buildPersona } from './persona.js'
import { searchTool } from './search.js'
import { products, workshop } from '../src/mocks/shop.js'
import { redirectReply } from '../src/mocks/replies.js'

describe('buildPersona', () => {
  const persona = buildPersona({ search: true })

  it('ограничивает темы автотоварами и даёт готовый ответ с номером мастерской', () => {
    expect(persona).toContain('только на вопросы о товарах для автомобилей')
    expect(persona).toContain(redirectReply)
    expect(redirectReply).toContain(workshop.phone)
    expect(persona).not.toContain('любые вопросы')
  })
  it('знает весь каталог с ценами', () => {
    for (const p of products) {
      expect(persona).toContain(p.name)
      expect(persona).toContain(p.price)
    }
  })
  it('поиск предлагается только для автотоваров', () => {
    expect(persona).toContain('Для посторонних вопросов не ищи')
    expect(searchTool.description).toContain('автотовар')
    expect(searchTool.description).not.toMatch(/погод|курс/)
  })
})
