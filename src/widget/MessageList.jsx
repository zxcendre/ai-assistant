import { memo, useEffect, useRef } from 'react'
import Markdown from 'react-markdown'

const NEAR_BOTTOM = 60

const time = (value) => new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
const size = (bytes) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} КБ` : `${(bytes / 1024 / 1024).toFixed(1)} МБ`)

const components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
}

const Message = memo(function Message({ message: m, onRetry }) {
  const rich = m.role === 'assistant' && !m.error && !m.local
  return (
    <div className={`chat-message chat-message-${m.role}${m.error ? ' chat-message-error' : ''}`}>
      <div className={rich ? 'chat-bubble chat-rich' : 'chat-bubble'}>
        {m.file && `📎 ${m.file.name} · ${size(m.file.size)}`}
        {rich ? (
          // Картинки отключены: адрес из ответа ИИ браузер загрузил бы сам, без ведома посетителя.
          <Markdown components={components} disallowedElements={['img']}>
            {m.text}
          </Markdown>
        ) : (
          m.text
        )}
        {m.error && (
          <button type="button" className="chat-retry" onClick={() => onRetry(m.id)}>
            Повторить
          </button>
        )}
      </div>
      <time>{time(m.time)}</time>
    </div>
  )
})

export function MessageList({ messages, isTyping, onRetry, children }) {
  const box = useRef(null)
  const stick = useRef(true) // посетитель у нижнего края, можно прокручивать за ответом
  const lastUserId = messages.findLast((m) => m.role === 'user')?.id
  const hasForm = Boolean(children)

  // Свой вопрос или открытая форма всегда возвращают к концу переписки.
  useEffect(() => {
    stick.current = true
    box.current.scrollTop = box.current.scrollHeight
  }, [lastUserId, hasForm])

  useEffect(() => {
    if (stick.current) box.current.scrollTop = box.current.scrollHeight
  }, [messages, isTyping])

  const onScroll = () => {
    const { scrollTop, clientHeight, scrollHeight } = box.current
    stick.current = scrollHeight - scrollTop - clientHeight < NEAR_BOTTOM
  }

  return (
    <div className="chat-messages" ref={box} onScroll={onScroll} aria-live="polite" aria-busy={messages.some((m) => m.streaming)}>
      {messages.map((m) => (
        <Message key={m.id} message={m} onRetry={onRetry} />
      ))}
      {isTyping && (
        <div className="chat-typing" role="status" aria-label="Ника печатает">
          <i />
          <i />
          <i />
          <span>Ника печатает…</span>
        </div>
      )}
      {children}
    </div>
  )
}
