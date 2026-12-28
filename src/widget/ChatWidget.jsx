import { useEffect, useState } from 'react'
import { ChatWindow } from './ChatWindow.jsx'
import { Launcher } from './Launcher.jsx'
import { load, save } from '../services/storage.js'
import { useChat } from './useChat.js'
import { useTheme } from './useTheme.js'
import './widget.css'

export function ChatWidget() {
  const chat = useChat()
  const { theme, toggle } = useTheme()
  const [open, setOpen] = useState(false)
  const [teaser, setTeaser] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  // Пока посетитель ни разу не открывал чат, кнопка пульсирует.
  const [engaged, setEngaged] = useState(() => load('ai-chat-engaged', false) === true)
  const fresh = chat.messages.length === 1

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!fresh || open || dismissed) return
    const timer = setTimeout(() => setTeaser(true), 3000)
    return () => clearTimeout(timer)
  }, [fresh, open, dismissed])

  const show = (value) => {
    setOpen(value)
    chat.setOpen(value)
    if (value) {
      setEngaged(true)
      save('ai-chat-engaged', true)
      setTeaser(false)
      setDismissed(true)
    }
  }

  if (open) return <ChatWindow chat={chat} theme={theme} onToggleTheme={toggle} onClose={() => show(false)} />

  return (
    <Launcher
      pulse={!engaged}
      badge={chat.unread || (teaser ? 1 : 0)}
      teaser={teaser}
      onOpen={() => show(true)}
      onDismiss={() => {
        setTeaser(false)
        setDismissed(true)
      }}
    />
  )
}
