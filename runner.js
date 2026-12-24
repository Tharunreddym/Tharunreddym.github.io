// The running character: Tharun's drawn head on a body made of jointed strokes.
const INK = '#17131f', SUIT = '#2a2532', FOLD = '#4a4256', TROUSER = '#231f2b', SKIN = '#f0a674'
const load = (src) => Object.assign(new Image(), { src })
const head = load('img/head.webp'), line = load('img/headline.webp')

export const headReady = () => head.complete && line.complete

const reach = (p, angle, len) => [p[0] + Math.sin(angle) * len, p[1] + Math.cos(angle) * len]

/** x, y is the ground under him. `power` 0 stands, 1 runs flat out. Units are 1/100 of his height. */
export function drawRunner(c, x, y, size, phase, power) {
  const u = size / 100, s = Math.sin(phase), k = Math.cos(phase)
  const lean = 0.05 + 0.2 * power
  const hop = power * (2 + 5 * Math.abs(k))
  const hip = [0, -33 + (power * 3) - hop]
  const neck = [Math.sin(lean) * 25, hip[1] - Math.cos(lean) * 25]
  const leg = (sin, cos) => {
    const thigh = power * (0.95 * sin + 0.22)
    const shin = thigh - power * (0.3 + 1.35 * Math.max(0, cos))
    const knee = reach(hip, thigh, 15), foot = reach(knee, shin, 14.5)
    return { knee, foot, toe: reach(foot, shin + Math.PI / 2 - 0.12, 6.5) }
  }
  const arm = (sin, from) => {
    const up = lean * 0.4 - power * 1.05 * sin - 0.06
    const low = up + 0.12 + power * 1.45
    const elbow = reach(from, up, 11), hand = reach(elbow, low, 10.5)
    return { from, elbow, hand }
  }
  const near = leg(s, k), far = leg(-s, -k)
  const top = [neck[0] - 0.5, neck[1] + 4.5]
  const armN = arm(s, [top[0] - 1, top[1]]), armF = arm(-s, [top[0] + 3, top[1]])
  const flap = power * (5 + 2 * Math.sin(phase * 2))

  c.save(); c.translate(x, y); c.scale(u, u)
  // shadow on the ground
  c.fillStyle = 'rgba(23,19,31,.3)'; c.beginPath(); c.ellipse(1, 1.5, 17 - hop * 0.7, 2.2, 0, 0, 7); c.fill()
  c.lineCap = c.lineJoin = 'round'
  const stroke = (pts, w, col) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke() }
  const jacket = () => {
    c.beginPath()
    c.moveTo(neck[0] - 7, neck[1] + 1.5); c.lineTo(neck[0] + 6.5, neck[1] + 1.5)
    c.quadraticCurveTo(hip[0] + 11, (hip[1] + neck[1]) / 2, hip[0] + 7.5, hip[1] + 4)
    c.lineTo(hip[0] - 5 - flap, hip[1] + 5 - flap * 0.5)
    c.quadraticCurveTo(hip[0] - 7.5, (hip[1] + neck[1]) / 2, neck[0] - 7, neck[1] + 1.5); c.closePath()
  }
  const hx = neck[0] + 1.5, hy = neck[1] + 5, H = 47, hs = H / 333
  const headAt = (img, pad) => { c.save(); c.translate(hx, hy); c.rotate(power * (0.05 + 0.03 * Math.sin(phase * 2))); if (img.complete) c.drawImage(img, (-150 - pad) * hs, (-333 - pad) * hs, img.naturalWidth * hs, img.naturalHeight * hs); c.restore() }
  const limbs = (extra, paint) => {
    const L = (l) => { stroke([hip, l.knee, l.foot], 7 + extra, paint || TROUSER); stroke([l.foot, l.toe], 5 + extra, paint || '#fff') }
    const A = (a) => { stroke([a.from, a.elbow, a.hand], 6 + extra, paint || SUIT); c.fillStyle = paint || SKIN; c.beginPath(); c.arc(...reach(a.elbow, Math.atan2(a.hand[0] - a.elbow[0], a.hand[1] - a.elbow[1]), 13), 3 + extra / 2, 0, 7); c.fill() }
    return { L, A }
  }
  // white sticker edge, so he reads on any sky
  const W = limbs(5.2, '#fff'); W.A(armF); W.L(far); W.L(near)
  jacket(); c.lineWidth = 5.2; c.strokeStyle = c.fillStyle = '#fff'; c.stroke(); c.fill(); W.A(armN); headAt(line, 14)
  // ink edge, then color, back to front
  const I = limbs(1.9, INK), C = limbs(0)
  I.A(armF); C.A(armF); I.L(far); C.L(far); I.L(near); C.L(near)
  for (const l of [far, near]) stroke([[l.foot[0], l.foot[1] + 2.4], [l.toe[0], l.toe[1] + 2.2]], 1.3, '#ffc061')
  jacket(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = SUIT; c.fill()
  stroke([[neck[0] + 3.4, neck[1] + 5], [hip[0] + 4.6, hip[1] - 7]], 1, FOLD)
  stroke([[hip[0] - 3, hip[1] - 9], [hip[0] - 4 - flap * 0.6, hip[1] + 1]], 0.9, FOLD)
  // neck and open collar
  stroke([[neck[0] + 1, neck[1] + 3], [neck[0] + 2, neck[1] - 4]], 7.5, INK); stroke([[neck[0] + 1, neck[1] + 2.5], [neck[0] + 2, neck[1] - 4]], 6, '#cf8258')
  headAt(head, 0)
  I.A(armN); C.A(armN)
  stroke([armN.from, armN.elbow], 0.9, FOLD)
  const w = reach(armN.elbow, Math.atan2(armN.hand[0] - armN.elbow[0], armN.hand[1] - armN.elbow[1]), 10)
  c.fillStyle = '#d9dbe6'; c.strokeStyle = INK; c.lineWidth = 0.7; c.beginPath(); c.arc(w[0], w[1], 1.9, 0, 7); c.fill(); c.stroke()
  c.restore()
}
