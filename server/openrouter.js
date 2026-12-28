import { AssistantError, asAssistantError, assertOk, codeForStatus } from './errors.js'
import { recentTurns } from './history.js'
import { MAX_SEARCHES, searchTool } from './search.js'
import { readEvents } from './sse.js'

const URL = 'https://openrouter.ai/api/v1/chat/completions'

// Платные модели отбрасываются: опечатка в настройках не должна стоить денег.
export const freeModels = (list) =>
  list.split(',').map((m) => m.trim()).filter((m) => m.endsWith(':free') || m === 'openrouter/free')

function parseArgs(raw) {
  try {
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

export async function* streamOpenRouter({ messages, system, apiKey, models, search, signal, fetch = globalThis.fetch }) {
  const chat = [
    { role: 'system', content: system },
    ...recentTurns(messages).map(({ role, text }) => ({ role, content: text })),
  ]
  try {
    for (let round = 0; ; round++) {
      const response = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          models,
          messages: chat,
          stream: true,
          max_tokens: 4096, // у рассуждающих моделей сюда входят и рассуждения
          reasoning: { effort: 'low' },
          ...(search && {
            tools: [{ type: 'function', function: searchTool }],
            tool_choice: round < MAX_SEARCHES ? 'auto' : 'none',
          }),
        }),
        signal,
      })
      await assertOk(response)

      let finish = null
      let content = ''
      const calls = []
      for await (const event of readEvents(response.body)) {
        if (event.error) throw new AssistantError(codeForStatus(Number(event.error.code) || 500), event.error.message)
        const choice = event.choices?.[0]
        for (const part of choice?.delta?.tool_calls ?? []) {
          const call = (calls[part.index ?? 0] ??= { id: '', type: 'function', function: { name: '', arguments: '' } })
          if (part.id) call.id = part.id
          if (part.function?.name) call.function.name = part.function.name
          call.function.arguments += part.function?.arguments ?? ''
        }
        if (choice?.delta?.content) {
          content += choice.delta.content
          yield choice.delta.content
        }
        finish = choice?.finish_reason ?? finish
      }
      if (!finish) throw new AssistantError('unavailable', 'поток оборвался')
      if (finish === 'content_filter') throw new AssistantError('blocked', finish)

      const wanted = calls.filter(Boolean)
      if (!search || !wanted.length || round >= MAX_SEARCHES) {
        if (finish === 'length') yield '…'
        return
      }
      if (content) yield '\n\n'
      chat.push({ role: 'assistant', content, tool_calls: wanted })
      for (const [i, call] of wanted.entries()) {
        const result = i === 0 ? await search(parseArgs(call.function.arguments)) : 'За раз доступен один поиск.'
        chat.push({ role: 'tool', tool_call_id: call.id, content: result })
      }
    }
  } catch (error) {
    throw asAssistantError(error)
  }
}
