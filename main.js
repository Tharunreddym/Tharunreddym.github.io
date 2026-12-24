import { FILES, pieces, typed } from './code.js?v=4'
import { drawRunner, headReady } from './runner.js?v=3'
import { drawWorld } from './world.js?v=3'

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

/** Shows one frame of a picture strip. The strip is decoded first, so no browser flashes an empty frame. */
function strip(canvas, src, w, h) {
  const c = canvas.getContext('2d'), img = new Image()
  let ready = false, now = -1
  img.src = src
  img.decode().then(() => { ready = true }, () => {})
  return (n) => {
    if (!ready || n === now) return
    now = n; c.clearRect(0, 0, w, h)
    if (n >= 0) c.drawImage(img, n * w, 0, w, h, 0, 0, w, h)
  }
}
const handFrame = strip(hands, 'img/hands.webp', 300, 180), lidFrame = strip(blink, 'img/blink.webp', 440, 180)
const files = FILES.map((f) => ({ ...f, list: pieces(f.code) }))
let shown = '', count = -1, keyAt = 0, pose = 0, intro = 0, nextBlink = 2500, cam = null

function typeAt(step, part, now, dt) {
  const f = files[step], total = f.code.length
  if (step === 0) { intro = Math.min(total, intro + (now > 500 ? dt * 0.019 : 0)); part = Math.max(part, intro / total) }
  const n = Math.round(clamp(part) * total)
  if (shown !== f.name) { shown = f.name; tab.textContent = f.name; side.textContent = f.side; count = -1; words.forEach((w, i) => { w.classList.toggle('on', i === step); w.inert = i !== step }) }
  if (n !== count) {
    pre.innerHTML = typed(f.list, n); count = n
    const caret = pre.lastElementChild
    pre.style.transform = `translateY(${Math.min(0, 640 - caret.offsetTop - caret.offsetHeight)}px)`
    if (now - keyAt > 75) { pose = 1 + ((pose + 2) % 7); keyAt = now; handFrame(pose) }
  } else if (pose && now - keyAt > 170) { pose = 0; handFrame(-1) }
}

function look(step, part) {
  const W = panel.clientWidth, H = panel.clientHeight, phone = innerWidth <= 820
  const wide = { y: phone ? 520 : 591, w: phone ? 1180 : 1331 }, close = { y: phone ? 560 : 525, w: phone ? 1010 : 1040 }
  const t = still ? 0 : step === 0 ? ease(clamp((part - 0.62) / 0.38)) : 1
  const s = Math.max(W / (wide.w + (close.w - wide.w) * t), W / 1331, H / 1182)
  // Keep the monitor's left edge in view, unless that would push his face out
  const x = clamp(-Math.max(0, 1010 * s - W), W - 1331 * s, 0), y = clamp(H / 2 - (wide.y + (close.y - wide.y) * t) * s, H - 1182 * s, 0)
  const next = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`
  if (next !== cam) scene.style.transform = cam = next
}

// ---- the run
const path = $('#path'), canvas = $('#path canvas'), front = $('.runner'), signs = [...document.querySelectorAll('#path li')]
const ctx = canvas.getContext('2d', { alpha: false }), fx = front.getContext('2d')
let cw = 0, ch = 0, tall = 0, boxW = 0, boxH = 0, place = null, power = 0, rush = 0, phase = 0, facing = 1, stale = true
function size() {
  cw = canvas.clientWidth; ch = canvas.clientHeight; tall = Math.min(ch * 0.38, 400)
  // The street is flat color, so it gets a fixed pixel budget. The runner stays sharp in a small canvas of his own.
  const d = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(1.8e6 / (cw * ch))))
  canvas.width = Math.round(cw * d); canvas.height = Math.round(ch * d); ctx.setTransform(d, 0, 0, d, 0, 0)
  boxW = Math.ceil(tall * 1.1); boxH = Math.ceil(tall * 1.3)
  const r = Math.min(devicePixelRatio, 2)
  front.width = boxW * r; front.height = boxH * r; front.style.width = `${boxW}px`; front.style.height = `${boxH}px`; fx.setTransform(r, 0, 0, r, 0, 0)
  stale = true
}
new ResizeObserver(size).observe(canvas)

function run(t, dt) {
  const gap = Math.max(cw * 0.78, 480), at = cw * (cw < 820 ? 0.3 : 0.27), span = gap * (signs.length + 0.15)
  // He follows the scroll position smoothly. Wheels jump and trackpads creep, and both should look like running.
  if (place === null || Math.abs(t - place) * span > cw * 2.5) { place = t; stale = true }
  const before = place
  place += (t - place) * (1 - Math.exp(-dt / 90))
  if (Math.abs(t - place) * span < 0.3) place = t
  const move = (place - before) * span, speed = Math.abs(move) / dt
  const goal = clamp(speed / 0.1)
  power += (goal - power) * (1 - Math.exp(-dt / (goal > power ? 80 : 260)))
  rush += (clamp((speed - 0.5) / 1.6) - rush) * (1 - Math.exp(-dt / 160))
  if (goal === 0 && power < 0.01) power = 0
  if (goal === 0 && rush < 0.01) rush = 0
  if (!move && !power && !rush && !stale) return
  if (speed > 0.03) facing = Math.sign(move)
  phase += Math.min(Math.abs(move) / (tall * 0.21), dt * 0.018)
  stale = !headReady()
  const dist = place * span, ground = drawWorld(ctx, cw, ch, place, dist, still ? 0 : rush)
  fx.clearRect(0, 0, boxW, boxH); fx.save(); fx.translate(boxW / 2, boxH - tall * 0.08); fx.scale(facing, 1)
  drawRunner(fx, 0, 0, tall, phase, power); fx.restore()
  front.style.transform = `translate(${Math.round(at - boxW / 2)}px,${Math.round(ground + 14 - boxH + tall * 0.08)}px)`
  signs.forEach((el, i) => { const x = at + (i + 0.62) * gap - dist; el.style.transform = `translateX(${x.toFixed(1)}px)`; el.style.visibility = x > cw + 40 || x < -420 ? 'hidden' : 'visible' })
}

let last = 0
function tick(now) {
  const dt = clamp(now - last, 1, 100); last = now
  const H = innerHeight, d = desk.getBoundingClientRect(), p = path.getBoundingClientRect()
  if (d.bottom > 0) {
    const f = clamp(-d.top / (d.height - H)) * files.length, step = Math.min(files.length - 1, Math.floor(f)), part = f - step
    typeAt(step, step === 0 ? part / 0.6 : (part - 0.06) / 0.66, now, dt); look(step, part)
    if (now > nextBlink) {
      const b = now - nextBlink
      lidFrame(b < 45 ? 0 : b < 135 ? 1 : b < 185 ? 0 : -1)
      if (b >= 185) nextBlink = now + 2200 + Math.random() * 3200
    }
  }
  const t = clamp(-p.top / (p.height - H))
  if (p.top < H && p.bottom > 0 && cw) run(t, dt)
  document.body.classList.toggle('past', scrollY > H * 0.8)
  document.body.classList.toggle('day', p.top < 0 && t > 0.55)
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
