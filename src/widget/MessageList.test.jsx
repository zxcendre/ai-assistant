import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { MessageList } from './MessageList.jsx'

afterEach(cleanup)

const show = (message) =>
  render(<MessageList messages={[{ id: '1', time: 0, ...message }]} isTyping={false} onRetry={() => {}} />).container

describe('MessageList', () => {
  it('оформляет Markdown в ответе ассистента', () => {
    const box = show({ role: 'assistant', text: '**важно**\n\n- раз\n- два\n\n[сайт](https://example.com)' })
    expect(box.querySelector('strong').textContent).toBe('важно')
    expect(box.querySelectorAll('li')).toHaveLength(2)
    expect(box.querySelector('a').rel).toContain('noopener')
  })
  it('не создаёт HTML, опасные ссылки и картинки из ответа', () => {
    const box = show({ role: 'assistant', text: '<img src=x onerror=alert(1)>\n\n[x](javascript:alert(1)) ![y](https://example.com/y.png)' })
    expect(box.querySelector('img')).toBeNull()
    expect(box.querySelector('a').getAttribute('href') ?? '').not.toContain('javascript')
  })
  it('сообщение посетителя показывает как есть', () => {
    expect(show({ role: 'user', text: '**a**' }).querySelector('.chat-bubble').textContent).toBe('**a**')
  })
})
