import { useCallback, useEffect, useRef, useState } from 'react'
import { getReply } from '../services/assistant.js'
import { load, save } from '../services/storage.js'
import { errorReplies, greeting, rules } from '../mocks/replies.js'

const KEY = 'ai-chat-history'
const LIMIT = 200
const SEND_LIMIT = 20 // столько последних сообщений видит ассистент
const SEND_CHARS = 4000

const message = (role, text, extra) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  role,
  text,
  time: Date.now(),
  ...extra,
})

function initialMessages() {
  const saved = load(KEY, null)
  const valid =
    Array.isArray(saved) && saved.length > 0 && saved.every((m) => m && typeof m.text === 'string')
  const complete = valid ? saved.filter((m) => !m.streaming) : []
  return complete.length > 0 ? complete : [message('assistant', greeting)]
}

// Что было до вопроса, ответы, пришедшие позже, и сам вопрос в конце.
// Локальное (заявки с контактами, файлы) и ошибки на сервер не уходят.
function historyFor(messages, questionId) {
  const index = messages.findIndex((m) => m.id === questionId)
  const later = messages.slice(index + 1).filter((m) => m.role === 'assistant')
  return [...messages.slice(0, index), ...later, messages[index]]
    .filter((m) => m.text && !m.local && !m.file && !m.error && !m.streaming)
    .slice(-SEND_LIMIT)
    .map(({ role, text }) => ({ role, text: text.slice(0, SEND_CHARS) }))
}

export function useChat() {
  const [messages, setMessages] = useState(initialMessages)
  const [pending, setPending] = useState(0)
  const [unread, setUnread] = useState(0)
  const latest = useRef(messages)
  const openRef = useRef(false)
  const resumed = useRef(false)
  const generation = useRef(0) // меняется при очистке, чтобы отбросить запоздавшие ответы
  const queue = useRef(Promise.resolve())
  const controller = useRef(null)

  useEffect(() => save(KEY, messages.slice(-LIMIT)), [messages])

  const update = useCallback((change) => {
    latest.current = change(latest.current)
    setMessages(latest.current)
  }, [])

  const add = useCallback(
    (next) => {
      update((list) => [...list, next])
      if (next.role === 'assistant' && !openRef.current) setUnread((n) => n + 1)
    },
    [update],
  )

  const ask = useCallback(
    (questionId) => {
      const mine = generation.current
      const stale = () => mine !== generation.current

      const run = async () => {
        if (stale()) return
        const abort = new AbortController()
        controller.current = abort
        let reply = null
        try {
          await getReply(historyFor(latest.current, questionId), {
            signal: abort.signal,
            onText: (part) => {
              if (stale()) return
              if (reply) {
                reply = { ...reply, text: reply.text + part }
                update((list) => list.map((m) => (m.id === reply.id ? reply : m)))
              } else {
                reply = message('assistant', part, { streaming: true })
                add(reply)
              }
            },
          })
          if (stale()) return
          if (!reply) throw new Error('пустой ответ')
          const { streaming, ...finished } = reply
          update((list) => list.map((m) => (m.id === reply.id ? finished : m)))
        } catch (error) {
          if (stale()) return
          const failed = message('assistant', errorReplies[error.code] ?? errorReplies.unavailable, { error: true, questionId })
          if (reply) update((list) => list.map((m) => (m.id === reply.id ? failed : m)))
          else add(failed)
        } finally {
          if (!stale()) setPending((n) => n - 1)
        }
      }

      setPending((n) => n + 1)
      queue.current = queue.current.then(run)
    },
    [add, update],
  )

  // Содержимое файла никуда не уходит, поэтому отвечаем на месте.
  const answerFile = useCallback(() => {
    const mine = generation.current
    setPending((n) => n + 1)
    setTimeout(() => {
      if (mine !== generation.current) return
      add(message('assistant', rules.file.answer, { local: true }))
      setPending((n) => n - 1)
    }, 600)
  }, [add])

  // Страницу перезагрузили, не дождавшись ответа: отвечаем на последний вопрос.
  useEffect(() => {
    if (resumed.current) return
    resumed.current = true
    const last = latest.current.at(-1)
    if (last.role !== 'user') return
    if (last.file) answerFile()
    else ask(last.id)
  }, [ask, answerFile])

  const send = useCallback(
    (raw) => {
      const text = raw.trim()
      if (!text) return
      const question = message('user', text)
      add(question)
      ask(question.id)
    },
    [add, ask],
  )

  const sendFile = useCallback(
    (file) => {
      add(message('user', '', { local: true, file: { name: file.name, size: file.size } }))
      answerFile()
    },
    [add, answerFile],
  )

  const retry = useCallback(
    (id) => {
      const failed = latest.current.find((m) => m.id === id)
      if (!failed) return
      update((list) => list.filter((m) => m.id !== id))
      if (latest.current.some((m) => m.id === failed.questionId)) ask(failed.questionId)
    },
    [ask, update],
  )

  const requestOperator = useCallback(
    ({ name, contact }) => {
      add(message('assistant', `${name}, заявка принята. Оператор свяжется с вами: ${contact}. (Демо: данные никуда не отправлены.)`, { local: true }))
    },
    [add],
  )

  const clear = useCallback(() => {
    generation.current += 1
    controller.current?.abort()
    queue.current = Promise.resolve()
    update(() => [message('assistant', greeting)])
    setPending(0)
    setUnread(0)
  }, [update])

  const setOpen = useCallback((open) => {
    openRef.current = open
    if (open) setUnread(0)
  }, [])

  const isTyping = pending > 0 && !messages.some((m) => m.streaming)

  return { messages, isTyping, unread, send, sendFile, retry, requestOperator, clear, setOpen }
}
