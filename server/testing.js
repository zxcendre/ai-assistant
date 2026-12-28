// Помощники для тестов сервера.
export const sse = (...events) => events.map((e) => `data: ${typeof e === 'string' ? e : JSON.stringify(e)}\r\n\r\n`).join('')

// Отдаёт байты кусками заданного размера, чтобы проверять разрывы посреди события и буквы.
export const streamed = (raw, size = Infinity) => {
  const bytes = new TextEncoder().encode(raw)
  return new Response(new ReadableStream({
    start(c) {
      for (let i = 0; i < bytes.length; i += Math.min(size, bytes.length)) c.enqueue(bytes.slice(i, i + size))
      c.close()
    },
  }))
}

export const collect = async (generator) => {
  let text = ''
  for await (const part of generator) text += part
  return text
}
