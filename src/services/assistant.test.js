import { describe, it, expect, vi, afterEach } from 'vitest'
import { findReply, defaultReply, rules } from '../mocks/replies.js'
import { workshop } from '../mocks/shop.js'
import { getReply } from './assistant.js'

describe('findReply', () => {
  it('на посторонний вопрос даёт номер автомастерской', () => {
    expect(findReply('Какая завтра погода?')).toContain(workshop.phone)
  })
  it('узнаёт товар по началу слова, а не по куску другого', () => {
    expect(findReply('Нужны зимние шины')).toBe(rules.tires.answer)
    expect(findReply('Помой мне машину')).toBe(defaultReply)
  })
  it('находит ответ по ключевому слову без учёта регистра', () => {
    expect(findReply('Сколько СТОИТ?')).toBe(rules.price.answer)
  })
  it('даёт ответ по умолчанию', () => {
    expect(findReply('абракадабра')).toBe(defaultReply)
  })
})

describe('getReply', () => {
  afterEach(() => vi.unstubAllGlobals())
  const answer = (raw, status = 200) => {
    const bytes = new TextEncoder().encode(raw)
    const body = new ReadableStream({
      start(c) {
        for (let i = 0; i < bytes.length; i += 5) c.enqueue(bytes.slice(i, i + 5))
        c.close()
      },
    })
    const fetch = vi.fn(async () => new Response(body, { status }))
    vi.stubGlobal('fetch', fetch)
    return fetch
  }
  const question = [{ role: 'user', text: 'Привет' }]

  it('отдаёт текст по частям', async () => {
    const fetch = answer('{"text":"Да"}\n{"text":"!"}\n{"done":true}\n')
    const parts = []
    await getReply(question, { onText: (t) => parts.push(t) })
    expect(parts).toEqual(['Да', '!'])
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ messages: question })
  })
  it('передаёт код ошибки сервера', async () => {
    answer('{"error":"rate_limit"}\n')
    await expect(getReply(question, { onText() {} })).rejects.toMatchObject({ code: 'rate_limit' })
  })
  it('обрыв потока считает ошибкой', async () => {
    answer('{"text":"Да"}\n')
    await expect(getReply(question, { onText() {} })).rejects.toMatchObject({ code: 'unavailable' })
  })
  it('неуспешный HTTP-статус считает ошибкой', async () => {
    answer('', 404)
    await expect(getReply(question, { onText() {} })).rejects.toMatchObject({ code: 'unavailable' })
  })
})
