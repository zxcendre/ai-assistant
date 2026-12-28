import { useCallback, useEffect, useRef, useState } from 'react'

const STEP = 160

export function QuickReplies({ items, onPick }) {
  const track = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const measure = useCallback(() => {
    const el = track.current
    setEdges({
      start: el.scrollLeft <= 1,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
    })
  }, [])

  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  const scroll = (direction) => track.current.scrollBy({ left: direction * STEP, behavior: 'smooth' })

  return (
    <div className="chat-quick">
      <button type="button" className="chat-quick-arrow" data-hidden={edges.start} onClick={() => scroll(-1)} aria-label="Прокрутить влево">
        ‹
      </button>
      <ul ref={track} className="chat-quick-track" onScroll={measure}>
        {items.map((label) => (
          <li key={label}>
            <button type="button" onClick={() => onPick(label)}>
              {label}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="chat-quick-arrow" data-hidden={edges.end} onClick={() => scroll(1)} aria-label="Прокрутить вправо">
        ›
      </button>
    </div>
  )
}
