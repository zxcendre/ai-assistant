// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'
import { createSearch } from './search.js'

const found = { results: [{ title: 'Запуск', url: 'https://example.com/1', content: 'я'.repeat(2000), published_date: 'Fri, 25 Dec 2026 10:00:00 GMT' }] }

describe('createSearch', () => {
  it('без ключа поиска нет', () => expect(createSearch({ apiKey: '' })).toBeNull())
  it('ключ другого сервиса никуда не отправляет', () => {
    const log = vi.fn()
    expect(createSearch({ apiKey: 'sk-or-чужой', log })).toBeNull()
    expect(log.mock.calls[0][0]).toContain('tvly-')
    expect(log.mock.calls[0][0]).not.toContain('sk-or')
  })
  it('ищет новости за период и отдаёт заголовок, дату и ссылку', async () => {
    const fetch = vi.fn(async () => Response.json(found))
    const out = await createSearch({ apiKey: 'tvly-k', fetch })({ query: 'космос', news: true, period: 'day' })
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ query: 'космос', topic: 'news', time_range: 'day', search_depth: 'basic', max_results: 5 })
    expect(out).toContain('Запуск')
    expect(out).toContain('https://example.com/1')
    expect(out).toContain('25 Dec 2026')
    expect(out.length).toBeLessThan(1200)
  })
  it('игнорирует выдуманный моделью период', async () => {
    const fetch = vi.fn(async () => Response.json(found))
    await createSearch({ apiKey: 'tvly-k', fetch })({ query: 'x', period: 'век' })
    expect(JSON.parse(fetch.mock.calls[0][1].body).time_range).toBeUndefined()
  })
  it('о сбое и пустом результате сообщает модели, а не падает', async () => {
    const log = vi.fn()
    expect(await createSearch({ apiKey: 'tvly-k', log, fetch: async () => new Response('', { status: 432 }) })({ query: 'x' })).toContain('недоступен')
    expect(log).toHaveBeenCalled()
    expect(await createSearch({ apiKey: 'tvly-k', fetch: async () => Response.json({ results: [] }) })({ query: 'x' })).toContain('Ничего не найдено')
    expect(await createSearch({ apiKey: 'tvly-k' })({})).toContain('Пустой запрос')
  })
})
