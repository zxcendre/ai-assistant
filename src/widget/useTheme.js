import { useEffect, useState } from 'react'
import { load, save } from '../services/storage.js'

const KEY = 'ai-chat-theme'
const query = '(prefers-color-scheme: dark)'
const systemTheme = () => (window.matchMedia?.(query).matches ? 'dark' : 'light')

export function useTheme() {
  const [choice, setChoice] = useState(() => load(KEY, null))
  const [system, setSystem] = useState(systemTheme)

  useEffect(() => {
    const media = window.matchMedia?.(query)
    const update = () => setSystem(systemTheme())
    media?.addEventListener('change', update)
    return () => media?.removeEventListener('change', update)
  }, [])

  const theme = choice === 'light' || choice === 'dark' ? choice : system

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setChoice(next)
    save(KEY, next)
  }

  return { theme, toggle }
}
