// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'
import { streamGemini, toContents } from './gemini.js'
import { collect, sse, streamed } from './testing.js'

const u = (text) => ({ role: 'user', text })
const a = (text) => ({ role: 'assistant', text })
const chunk = (parts, finishReason) => ({ candidates: [{ content: { role: 'model', parts }, finishReason }] })
const run = (fetch, extra = {}) =>
  collect(streamGemini({ messages: [u('вопрос')], system: 'Инструкция', apiKey: 'test-key', model: 'm', fetch, ...extra }))

describe('toContents', () => {
  it('переводит роли, склеивает соседние и отбрасывает начальные ответы модели', () => {
    expect(toContents([a('привет'), u('раз'), u('два'), a('ответ'), u('три')])).toEqual([
      { role: 'user', parts: [{ text: 'раз\n\nдва' }] },
      { role: 'model', parts: [{ text: 'ответ' }] },
      { role: 'user', parts: [{ text: 'три' }] },
    ])
  })
})

describe('streamGemini', () => {
  it('собирает текст, даже если событие и буква разорваны', async () => {
    const raw = sse(chunk([{ text: 'При' }]), chunk([{ text: 'вет' }], 'STOP'))
    expect(await run(async () => streamed(raw, 3))).toBe('Привет')
  })
  it('передаёт ключ только заголовком', async () => {
    const fetch = vi.fn(async () => streamed(sse(chunk([{ text: 'ок' }], 'STOP'))))
    await run(fetch)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toContain('/models/m:streamGenerateContent?alt=sse')
    expect(url).not.toContain('test-key')
    expect(init.headers['x-goog-api-key']).toBe('test-key')
    expect(JSON.parse(init.body).tools).toBeUndefined()
  })
  it.each([[429, 'rate_limit'], [400, 'rejected'], [403, 'rejected'], [503, 'unavailable']])('код %i → %s', async (status, code) => {
    await expect(run(async () => new Response('{}', { status }))).rejects.toMatchObject({ code })
  })
  it('блокировка вопроса и ответа даёт blocked', async () => {
    await expect(run(async () => streamed(sse({ promptFeedback: { blockReason: 'SAFETY' } })))).rejects.toMatchObject({ code: 'blocked' })
    await expect(run(async () => streamed(sse(chunk([{ text: 'а' }], 'SAFETY'))))).rejects.toMatchObject({ code: 'blocked' })
  })
  it('обрыв и сбой сети дают unavailable', async () => {
    await expect(run(async () => streamed(sse(chunk([{ text: 'а' }]))))).rejects.toMatchObject({ code: 'unavailable' })
    await expect(run(async () => { throw new TypeError('x') })).rejects.toMatchObject({ code: 'unavailable' })
  })
  it('ищет в интернете и возвращает модели её же части с подписью', async () => {
    const call = { functionCall: { name: 'web_search', args: { query: 'новости' } }, thoughtSignature: 'sig' }
    const fetch = vi.fn()
      .mockResolvedValueOnce(streamed(sse(chunk([call], 'STOP'))))
      .mockResolvedValueOnce(streamed(sse(chunk([{ text: 'Вот новости' }], 'STOP'))))
    const search = vi.fn(async () => 'РЕЗУЛЬТАТ')
    expect(await run(fetch, { search })).toBe('Вот новости')
    expect(search).toHaveBeenCalledWith({ query: 'новости' })
    const { contents } = JSON.parse(fetch.mock.calls[1][1].body)
    expect(contents.at(-2)).toEqual({ role: 'model', parts: [call] })
    expect(contents.at(-1).parts[0].functionResponse).toMatchObject({ name: 'web_search', response: { result: 'РЕЗУЛЬТАТ' } })
  })
})
