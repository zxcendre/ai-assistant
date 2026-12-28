import { useState } from 'react'
import { quickReplies } from '../mocks/replies.js'
import { Composer } from './Composer.jsx'
import { CloseIcon, MoonIcon, SunIcon, TrashIcon } from './icons.jsx'
import { MessageList } from './MessageList.jsx'
import { OperatorForm } from './OperatorForm.jsx'
import { QuickReplies } from './QuickReplies.jsx'
import { SnowCanvas } from './SnowCanvas.jsx'

const OPERATOR = 'Позвать оператора'

export function ChatWindow({ chat, theme, onToggleTheme, onClose }) {
  const [form, setForm] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const clear = () => {
    chat.clear()
    setForm(false)
    setConfirming(false)
  }

  const quick = (label) => (label === OPERATOR ? setForm(true) : chat.send(label))

  return (
    <section className="chat-window" role="dialog" aria-label="Чат с ИИ-ассистентом" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header className="chat-header">
        <span className="chat-avatar" aria-hidden="true">Н</span>
        <div className="chat-title">
          <strong>Ника</strong>
          <span>ИИ-ассистент · в сети</span>
        </div>
        <button type="button" className="chat-icon-button" onClick={() => setConfirming(true)} aria-label="Очистить чат">
          <TrashIcon />
        </button>
        <button type="button" className="chat-icon-button" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
        <button type="button" className="chat-icon-button" onClick={onClose} aria-label="Свернуть чат">
          <CloseIcon />
        </button>
      </header>

      {confirming && (
        <div className="chat-confirm" role="alertdialog" aria-label="Подтверждение очистки">
          <span>Очистить всю переписку?</span>
          <button type="button" className="chat-confirm-yes" onClick={clear} autoFocus>
            Да, очистить
          </button>
          <button type="button" onClick={() => setConfirming(false)}>
            Отмена
          </button>
        </div>
      )}

      <div className="chat-body">
        <SnowCanvas />
        <MessageList messages={chat.messages} isTyping={chat.isTyping} onRetry={chat.retry}>
          {form && (
            <OperatorForm
              onCancel={() => setForm(false)}
              onSubmit={(data) => {
                chat.requestOperator(data)
                setForm(false)
              }}
            />
          )}
        </MessageList>
      </div>

      <QuickReplies items={quickReplies} onPick={quick} />

      <Composer onSend={chat.send} onFile={chat.sendFile} />
      <p className="chat-notice">Отвечает ИИ, возможны ошибки. Сообщения обрабатывают внешние сервисы: не отправляйте личные данные.</p>
    </section>
  )
}
