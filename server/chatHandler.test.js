// @vitest-environment node
import http from 'node:http'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { createChatHandler } from './chatHandler.js'
import { AssistantError } from './errors.js'

let server
afterEach(() => new Promise((r) => { server.closeAllConnections(); server.close(r) }))

const start = async (reply, options) => {
  server = http.createServer(createChatHandler({ reply, ...options }))
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return `http://127.0.0.1:${server.address().port}`
}
const ask = (url, body = { messages: [{ role: 'user', text: 'цена' }] }, init = {}) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...init })
const lines = async (res) => (await res.text()).trim().split('\n').map((l) => JSON.parse(l))
async function* ok() { yield 'Ответ' }

describe('chatHandler', () => {
  it('передаёт текст и завершает done', async () => {
    expect(await lines(await ask(await start(ok)))).toEqual([{ text: 'Ответ' }, { done: true }])
  })
  it('передаёт код ошибки, но не подробности', async () => {
    const url = await start(async function* () { yield 'а'; throw new AssistantError('rejected', 'секрет') })
    expect(await lines(await ask(url))).toEqual([{ text: 'а' }, { error: 'rejected' }])
  })
  it('отклоняет неподходящие запросы', async () => {
    const url = await start(ok)
    expect((await fetch(url)).status).toBe(405)
    expect((await ask(url, {}, { headers: { 'Content-Type': 'text/plain' } })).status).toBe(415)
    expect((await ask(url, {}, { body: '{oops' })).status).toBe(400)
    expect((await ask(url, { messages: [] })).status).toBe(400)
    expect((await ask(url, { messages: [{ role: 'assistant', text: 'я' }] })).status).toBe(400)
    expect((await ask(url, { messages: [{ role: 'user', text: 'x'.repeat(300000) }] })).status).toBe(413)
  })
  it('ограничивает 10 запросами в минуту', async () => {
    const url = await start(ok)
    for (let i = 0; i < 10; i++) await lines(await ask(url))
    expect(await lines(await ask(url))).toEqual([{ error: 'rate_limit' }])
  })
  it('за прокси считает лимит отдельно для каждого посетителя', async () => {
    const url = await start(ok, { getIp: (req) => req.headers['x-real-ip'] })
    const from = (ip) => ask(url, undefined, { headers: { 'Content-Type': 'application/json', 'x-real-ip': ip } }).then(lines)
    for (let i = 0; i < 10; i++) await from('1.1.1.1')
    expect(await from('1.1.1.1')).toEqual([{ error: 'rate_limit' }])
    expect(await from('2.2.2.2')).toEqual([{ text: 'Ответ' }, { done: true }])
  })
  it('прерывает ответ, когда посетитель ушёл', async () => {
    let signal
    const url = await start(async function* (_, s) {
      signal = s
      await new Promise((r) => s.addEventListener('abort', r))
    })
    const leave = new AbortController()
    const pending = ask(url, undefined, { signal: leave.signal }).then((r) => r.text()).catch(() => {})
    await vi.waitFor(() => expect(signal).toBeDefined())
    leave.abort()
    await pending
    await vi.waitFor(() => expect(signal.aborted).toBe(true))
  })
})
