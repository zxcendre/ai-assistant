import { findReply } from '../src/mocks/replies.js'
import { AssistantError } from './errors.js'
import { streamGemini } from './gemini.js'
import { freeModels, streamOpenRouter } from './openrouter.js'
import { buildPersona } from './persona.js'
import { createSearch } from './search.js'

// OpenRouter берёт первую доступную. Nemotron первый: на проверке отвечал быстро, остальные часто заняты.
const DEFAULT_MODELS = 'nvidia/nemotron-3.5-super-vl:free,google/gemma-4-31b-it:free,z-ai/glm-5.3:free'
const DEFAULT_GEMINI = 'gemini-3.5-flash-lite'

async function* mockReply(messages) {
  const text = messages.at(-1).text
  if (text.trim() === '/ошибка') throw new AssistantError('unavailable', 'демо-ошибка')
  for (const word of findReply(text).split(/(?<=\s)/)) {
    await new Promise((r) => setTimeout(r, 40))
    yield word
  }
}

// Собирает из настроек функцию (messages, signal) → поток текста.
// Сначала отвечают бесплатные модели OpenRouter; если они не начали отвечать — Gemini.
export function createAssistant(env, { fetch = globalThis.fetch, log = console.error, idleMs = 30_000 } = {}) {
  if (env.ASSISTANT_MOCK === '1') return mockReply

  const key = (name) => env[name]?.trim()
  const secrets = ['OPENROUTER_API_KEY', 'GEMINI_API_KEY', 'TAVILY_API_KEY'].map(key).filter(Boolean)
  const safeLog = (text) => log(secrets.reduce((s, secret) => s.replaceAll(secret, '***'), text))
  const search = createSearch({ apiKey: key('TAVILY_API_KEY'), fetch, log: safeLog })

  const providers = []
  const models = freeModels(env.OPENROUTER_MODELS || DEFAULT_MODELS)
  if (key('OPENROUTER_API_KEY') && models.length) {
    providers.push({ name: 'OpenRouter', stream: (o) => streamOpenRouter({ ...o, apiKey: key('OPENROUTER_API_KEY'), models }) })
  }
  if (key('GEMINI_API_KEY')) {
    providers.push({
      name: 'Gemini',
      stream: (o) => streamGemini({ ...o, apiKey: key('GEMINI_API_KEY'), model: env.GEMINI_MODEL || DEFAULT_GEMINI }),
    })
  }

  return async function* reply(messages, signal) {
    let failure = new AssistantError('no_key', 'не задан ни один ключ')
    const system = buildPersona({ search: Boolean(search) })

    for (const { name, stream } of providers) {
      const idle = new AbortController()
      let timer
      const waitMore = () => {
        clearTimeout(timer)
        timer = setTimeout(() => idle.abort(), idleMs)
      }
      let started = false
      try {
        waitMore()
        for await (const text of stream({ messages, system, search, fetch, signal: AbortSignal.any([signal, idle.signal]) })) {
          waitMore()
          started ||= Boolean(text.trim())
          yield text
        }
        if (started) return
        failure = new AssistantError('unavailable', 'пустой ответ')
      } catch (error) {
        failure = error
      } finally {
        clearTimeout(timer)
      }
      if (signal.aborted) return
      safeLog(`[chat] ${name}: ${failure.code}: ${failure.message}`)
      // Начатый ответ другой моделью не продолжить, а отказ фильтра обходить не нужно.
      if (started || failure.code === 'blocked') break
    }
    throw failure
  }
}
