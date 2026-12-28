import { useEffect, useState } from 'react'
import { OperatorIcon } from './icons.jsx'

const PULSE_EVERY_MS = 5000

export function Launcher({ pulse, badge, teaser, onOpen, onDismiss }) {
  // Номер волны: первая появляется сразу, дальше по одной каждые 5 секунд.
  const [wave, setWave] = useState(pulse ? 1 : 0)

  useEffect(() => {
    if (!pulse) return
    const timer = setInterval(() => setWave((n) => n + 1), PULSE_EVERY_MS)
    return () => clearInterval(timer)
  }, [pulse])

  return (
    <div className="chat-dock">
      {teaser && (
        <div className="chat-teaser" role="status">
          <button type="button" className="chat-teaser-text" onClick={onOpen}>
            <strong>Ника</strong>
            Помогу выбрать товары для автомобиля. Спросите!
          </button>
          <button type="button" className="chat-teaser-close" onClick={onDismiss} aria-label="Скрыть приглашение">
            ×
          </button>
        </div>
      )}
      <button type="button" className="chat-launcher" onClick={onOpen} aria-label={badge ? `Открыть чат, непрочитанных: ${badge}` : 'Открыть чат'}>
        {pulse && (
          <span className="chat-ripples" data-wave={wave} aria-hidden="true">
            <i key={`a${wave}`} />
            <i key={`b${wave}`} />
          </span>
        )}
        <OperatorIcon />
        {badge > 0 && <span className="chat-badge">{badge}</span>}
      </button>
    </div>
  )
}
