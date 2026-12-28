import { spots } from './content.js'

const percent = (value, size) => `${(value / size) * 100}%`

// Машина сверху, капотом вправо. Подписи — кнопки поверх рисунка.
export function CarMap({ selected, onSelect }) {
  return (
    <div className="car-map">
      <svg viewBox="0 0 600 360" aria-hidden="true">
        <g className="car-wheel">
          <rect x="132" y="82" width="66" height="22" rx="7" />
          <rect x="132" y="256" width="66" height="22" rx="7" />
          <rect x="404" y="82" width="66" height="22" rx="7" />
          <rect x="404" y="256" width="66" height="22" rx="7" />
        </g>
        <path className="car-body" d="M84 122 Q88 98 116 94 L300 90 L450 94 Q512 98 524 134 Q530 180 524 226 Q512 262 450 266 L300 270 L116 266 Q88 262 84 238 Q78 180 84 122Z" />
        <path className="car-body" d="M352 94 l14 -15 h13 l-5 16z M352 266 l14 15 h13 l-5 -16z" />
        <path className="car-glass" d="M346 112 Q382 116 392 128 Q402 180 392 232 Q382 244 346 248 Q356 180 346 112Z" />
        <path className="car-glass" d="M150 118 Q124 122 120 132 Q112 180 120 228 Q124 238 150 242 Q142 180 150 118Z" />
        <path className="car-glass" d="M166 106 L330 103 L340 112 L172 116Z M166 254 L330 257 L340 248 L172 244Z" />
        <path className="car-line" d="M404 116 Q470 118 512 138 M404 244 Q470 242 512 222 M250 116 V104 M250 244 V256" />
        <path className="car-wiper" d="M396 142 L366 128 M398 196 L370 172" />
        <path className="car-light" d="M494 108 Q516 116 521 140 L506 134 Q502 120 490 114Z M494 252 Q516 244 521 220 L506 226 Q502 240 490 246Z" />
        <path className="car-stop" d="M86 122 Q90 106 102 101 L98 126 L85 134Z M86 238 Q90 254 102 259 L98 234 L85 226Z" />
        {spots.map(({ part, label, dot }) => (
          <g key={part} className={part === selected ? 'car-spot is-on' : 'car-spot'}>
            <line x1={label[0]} y1={label[1] < 180 ? 52 : 308} x2={dot[0]} y2={dot[1]} />
            <circle cx={dot[0]} cy={dot[1]} r="7" />
          </g>
        ))}
      </svg>
      {spots.map(({ part, title, label }) => (
        <button
          key={part}
          type="button"
          aria-pressed={part === selected}
          style={{ left: percent(label[0], 600), top: percent(label[1], 360) }}
          onClick={() => onSelect(part)}
        >
          {title}
        </button>
      ))}
    </div>
  )
}
