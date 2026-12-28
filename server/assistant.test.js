// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'
import { createAssistant } from './assistant.js'
import { rules } from '../src/mocks/replies.js'
import { collect, sse, streamed } from './testing.js'

const question = [{ role: 'user', text: 'цена' }]
const router = (t) => streamed(sse({ choices: [{ delta: { content: t }, finish_reason: 'stop' }] }))
const gemini = (t) => streamed(sse({ candidates: [{ content: { parts: [{ text: t }] }, finishReason: 'STOP' }] }))
const keys = { OPENROUTER_API_KEY: 'ROUTERKEY', GEMINI_API_KEY: 'GEMINIKEY' }
const site = (routes) => vi.fn((url, init) => routes[url.includes('openrouter') ? 'router' : 'gemini'](init))
const run = (env, options) => collect(createAssistant(env, { log: () => {}, ...options })(question, new AbortController().signal))
const silent = ({ signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('abort'))))

describe('createAssistant', () => {
  it('сначала отвечает OpenRouter, Gemini не трогает', async () => {
    const fetch = site({ router: async () => router('Р'), gemini: async () => gemini('Г') })
    expect(await run(keys, { fetch })).toBe('Р')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('при исчерпанном лимите отвечает Gemini, ключей в логе нет', async () => {
    const log = vi.fn()
    const fetch = site({ router: async () => new Response('ROUTERKEY', { status: 429 }), gemini: async () => gemini('Г') })
    expect(await run(keys, { fetch, log })).toBe('Г')
    expect(log).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(log.mock.calls)).not.toContain('ROUTERKEY')
  })
  it('молчание и пустой ответ OpenRouter тоже переключают на Gemini', async () => {
    expect(await run(keys, { idleMs: 30, fetch: site({ router: silent, gemini: async () => gemini('Г') }) })).toBe('Г')
    expect(await run(keys, { fetch: site({ router: async () => router(''), gemini: async () => gemini('Г') }) })).toBe('Г')
  })
  it('начатый ответ не подменяет чужим', async () => {
    const cut = async () => streamed(sse({ choices: [{ delta: { content: 'нач' } }] }))
    const fetch = site({ router: cut, gemini: async () => gemini('Г') })
    await expect(run(keys, { fetch })).rejects.toMatchObject({ code: 'unavailable' })
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('работает с одним ключом, без ключей даёт no_key', async () => {
    const fetch = site({ router: async () => router('Р'), gemini: async () => gemini('Г') })
    expect(await run({ GEMINI_API_KEY: 'k' }, { fetch })).toBe('Г')
    await expect(run({}, { fetch })).rejects.toMatchObject({ code: 'no_key' })
  })
  it('инструкция знает дату и наличие поиска', async () => {
    const fetch = vi.fn(async () => router('ок'))
    const system = (i) => JSON.parse(fetch.mock.calls[i][1].body).messages[0].content
    await run({ OPENROUTER_API_KEY: 'k' }, { fetch })
    await run({ OPENROUTER_API_KEY: 'k', TAVILY_API_KEY: 'tvly-t' }, { fetch })
    expect(system(0)).toContain(String(new Date().getFullYear()))
    expect(system(0)).not.toContain('web_search')
    expect(system(1)).toContain('web_search')
  })
  it('мок-режим отвечает заготовкой', async () => {
    expect(await run({ ASSISTANT_MOCK: '1' })).toBe(rules.price.answer)
  })
})
