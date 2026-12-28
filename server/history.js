const MAX_MESSAGES = 20
const MAX_CHARS = 4000

// Последние сообщения в виде строгого чередования, начиная с вопроса посетителя.
export function recentTurns(messages) {
  const turns = []
  for (const m of messages.slice(-MAX_MESSAGES)) {
    const text = m.text.slice(0, MAX_CHARS)
    const last = turns.at(-1)
    if (!last && m.role !== 'user') continue
    if (last?.role === m.role) last.text += `\n\n${text}`
    else turns.push({ role: m.role, text })
  }
  return turns
}
