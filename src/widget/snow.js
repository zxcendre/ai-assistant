// Модель снегопада без привязки к DOM: падающие снежинки и сугробы по колонкам.
// Высота сугроба хранится долей высоты окна (0..CAP), поэтому не зависит от размера.
export const COLS = 96
export const CAP = 0.26
const GROWTH = 0.017 // сколько высоты (сумма по колонкам) добавляет одна снежинка
const RADIUS = 6
// Снег ложится пологой горкой: колонки вокруг места падения получают вес по колоколу.
const SPREAD = (() => {
  const raw = Array.from({ length: RADIUS * 2 + 1 }, (_, i) => Math.exp(-((i - RADIUS) ** 2) / (2 * 2.4 ** 2)))
  const sum = raw.reduce((a, b) => a + b, 0)
  return raw.map((v) => v / sum)
})()

function spawn(rand, w, h, fromTop) {
  const z = rand() // глубина: 0 — далеко, 1 — близко
  return {
    x: rand() * w,
    y: fromTop ? -rand() * h * 0.2 - 4 : rand() * h,
    z,
    r: 1 + z * 3,
    speed: (0.06 + 0.12 * z) * h,
    sway: 6 + rand() * 14,
    freq: 0.6 + rand() * 1.2,
    phase: rand() * Math.PI * 2,
  }
}

export function createSnow({ w, h, count, heights, rand = Math.random, growth = GROWTH }) {
  const valid = Array.isArray(heights) || heights instanceof Float32Array
  const restored = valid && heights.length === COLS && Array.from(heights).every(Number.isFinite)
  return {
    w,
    h,
    rand,
    growth,
    time: 0,
    flakes: Array.from({ length: count }, () => spawn(rand, w, h, false)),
    heights: restored ? Float32Array.from(heights, (v) => Math.min(Math.max(v, 0), CAP)) : new Float32Array(COLS),
  }
}

export function step(s, dt) {
  s.time += dt
  const wind = Math.sin(s.time * 0.25) * 10
  for (let i = 0; i < s.flakes.length; i++) {
    const f = s.flakes[i]
    f.y += f.speed * dt
    f.x += (Math.sin(s.time * f.freq + f.phase) * f.sway + wind * (0.3 + f.z)) * dt
    if (f.x < 0) f.x += s.w
    else if (f.x > s.w) f.x -= s.w

    const col = Math.min(COLS - 1, Math.floor((f.x / s.w) * COLS))
    if (f.y + f.r >= s.h * (1 - s.heights[col])) {
      land(s, col, s.growth * (0.6 + 0.8 * f.z))
      s.flakes[i] = spawn(s.rand, s.w, s.h, true)
      s.flakes[i].z = f.z // та же «дальность», чтобы слои не перемешивались
      s.flakes[i].r = f.r
      s.flakes[i].speed = f.speed
    }
  }
}

function land(s, col, amount) {
  for (let k = 0; k < SPREAD.length; k++) {
    const c = col + k - RADIUS
    if (c < 0 || c >= COLS) continue
    s.heights[c] = Math.min(CAP, s.heights[c] + amount * SPREAD[k])
  }
}
