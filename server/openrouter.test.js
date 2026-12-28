// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'
import { freeModels, streamOpenRouter } from './openrouter.js'
import { collect, sse, streamed } from './testing.js'

const text = (content, finish_reason = null) => ({ choices: [{ delta: { content }, finish_reason }] })
const tool = (delta, finish_reason = null) => ({ choices: [{ delta: { tool_calls: [{ index: 0, ...delta }] }, finish_reason }] })
const toolCall = () => streamed(sse(
  tool({ id: 'c1', type: 'function', function: { name: 'web_search', arguments: '{"que' } }),
  tool({ function: { arguments: 'ry":"новости"}' } }),
  { choices: [{ delta: {}, finish_reason: 'tool_calls' }] },
  '[DONE]',
))
const run = (fetch, extra = {}) =>
  collect(streamOpenRouter({ messages: [{ role: 'user', text: 'вопрос' }], system: 'Инструкция', apiKey: 'test-key', models: ['a:free', 'b:free'], fetch, ...extra }))
const body = (fetch, i = 0) => JSON.parse(fetch.mock.calls[i][1].body)

describe('freeModels', () => {
  it('оставляет только бесплатные, чтобы не списались деньги', () => {
    expect(freeModels('a/x:free, b/paid , openrouter/free')).toEqual(['a/x:free', 'openrouter/free'])
  })
})

describe('streamOpenRouter', () => {
  it('собирает текст, пропуская комментарии и рассуждения', async () => {
    const raw = ': OPENROUTER PROCESSING\n\n' + sse({ choices: [{ delta: { reasoning: 'думаю' } }] }, text('При'), text('вет', 'stop'), '[DONE]')
    const fetch = vi.fn(async () => streamed(raw, 3))
    expect(await run(fetch)).toBe('Привет')
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer test-key')
    expect(body(fetch)).toMatchObject({ models: ['a:free', 'b:free'], stream: true })
    expect(body(fetch).messages).toEqual([{ role: 'system', content: 'Инструкция' }, { role: 'user', content: 'вопрос' }])
    expect(body(fetch).tools).toBeUndefined()
  })
  it.each([[429, 'rate_limit'], [401, 'rejected'], [402, 'rejected'], [503, 'unavailable']])('код %i → %s', async (status, code) => {
    await expect(run(async () => new Response('{}', { status }))).rejects.toMatchObject({ code })
  })
  it('ошибка внутри потока', async () => {
    const raw = sse({ error: { code: 429, message: 'limit' }, choices: [{ delta: {}, finish_reason: 'error' }] })
    await expect(run(async () => streamed(raw))).rejects.toMatchObject({ code: 'rate_limit' })
  })
  it('обрыв потока', async () => {
    await expect(run(async () => streamed(sse(text('а'))))).rejects.toMatchObject({ code: 'unavailable' })
  })
  it('собирает вызов поиска из кусков и отдаёт модели результат', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(toolCall()).mockResolvedValueOnce(streamed(sse(text('Вот новости', 'stop'))))
    const search = vi.fn(async () => 'РЕЗУЛЬТАТ')
    expect(await run(fetch, { search })).toBe('Вот новости')
    expect(search).toHaveBeenCalledWith({ query: 'новости' })
    expect(body(fetch).tools[0].function.name).toBe('web_search')
    expect(body(fetch, 1).messages.at(-1)).toEqual({ role: 'tool', tool_call_id: 'c1', content: 'РЕЗУЛЬТАТ' })
  })
  it('после двух поисков заставляет ответить', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(toolCall()).mockResolvedValueOnce(toolCall())
      .mockResolvedValueOnce(streamed(sse(text('Итог', 'stop'))))
    expect(await run(fetch, { search: async () => 'р' })).toBe('Итог')
    expect(body(fetch, 1).tool_choice).toBe('auto')
    expect(body(fetch, 2).tool_choice).toBe('none')
  })
})
