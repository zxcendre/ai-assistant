import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { Composer } from './Composer.jsx'

let mic
class FakeRecognition {
  constructor() {
    mic = this
    this.start = vi.fn()
    this.stop = vi.fn(() => this.onend?.())
    this.abort = vi.fn()
  }
}
const say = (...parts) => act(() => mic.onresult?.({ results: parts.map((transcript) => [{ transcript }]) }))
const fail = (error) => act(() => { mic.onerror?.({ error }); mic.onend?.() })
const field = () => screen.getByLabelText('Сообщение')
const startMic = () => fireEvent.click(screen.getByLabelText('Голосовой ввод'))

const setup = () => {
  const onSend = vi.fn()
  return { onSend, ...render(<Composer onSend={onSend} onFile={() => {}} />) }
}

beforeEach(() => vi.stubGlobal('SpeechRecognition', FakeRecognition))
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('голосовой ввод', () => {
  it('без поддержки в браузере кнопки нет', () => {
    vi.stubGlobal('SpeechRecognition', undefined)
    setup()
    expect(screen.queryByLabelText('Голосовой ввод')).toBeNull()
  })
  it('дописывает русскую речь к набранному и не отправляет сам', () => {
    const { onSend } = setup()
    fireEvent.change(field(), { target: { value: 'Здравствуйте,' } })
    startMic()
    expect(mic.lang).toBe('ru-RU')
    say('какое')
    expect(field().value).toBe('Здравствуйте, какое')
    say('какое масло', ' выбрать')
    expect(field().value).toBe('Здравствуйте, какое масло выбрать')
    expect(onSend).not.toHaveBeenCalled()
  })
  it('повторное нажатие останавливает запись, текст остаётся', () => {
    setup()
    startMic()
    say('шины')
    fireEvent.click(screen.getByLabelText('Остановить запись'))
    expect(mic.stop).toHaveBeenCalled()
    expect(screen.getByLabelText('Голосовой ввод')).toBeTruthy()
    expect(field().value).toBe('шины')
  })
  it('после отправки опоздавшая речь не попадает в поле', () => {
    const { onSend } = setup()
    startMic()
    say('шины')
    fireEvent.click(screen.getByLabelText('Отправить'))
    expect(onSend).toHaveBeenCalledWith('шины')
    say('шины зимние')
    expect(field().value).toBe('')
  })
  it('правка руками во время записи не затирается', () => {
    setup()
    startMic()
    say('шины')
    fireEvent.change(field(), { target: { value: 'диски' } })
    say('шины зимние')
    expect(field().value).toBe('диски')
  })
  it('объясняет отказ в доступе, новая попытка убирает ошибку', () => {
    setup()
    startMic()
    fail('not-allowed')
    expect(screen.getByRole('alert').textContent).toMatch(/Разрешите доступ к микрофону/)
    startMic()
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('закрытие чата выключает микрофон', () => {
    const { unmount } = setup()
    startMic()
    unmount()
    expect(mic.abort).toHaveBeenCalled()
  })
})
