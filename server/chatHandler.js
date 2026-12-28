import { AssistantError } from './errors.js'

const MAX_BODY = 256 * 1024 // 20 сообщений по 4000 символов кириллицей
const PER_MINUTE = 10
const MINUTE = 60_000

function createLimiter() {
  const hits = new Map()
  return (ip) => {
    const now = Date.now()
    for (const [key, times] of hits) if (now - times.at(-1) > MINUTE) hits.delete(key)
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < MINUTE)
    if (recent.length >= PER_MINUTE) return false
    hits.set(ip, [...recent, now])
    return true
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY) resolve(null)
      else chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function parseMessages(raw) {
  try {
    const { messages } = JSON.parse(raw)
    const valid =
      Array.isArray(messages) &&
      messages.every((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.text === 'string' && m.text) &&
      messages.at(-1)?.role === 'user'
    return valid ? messages : null
  } catch {
    return null
  }
}

// reply: (messages, signal) → асинхронный поток текста; ошибки с полем code.
// getIp: адрес посетителя для лимита; за прокси его сообщает заголовок.
export function createChatHandler({ reply, getIp = (req) => req.socket.remoteAddress }) {
  const allow = createLimiter()

  return async (req, res) => {
    const refuse = (status) => {
      res.statusCode = status
      res.end()
    }
    if (req.method !== 'POST') return refuse(405)
    // JSON-тип не даёт чужим сайтам слать запросы без проверки CORS.
    if (!req.headers['content-type']?.startsWith('application/json')) return refuse(415)

    let raw
    try {
      raw = await readBody(req)
    } catch {
      return
    }
    if (raw === null) return refuse(413)
    const messages = parseMessages(raw)
    if (!messages) return refuse(400)

    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' })
    const write = (data) => res.write(`${JSON.stringify(data)}\n`)

    const abort = new AbortController()
    res.on('close', () => abort.abort()) // посетитель ушёл или очистил чат

    try {
      if (!allow(getIp(req))) throw new AssistantError('rate_limit')
      for await (const text of reply(messages, abort.signal)) {
        if (abort.signal.aborted) return
        write({ text })
      }
      write({ done: true })
    } catch (error) {
      if (!abort.signal.aborted) write({ error: error.code ?? 'unavailable' })
    } finally {
      res.end()
    }
  }
}
