import { AssistantError, asAssistantError, assertOk } from './errors.js'
import { recentTurns } from './history.js'
import { MAX_SEARCHES, searchTool } from './search.js'
import { readEvents } from './sse.js'

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

export const toContents = (messages) =>
  recentTurns(messages).map(({ role, text }) => ({ role: role === 'user' ? 'user' : 'model', parts: [{ text }] }))

export async function* streamGemini({ messages, system, apiKey, model, search, signal, fetch = globalThis.fetch }) {
  const contents = toContents(messages)
  try {
    for (let round = 0; ; round++) {
      const response = await fetch(`${BASE}/${model}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents,
          generationConfig: { maxOutputTokens: 2048 },
          ...(search && {
            tools: [{ functionDeclarations: [searchTool] }],
            toolConfig: { functionCallingConfig: { mode: round < MAX_SEARCHES ? 'AUTO' : 'NONE' } },
          }),
        }),
        signal,
      })
      await assertOk(response)

      let finish = null
      let spoke = false
      const parts = [] // возвращаются модели как есть: в них подписи, без которых API отклонит вызов
      for await (const event of readEvents(response.body)) {
        if (event.promptFeedback?.blockReason) throw new AssistantError('blocked', event.promptFeedback.blockReason)
        const candidate = event.candidates?.[0]
        for (const part of candidate?.content?.parts ?? []) {
          parts.push(part)
          if (part.text && !part.thought) {
            spoke = true
            yield part.text
          }
        }
        finish = candidate?.finishReason ?? finish
      }
      if (!finish) throw new AssistantError('unavailable', 'поток оборвался')
      if (finish !== 'STOP' && finish !== 'MAX_TOKENS') throw new AssistantError('blocked', finish)

      const calls = parts.filter((p) => p.functionCall).map((p) => p.functionCall)
      if (!search || !calls.length || round >= MAX_SEARCHES) {
        if (finish === 'MAX_TOKENS') yield '…'
        return
      }
      if (spoke) yield '\n\n'
      const results = []
      for (const [i, call] of calls.entries()) {
        const result = i === 0 ? await search(call.args) : 'За раз доступен один поиск.'
        results.push({ functionResponse: { ...(call.id && { id: call.id }), name: call.name, response: { result } } })
      }
      contents.push({ role: 'model', parts }, { role: 'user', parts: results })
    }
  } catch (error) {
    throw asAssistantError(error)
  }
}
