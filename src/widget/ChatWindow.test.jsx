import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { ChatWindow } from './ChatWindow.jsx'

afterEach(cleanup)

const setup = () => {
  const chat = {
    messages: [{ id: '1', role: 'assistant', text: 'Привет', time: Date.now() }],
    isTyping: false, send: vi.fn(), sendFile: vi.fn(), retry: vi.fn(), requestOperator: vi.fn(), clear: vi.fn(),
  }
  render(<ChatWindow chat={chat} theme="light" onToggleTheme={() => {}} onClose={() => {}} />)
  return chat
}

describe('очистка чата', () => {
  it('сначала просит подтверждение и ничего не стирает', () => {
    const chat = setup()
    fireEvent.click(screen.getByLabelText('Очистить чат'))
    expect(screen.getByText('Очистить всю переписку?')).toBeTruthy()
    expect(chat.clear).not.toHaveBeenCalled()
  })

  it('стирает после подтверждения', () => {
    const chat = setup()
    fireEvent.click(screen.getByLabelText('Очистить чат'))
    fireEvent.click(screen.getByText('Да, очистить'))
    expect(chat.clear).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Очистить всю переписку?')).toBeNull()
  })

  it('отмена оставляет переписку', () => {
    const chat = setup()
    fireEvent.click(screen.getByLabelText('Очистить чат'))
    fireEvent.click(screen.getByText('Отмена'))
    expect(chat.clear).not.toHaveBeenCalled()
    expect(screen.queryByText('Очистить всю переписку?')).toBeNull()
  })
})
