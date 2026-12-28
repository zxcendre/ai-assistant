import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { DemoPage } from './DemoPage.jsx'
import { spots } from './content.js'
import { products, workshop } from '../mocks/shop.js'

afterEach(cleanup)

describe('страница магазина', () => {
  it('показывает весь каталог с ценами', () => {
    render(<DemoPage />)
    const list = within(screen.getByRole('list', { name: 'Все товары' }))
    for (const p of products) {
      expect(list.getByText(p.name).closest('li').textContent).toContain(p.price)
    }
  })

  it('по нажатию на узел машины показывает его товары', () => {
    render(<DemoPage />)
    const button = screen.getByRole('button', { name: 'Аккумулятор' })
    expect(button.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    const panel = within(screen.getByRole('status'))
    expect(panel.getByText('Аккумулятор 60 А·ч, 540 А')).toBeTruthy()
    expect(panel.queryByText(/Шина/)).toBeNull()
  })

  it('у каждого товара есть место на машине', () => {
    const parts = spots.map((s) => s.part)
    for (const p of products) expect(parts).toContain(p.part)
  })

  it('даёт позвонить в автомастерскую', () => {
    render(<DemoPage />)
    const links = screen.getAllByRole('link', { name: new RegExp(workshop.phone.replace(/[+()]/g, '\\$&')) })
    expect(links[0].getAttribute('href')).toMatch(/^tel:\+\d+$/)
  })
})
