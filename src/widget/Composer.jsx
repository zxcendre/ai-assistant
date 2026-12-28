import { useEffect, useRef, useState } from 'react'
import { ClipIcon, MicIcon, SendIcon } from './icons.jsx'
import { useSpeech } from './useSpeech.js'

export function Composer({ onSend, onFile }) {
  const [text, setText] = useState('')
  const area = useRef(null)
  const file = useRef(null)
  const draft = useRef('') // набранное до начала записи
  const speech = useSpeech((spoken) => setText([draft.current, spoken].filter(Boolean).join(' ')))

  useEffect(() => area.current.focus(), [])

  const submit = () => {
    if (!text.trim()) return
    speech.cancel()
    onSend(text)
    setText('')
  }

  const onType = (event) => {
    speech.cancel()
    setText(event.target.value)
  }

  const toggleMic = () => {
    if (speech.listening) return speech.stop()
    draft.current = text.trim()
    speech.start()
  }

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  const onPick = (event) => {
    const [picked] = event.target.files
    if (picked) onFile(picked)
    event.target.value = ''
  }

  return (
    <>
      {speech.error && <p className="chat-voice-error" role="alert">{speech.error}</p>}
      <div className="chat-composer">
        <button type="button" className="chat-icon-button" onClick={() => file.current.click()} aria-label="Прикрепить файл">
          <ClipIcon />
        </button>
        <input ref={file} type="file" hidden onChange={onPick} />
        <textarea ref={area} rows={Math.min(4, text.split('\n').length)} value={text} placeholder={speech.listening ? 'Говорите…' : 'Напишите сообщение…'} aria-label="Сообщение" onChange={onType} onKeyDown={onKeyDown} />
        {speech.supported && (
          <button
            type="button"
            className={speech.listening ? 'chat-icon-button chat-mic is-on' : 'chat-icon-button chat-mic'}
            onClick={toggleMic}
            aria-label={speech.listening ? 'Остановить запись' : 'Голосовой ввод'}
            title={speech.listening ? 'Остановить запись' : 'Голосовой ввод. Речь распознаёт сервис вашего браузера'}
          >
            <MicIcon />
          </button>
        )}
        <button type="button" className="chat-icon-button chat-send" onClick={submit} disabled={!text.trim()} aria-label="Отправить">
          <SendIcon />
        </button>
      </div>
    </>
  )
}
