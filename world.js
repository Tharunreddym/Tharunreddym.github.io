// The street he runs along, from night to morning. Everything is placed by distance, so scrolling back runs it backwards.
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const css = (a) => `rgb(${a})`
const SKY = [[[75, 63, 120], [120, 84, 140]], [[122, 84, 146], [240, 150, 120]], [[150, 170, 215], [255, 214, 160]], [[150, 203, 235], [207, 230, 245]]]
const at = (list, t, n) => { const f = Math.min(t, 0.9999) * (list.length - 1), i = Math.floor(f); return mix(list[i][n], list[i + 1][n], f - i) }
const rnd = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v) }

export function drawWorld(c, w, h, t, dist, speed) {
  const ground = h * 0.84
  const g = c.createLinearGradient(0, 0, 0, ground)
  const top = at(SKY, t, 0), low = at(SKY, t, 1)
  g.addColorStop(0, css(top)); g.addColorStop(1, css(low)); c.fillStyle = g; c.fillRect(0, 0, w, h)
  const night = Math.max(0, 1 - t * 2.4)
  c.fillStyle = `rgba(255,255,255,${night})`
  if (night) for (let i = 0; i < 70; i++) c.fillRect(rnd(i) * w, rnd(i + 99) * ground * 0.7, 2 + (i % 3 === 0), 2 + (i % 3 === 0))
  // sun
  c.fillStyle = css(mix([255, 176, 110], [255, 240, 200], t)); c.beginPath(); c.arc(w * 0.76, ground + h * 0.1 - t * h * 0.62, h * 0.09, 0, 7); c.fill()

  const layer = (rate, step, tone, minH, maxH, win) => {
    const off = dist * rate, first = Math.floor(off / step) - 1
    for (let i = first; i * step - off < w + step; i++) {
      const bx = i * step - off, bh = h * (minH + rnd(i * 3.3 + rate * 50) * (maxH - minH)), bw = step * (0.72 + rnd(i + 7) * 0.32)
      c.fillStyle = css(tone); c.fillRect(bx, ground - bh, bw, bh)
      if (win && night > 0.02) {
        c.fillStyle = `rgba(255,192,97,${night * 0.85})`
        for (let a = 0; a < 4; a++) for (let b = 0; b < 7; b++) if (rnd(i * 31 + a * 7 + b) > 0.62 && 24 + b * 30 < bh - 20) c.fillRect(bx + bw * (0.14 + a * 0.2), ground - bh + 20 + b * 30, bw * 0.09, 13)
      }
    }
  }
  layer(0.12, 150, mix(low, [70, 66, 120], 0.42), 0.16, 0.42)
  layer(0.3, 210, mix(low, [44, 38, 84], 0.7), 0.1, 0.32, true)
  // trees
  const off = dist * 0.62
  for (let i = Math.floor(off / 330) - 1; i * 330 - off < w + 200; i++) {
    const x = i * 330 - off + rnd(i) * 90, r = h * (0.055 + rnd(i + 3) * 0.03)
    const leaf = mix([44, 52, 82], [120, 152, 52], t), dark = mix([32, 36, 66], [84, 116, 44], t)
    c.fillStyle = css(mix([26, 22, 40], [88, 60, 44], t)); c.fillRect(x - 5, ground - r * 2.6, 10, r * 2.6)
    for (const [dx, dy, s, col] of [[-0.6, -2.7, 0.9, dark], [0.65, -2.8, 0.85, dark], [0, -3.4, 1.1, leaf], [0.2, -2.6, 0.8, leaf]]) { c.fillStyle = css(col); c.beginPath(); c.arc(x + dx * r, ground + dy * r, r * s, 0, 7); c.fill() }
  }
  // pavement
  c.fillStyle = css(mix([52, 44, 78], [196, 190, 200], t)); c.fillRect(0, ground, w, h - ground)
  c.fillStyle = '#17131f'; c.fillRect(0, ground - 2, w, 4)
  c.fillStyle = css(mix([86, 74, 122], [232, 228, 234], t))
  for (let x = -(dist % 180); x < w; x += 180) c.fillRect(x, ground + (h - ground) * 0.52, 96, 7)
  // speed lines
  if (speed > 0.35) {
    c.fillStyle = `rgba(255,255,255,${(speed - 0.35) * 0.75})`
    for (let i = 0; i < 16; i++) { const y = h * 0.3 + rnd(i) * h * 0.46, l = 90 + rnd(i + 5) * 260, x = w - ((dist * (1.6 + rnd(i + 1)) + rnd(i + 9) * w * 2) % (w + l + 200)); c.fillRect(x, y, l, 2 + (i % 3)) }
  }
  return ground
}
