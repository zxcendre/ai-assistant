import { useEffect, useRef, useState } from 'react'

const errors = {
  'not-allowed': 'Нет доступа к микрофону. Разрешите доступ к микрофону в настройках браузера для этого сайта.',
  'audio-capture': 'Микрофон не найден. Подключите его и попробуйте снова.',
  'no-speech': 'Речь не распознана. Нажмите на микрофон и говорите чуть громче.',
  network: 'Сервис распознавания речи недоступен в этом браузере или нет сети. Напишите сообщение текстом.',
}
errors['service-not-allowed'] = errors['not-allowed']
const otherError = 'Голосовой ввод не сработал. Попробуйте снова или напишите текстом.'

// Распознавание речи средствами браузера. onText получает весь текст текущей записи.
export function useSpeech(onText) {
  const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
  const current = useRef(null)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')

  // Бросает запись: всё, что распознается позже, игнорируется.
  const cancel = () => {
    const recognition = current.current
    if (!recognition) return
    current.current = null
    recognition.onresult = recognition.onerror = recognition.onend = null
    recognition.abort()
    setListening(false)
  }

  useEffect(() => cancel, [])

  const start = () => {
    cancel()
    setError('')
    const recognition = new Recognition()
    recognition.lang = 'ru-RU'
    recognition.interimResults = true
    recognition.onresult = ({ results }) => onText(Array.from(results, (r) => r[0].transcript).join('').trim())
    recognition.onerror = (event) => {
      if (event.error !== 'aborted') setError(errors[event.error] ?? otherError)
    }
    recognition.onend = () => {
      current.current = null
      setListening(false)
    }
    current.current = recognition
    try {
      recognition.start()
      setListening(true)
    } catch {
      current.current = null
      setError(otherError)
    }
  }

  // Завершает запись и дожидается последних слов.
  const stop = () => current.current?.stop()

  return { supported: Boolean(Recognition), listening, error, start, stop, cancel }
}
