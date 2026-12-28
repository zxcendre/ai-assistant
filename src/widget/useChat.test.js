import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act, cleanup } from '@testing-library/react'
import { useChat } from './useChat.js'
import { getReply } from '../services/assistant.js'

vi.mock('../services/assistant.js', () => ({ getReply: vi.fn() }))

// Подделка сервера: две порции текста с паузами; «/ошибка» обрывается после первой.
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const fakeReply = async (messages, { onText }) => {
  const question = messages.at(-1).text
  await pause(500)
  onText('Ответ на ')
  await pause(500)
  if (question === '/ошибка') throw Object.assign(new Error(), { code: 'rate_limit' })
  onText(question)
}

const wait = () => act(() => vi.advanceTimersByTimeAsync(5000))
const texts = (r) => r.current.messages.map((m) => m.text)

describe('useChat', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); getReply.mockReset().mockImplementation(fakeReply) })
  afterEach(() => { cleanup(); vi.useRealTimers() })

  it('не отправляет пустое сообщение', () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('   \n '))
    expect(result.current.messages).toHaveLength(1)
  })

  it('отвечает на оба быстрых сообщения и гасит «печатает»', async () => {
    const { result } = renderHook(() => useChat())
    act(() => { result.current.send('привет'); result.current.send('цена') })
    expect(result.current.isTyping).toBe(true)
    await wait()
    expect(result.current.messages).toHaveLength(5)
    expect(result.current.isTyping).toBe(false)
  })

  it('восстанавливает историю', async () => {
    const first = renderHook(() => useChat())
    act(() => first.result.current.send('привет'))
    await wait()
    const saved = texts(first.result)
    first.unmount()
    const second = renderHook(() => useChat())
    expect(texts(second.result)).toEqual(saved)
  })

  it('отвечает на сообщение, прерванное перезагрузкой', async () => {
    const first = renderHook(() => useChat())
    act(() => first.result.current.send('цена'))
    first.unmount()
    const second = renderHook(() => useChat())
    await wait()
    expect(second.result.current.messages).toHaveLength(3)
    expect(second.result.current.isTyping).toBe(false)
  })

  it('открывается с приветствием при чужих данных в истории', () => {
    localStorage.setItem('ai-chat-history', '{"a":1}')
    const { result } = renderHook(() => useChat())
    expect(result.current.messages).toHaveLength(1)
  })

  it('при ошибке даёт повтор, не дублируя вопрос', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('/ошибка'))
    await wait()
    const error = result.current.messages.at(-1)
    expect(error.error).toBe(true)
    act(() => result.current.retry(error.id))
    await wait()
    expect(result.current.messages).toHaveLength(3)
  })

  it('считает непрочитанные, пока окно закрыто', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('привет'))
    await wait()
    expect(result.current.unread).toBe(1)
    act(() => result.current.setOpen(true))
    expect(result.current.unread).toBe(0)
  })

  it('очистка возвращает приветствие и стирает сохранённую историю', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('привет'))
    await wait()
    act(() => result.current.clear())
    expect(result.current.messages).toHaveLength(1)
    expect(result.current.messages[0].role).toBe('assistant')
    expect(JSON.parse(localStorage.getItem('ai-chat-history'))).toHaveLength(1)
  })

  it('ответ, ожидавшийся при очистке, не появляется в новом чате', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('цена'))
    expect(result.current.isTyping).toBe(true)
    act(() => result.current.clear())
    expect(result.current.isTyping).toBe(false)
    await wait()
    expect(result.current.messages).toHaveLength(1)
    expect(result.current.isTyping).toBe(false)
  })

  it('после очистки чат снова отвечает', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('цена'))
    act(() => result.current.clear())
    act(() => result.current.send('привет'))
    await wait()
    expect(result.current.messages).toHaveLength(3)
    expect(result.current.isTyping).toBe(false)
  })

  const tick = (ms) => act(() => vi.advanceTimersByTimeAsync(ms))

  it('показывает ответ по мере поступления', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('вопрос'))
    expect(result.current.isTyping).toBe(true)
    await tick(500)
    expect(result.current.messages.at(-1)).toMatchObject({ text: 'Ответ на ', streaming: true })
    expect(result.current.isTyping).toBe(false)
    await tick(500)
    expect(result.current.messages.at(-1).text).toBe('Ответ на вопрос')
    expect(result.current.messages.at(-1).streaming).toBeUndefined()
    expect(result.current.unread).toBe(1)
  })

  it('быстрые вопросы идут по очереди, и у каждого своя история', async () => {
    const { result } = renderHook(() => useChat())
    act(() => { result.current.send('раз'); result.current.send('два') })
    await wait()
    const sent = getReply.mock.calls.map(([m]) => m.slice(1).map((x) => x.text))
    expect(sent).toEqual([['раз'], ['раз', 'Ответ на раз', 'два']])
  })

  it('недописанный ответ при ошибке заменяется сообщением с причиной', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('/ошибка'))
    await wait()
    expect(result.current.messages).toHaveLength(3)
    expect(result.current.messages.at(-1).text).toContain('Слишком много')
  })

  it('ответ, оборванный перезагрузкой, запрашивается заново', async () => {
    const first = renderHook(() => useChat())
    act(() => first.result.current.send('вопрос'))
    await tick(500)
    first.unmount()
    const second = renderHook(() => useChat())
    await wait()
    expect(texts(second.result).slice(1)).toEqual(['вопрос', 'Ответ на вопрос'])
  })

  it('очистка посреди ответа отменяет запрос', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.send('вопрос'))
    await tick(500)
    act(() => result.current.clear())
    expect(getReply.mock.calls[0][1].signal.aborted).toBe(true)
    await wait()
    expect(result.current.messages).toHaveLength(1)
  })

  it('контакты из заявки и файлы не отправляются ассистенту', async () => {
    const { result } = renderHook(() => useChat())
    act(() => result.current.requestOperator({ name: 'Тест', contact: 'test@example.com' }))
    act(() => result.current.sendFile({ name: 'secret.txt', size: 3 }))
    await wait()
    expect(getReply).not.toHaveBeenCalled()
    expect(result.current.messages).toHaveLength(4)
    act(() => result.current.send('вопрос'))
    await wait()
    const sent = JSON.stringify(getReply.mock.calls[0][0])
    expect(sent).not.toContain('test@example.com')
    expect(sent).not.toContain('secret.txt')
  })
})
