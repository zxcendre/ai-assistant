import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { QuickReplies } from './QuickReplies.jsx'

afterEach(cleanup)

describe('QuickReplies', () => {
  it('показывает вопросы и передаёт выбранный', () => {
    const onPick = vi.fn()
    render(<QuickReplies items={['Один', 'Два']} onPick={onPick} />)
    fireEvent.click(screen.getByText('Два'))
    expect(onPick).toHaveBeenCalledWith('Два')
  })

  it('стрелки прокручивают ленту в обе стороны', () => {
    render(<QuickReplies items={['Один', 'Два']} onPick={() => {}} />)
    const track = screen.getByRole('list')
    track.scrollBy = vi.fn()
    fireEvent.click(screen.getByLabelText('Прокрутить вправо'))
    fireEvent.click(screen.getByLabelText('Прокрутить влево'))
    expect(track.scrollBy.mock.calls[0][0].left).toBeGreaterThan(0)
    expect(track.scrollBy.mock.calls[1][0].left).toBeLessThan(0)
  })
})
