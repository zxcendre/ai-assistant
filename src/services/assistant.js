const failure = (code) => Object.assign(new Error(code), { code })

// Спрашивает ассистента через наш сервер. Текст приходит частями в onText;
// промис завершается, когда ответ получен целиком, или отклоняется с полем code.
export async function getReply(messages, { onText, signal } = {}) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
    signal,
  })
  if (!response.ok || !response.body) throw failure('unavailable')

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) throw failure('unavailable') // поток кончился без {done}
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop()
    for (const line of lines) {
      const event = JSON.parse(line)
      if (event.error) throw failure(event.error)
      if (event.text) onText(event.text)
      if (event.done) return
    }
  }
}
