import { useState } from 'react'
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import { products, workshop } from '../mocks/shop.js'
import { CarMap } from './CarMap.jsx'
import { spots } from './content.js'
import './demo.css'

const phoneHref = `tel:${workshop.phone.replace(/[^+\d]/g, '')}`

export function DemoPage() {
  const [part, setPart] = useState('tires')
  const spot = spots.find((s) => s.part === part)

  return (
    <div className="shop">
      <header className="shop-header shop-width">
        <strong>Полярис</strong>
        <a href={phoneHref}>
          <span>Автомастерская </span>
          {workshop.phone}
        </a>
      </header>

      <main>
        <section className="shop-intro shop-width">
          <h1>Что пора заменить в машине?</h1>
          <p>Выберите узел на схеме и посмотрите подходящие товары. Если не уверены, что подойдёт, спросите Нику в чате.</p>
        </section>

        <section className="shop-road" aria-label="Схема машины">
          <div className="shop-road-inner shop-width">
            <CarMap selected={part} onSelect={setPart} />
            <div className="shop-spot" role="status">
              <h2>{spot.title}</h2>
              <p>{spot.advice}</p>
              <ul>
                {products
                  .filter((p) => p.part === part)
                  .map((p) => (
                    <li key={p.name}>
                      <span>{p.name}</span>
                      <b>{p.price}</b>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="shop-catalog shop-width">
          <h2 id="catalog-title">Все товары</h2>
          <ul aria-labelledby="catalog-title">
            {products.map((p) => (
              <li key={p.name}>
                <span className="shop-name">{p.name}</span>
                <span className="shop-stock">{p.stock}</span>
                <b>{p.price}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="shop-workshop shop-width">
          <h2>Нужен ремонт или диагностика?</h2>
          <p>Позвоните в автомастерскую, там подскажут по неисправностям и запишут на приём.</p>
          <a href={phoneHref}>{workshop.phone}</a>
        </section>
      </main>

      <footer className="shop-footer shop-width">Демо-сайт вымышленного магазина: товары, цены и телефон ненастоящие.</footer>
    </div>
  )
}
