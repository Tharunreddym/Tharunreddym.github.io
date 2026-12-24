import { FILES, pieces, typed } from './code.js'
import { drawRunner } from './runner.js'
import { drawWorld } from './world.js'

const $ = (q) => document.querySelector(q)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => t * t * (3 - 2 * t)

/** CSS matrix that maps a w by h box onto four corners: top left, top right, bottom right, bottom left. */
function corners(w, h, [a, b, c, d]) {
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0]
  const dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1]
  const z = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / z, k = (dx1 * dy3 - dx3 * dy1) / z
  const m = [(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + k * d[0]) / h, (d[1] - a[1] + k * d[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1]
  return `matrix3d(${m.map((v) => +v.toFixed(8))})`
}
$('#screen1').style.transform = corners(980, 760, [[0, 221], [486, 258], [500, 617], [0, 622]])
$('#screen2').style.transform = corners(376, 700, [[512, 265], [700, 277], [700, 617], [518, 617]])

// ---- the desk
const desk = $('#top'), panel = $('.panel'), scene = $('.scene'), hands = $('.hands'), blink = $('.blink')
const words = [...document.querySelectorAll('.words article')], pre = $('pre'), tab = $('.tab'), side = $('#screen2')
const files = FILES.map((f) => ({ ...f, list: pieces(f.code) }))
let shown = '', count = -1, keyAt = 0, pose = 0, intro = 0, nextBlink = 2500, cam = null

function typeAt(step, part, now) {
  const f = files[step], total = f.code.length
  if (step === 0) { intro = still ? total : Math.min(total, intro + (now > 500 ? 0.32 : 0)); part = Math.max(part, intro / total) }
  const n = Math.round(clamp(part) * total)
  if (shown !== f.name) { shown = f.name; tab.textContent = f.name; side.textContent = f.side; count = -1; words.forEach((w, i) => { w.classList.toggle('on', i === step); w.inert = i !== step }) }
  if (n !== count) {
    pre.innerHTML = typed(f.list, n); count = n
    const caret = pre.lastElementChild
    pre.style.transform = `translateY(${Math.min(0, 640 - caret.offsetTop - caret.offsetHeight)}px)`
    if (now - keyAt > 75 && !still) { pose = 1 + ((pose + 2) % 7); keyAt = now; hands.style.backgroundPositionX = `${-300 * pose}px` }
  } else if (pose && now - keyAt > 170) { pose = 0; hands.style.backgroundPositionX = '0' }
}

function look(step, part) {
  const W = panel.clientWidth, H = panel.clientHeight, phone = innerWidth <= 820
  const wide = { y: phone ? 520 : 591, w: phone ? 1180 : 1331 }, close = { y: phone ? 560 : 525, w: phone ? 1010 : 1040 }
  const t = step === 0 ? ease(clamp((part - 0.62) / 0.38)) : 1
  const s = Math.max(W / (wide.w + (close.w - wide.w) * t), W / 1331, H / 1182)
  // Keep the monitor's left edge in view, unless that would push his face out
  const x = clamp(-Math.max(0, 1010 * s - W), W - 1331 * s, 0), y = clamp(H / 2 - (wide.y + (close.y - wide.y) * t) * s, H - 1182 * s, 0)
  const next = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`
  if (next !== cam) scene.style.transform = cam = next
}

// ---- the run
const path = $('#path'), [canvas, front] = document.querySelectorAll('#path canvas'), ctx = canvas.getContext('2d'), fx = front.getContext('2d'), signs = [...document.querySelectorAll('#path li')]
let cw = 0, ch = 0, power = 0, lastDist = null, phase = 0, facing = 1
const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); cw = r.width; ch = r.height; for (const c of [ctx, fx]) { c.canvas.width = cw * d; c.canvas.height = ch * d; c.setTransform(d, 0, 0, d, 0, 0) } }
new ResizeObserver(size).observe(canvas)

function run(t, dt) {
  const gap = Math.max(cw * 0.78, 480), at = cw * (cw < 820 ? 0.3 : 0.27)
  const dist = t * gap * (signs.length + 0.15)
  const move = lastDist === null ? 0 : dist - lastDist
  lastDist = dist
  const want = clamp(Math.abs(move) / Math.max(dt, 8) / 0.75)
  power += (want - power) * (want > power ? 0.25 : 0.07)
  if (power < 0.004) power = 0
  if (Math.abs(move) > 0.4) facing = Math.sign(move)
  const tall = Math.min(ch * 0.38, 400)
  phase += Math.abs(move) / (tall * 0.21)
  const ground = drawWorld(ctx, cw, ch, t, dist, power)
  fx.clearRect(0, 0, cw, ch); fx.save(); fx.translate(at, 0); fx.scale(facing, 1)
  drawRunner(fx, 0, ground + 14, tall, phase, still ? 0 : power); fx.restore()
  signs.forEach((el, i) => { const x = at + (i + 0.62) * gap - dist; el.style.transform = `translateX(${x.toFixed(1)}px)`; el.style.visibility = x > cw + 40 || x < -420 ? 'hidden' : 'visible' })
}

let last = 0
function tick(now) {
  const dt = now - last; last = now
  const H = innerHeight, d = desk.getBoundingClientRect(), p = path.getBoundingClientRect()
  if (d.bottom > 0) {
    const f = clamp(-d.top / (d.height - H)) * files.length, step = Math.min(files.length - 1, Math.floor(f)), part = f - step
    typeAt(step, step === 0 ? part / 0.6 : (part - 0.06) / 0.66, now); look(step, part)
    if (!still && now > nextBlink) { blink.style.opacity = 1; if (now > nextBlink + 120) { blink.style.opacity = 0; nextBlink = now + 2200 + Math.random() * 3200 } }
  }
  const t = clamp(-p.top / (p.height - H))
  if (p.top < H && p.bottom > 0 && cw) run(t, dt)
  document.body.classList.toggle('past', scrollY > H * 0.8)
  document.body.classList.toggle('day', p.top < 0 && t > 0.55)
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
