// Читает поток Server-Sent Events и отдаёт разобранные JSON-события.
export async function* readEvents(body) {
  const decoder = new TextDecoder()
  let buffer = ''
  const parse = (line) => {
    const data = line.startsWith('data:') ? line.slice(5).trim() : ''
    return data && data !== '[DONE]' ? JSON.parse(data) : null
  }
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true })
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop()
    for (const line of lines) {
      const event = parse(line)
      if (event) yield event
    }
  }
  const last = parse(buffer)
  if (last) yield last
}
