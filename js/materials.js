// The materials, all drawn in code: Aida cloth, stranded floss, needles, beads, hoops, skeins.
import { BY_ID } from './dmc.js'

export const make = (w, h = w) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) })

// Small repeatable randomness, so a stitch looks the same every time it's drawn.
export function dice(seed) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(Math.min(255, Math.max(0, v)))).join()},${a})`
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
export const luma = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
// Darker shades keep their colour; lighter ones pick up a little warm light.
const dark = (c, k) => mix(c, [c[0] * 0.18, c[1] * 0.14, c[2] * 0.2], k)
const light = (c, k) => mix(c, [255, 252, 244], k)

// '321' or a blended needle, '3325+3756'
export const threadColors = (key) => key.split('+').map((id) => rgb(BY_ID.get(id)?.hex || '#888888'))
export const threadHex = (key) => css(threadColors(key).reduce((s, c, _, all) => s.map((v, i) => v + c[i] / all.length), [0, 0, 0]))
export const threadName = (key) => key.split('+').map((id) => BY_ID.get(id)?.name || id).join(' with ')
export const threadLabel = (key) => key.replace('+', ' + ')

// --- Aida ---------------------------------------------------------------------------------------------

export const CLOTHS = {
  white: { name: 'White', hex: '#f8f7f3' },
  antique: { name: 'Antique white', hex: '#efe6d2' },
  oatmeal: { name: 'Oatmeal', hex: '#d9c9ab' },
  sky: { name: 'Pale sky', hex: '#c9dbe6' },
  sage: { name: 'Sage', hex: '#c4d0b4' },
  rose: { name: 'Shell pink', hex: '#ecd0cc' },
  navy: { name: 'Navy', hex: '#28324f' },
  black: { name: 'Black', hex: '#25242a' },
}

const TILE = 4 // squares across one repeat of the weave
const clothCache = new Map()
// A tile of cloth, `s` pixels a square. Each square is a block of four threads by four, woven over
// and under; where blocks meet at the corners there's a hole.
export function clothTile(cloth, s) {
  const id = `${cloth}:${s}`
  if (clothCache.has(id)) return clothCache.get(id)
  const c = make(TILE * s), g = c.getContext('2d'), base = rgb(CLOTHS[cloth].hex), dim = luma(base) < 110
  const roll = dice(7)
  g.fillStyle = css(dark(base, dim ? 0.55 : 0.4))
  g.fillRect(0, 0, c.width, c.height)
  if (s < 12) {
    // Too small to see threads: just the squares.
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      g.fillStyle = css(mix(base, dark(base, 0.3), roll() * 0.12))
      g.fillRect(x * s + s * 0.08, y * s, s * 0.84, s)
      g.fillRect(x * s, y * s + s * 0.08, s, s * 0.84)
    }
  } else {
    const n = 4, gap = s * 0.045, u = (s - gap * 2) / n
    const thread = (x, y, across) => {
      // One thread passing over: round, lit from the top left.
      const long = u * 1.34, wide = u * 0.93
      const w = across ? long : wide, h = across ? wide : long
      const px = x + (u - w) / 2, py = y + (u - h) / 2
      const tone = mix(base, roll() < 0.5 ? dark(base, 0.35) : light(base, 0.5), roll() * 0.13)
      const lg = across ? g.createLinearGradient(0, py, 0, py + h) : g.createLinearGradient(px, 0, px + w, 0)
      lg.addColorStop(0, css(light(tone, dim ? 0.1 : 0.45)))
      lg.addColorStop(0.45, css(tone))
      lg.addColorStop(1, css(dark(tone, dim ? 0.38 : 0.2)))
      g.fillStyle = lg
      g.beginPath()
      g.roundRect(px, py, w, h, Math.min(w, h) * 0.42)
      g.fill()
      if (s >= 40) {
        g.strokeStyle = css(dark(tone, 0.5), 0.16)
        g.lineWidth = Math.max(0.5, s * 0.006)
        g.beginPath()
        for (let k = 1; k < 4; k++) {
          const q = k / 4 + (roll() - 0.5) * 0.1
          across ? (g.moveTo(px + w * q, py + h * 0.1), g.lineTo(px + w * (q - 0.14), py + h * 0.9)) : (g.moveTo(px + w * 0.1, py + h * q), g.lineTo(px + w * 0.9, py + h * (q - 0.14)))
        }
        g.stroke()
      }
    }
    for (let cy = 0; cy < TILE; cy++) for (let cx = 0; cx < TILE; cx++) {
      const ox = cx * s + gap, oy = cy * s + gap
      for (const over of [0, 1]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if ((i + j) % 2 === over) thread(ox + i * u, oy + j * u, over === 0)
    }
    // Threads run on between blocks along the middle of each side, so only the corners are open.
    for (let cy = 0; cy < TILE; cy++) for (let cx = 0; cx < TILE; cx++) for (const k of [1, 2]) {
      g.fillStyle = css(dark(base, dim ? 0.25 : 0.12), 0.9)
      g.fillRect(cx * s - gap * 1.2, cy * s + gap + k * u + u * 0.12, gap * 2.4, u * 0.76)
      g.fillRect(cx * s + gap + k * u + u * 0.12, cy * s - gap * 1.2, u * 0.76, gap * 2.4)
    }
  }
  // Holes at the corners.
  const r = s * 0.15
  for (let y = 0; y <= TILE; y++) for (let x = 0; x <= TILE; x++) {
    const h = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, r)
    const deep = dark(base, dim ? 0.85 : 0.78)
    h.addColorStop(0, css(deep, 0.95))
    h.addColorStop(0.55, css(deep, 0.8))
    h.addColorStop(1, css(deep, 0))
    g.fillStyle = h
    g.fillRect(x * s - r, y * s - r, r * 2, r * 2)
  }
  clothCache.set(id, c)
  return c
}

// Fills a rectangle (in squares) with cloth. ox, oy: where square (0,0) is, s: pixels a square.
const SIZES = [6, 12, 24, 48, 96, 176]
export function fillCloth(g, cloth, x, y, w, h, ox, oy, s) {
  const res = SIZES.find((v) => v >= s * 0.95) || SIZES[SIZES.length - 1]
  const p = g.createPattern(clothTile(cloth, res), 'repeat')
  p.setTransform(new DOMMatrix([s / res, 0, 0, s / res, ox, oy]))
  g.fillStyle = p
  g.fillRect(ox + x * s, oy + y * s, w * s, h * s)
}

// --- Floss -------------------------------------------------------------------------------------------------

// One strand lying along x from 0 to len, `w` wide, centred on y. Two plies twisted together, a soft
// shine along the top, pinched where it goes into the cloth.
function strand(g, len, w, y, color, seed, { pinch = 0.5, twist = 1, shine = 0.2 } = {}) {
  const roll = dice(seed)
  const black = luma(color) < 40
  const c = black ? light(color, 0.1) : color
  const half = (x) => (w / 2) * (pinch + (1 - pinch) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, x / len))), 0.42))
  const steps = 14
  const path = new Path2D()
  for (let i = 0; i <= steps; i++) path.lineTo((i / steps) * len, y - half((i / steps) * len))
  for (let i = steps; i >= 0; i--) path.lineTo((i / steps) * len, y + half((i / steps) * len))
  path.closePath()
  const body = g.createLinearGradient(0, y - w / 2, 0, y + w / 2)
  body.addColorStop(0, css(dark(c, 0.3)))
  body.addColorStop(0.2, css(c))
  body.addColorStop(0.4, css(light(c, black ? 0.2 : 0.24)))
  body.addColorStop(0.62, css(c))
  body.addColorStop(1, css(dark(c, 0.52)))
  g.fillStyle = body
  g.fill(path)
  g.save()
  g.clip(path)
  // The twist: slanting furrows with a lit edge beside each.
  const pitch = w * 0.8 * twist, lean = w * 0.75
  g.lineCap = 'round'
  for (let x = -lean + roll() * pitch; x < len + lean; x += pitch * (0.92 + roll() * 0.16)) {
    g.lineWidth = w * 0.13
    g.strokeStyle = css(dark(c, 0.72), 0.34)
    g.beginPath()
    g.moveTo(x, y + w / 2)
    g.quadraticCurveTo(x + lean * 0.35, y, x + lean, y - w / 2)
    g.stroke()
    g.lineWidth = w * 0.1
    g.strokeStyle = css(light(c, 0.6), black ? 0.16 : 0.3)
    g.beginPath()
    g.moveTo(x + w * 0.16, y + w / 2)
    g.quadraticCurveTo(x + lean * 0.35 + w * 0.16, y, x + lean + w * 0.16, y - w / 2)
    g.stroke()
  }
  // Fine cotton fibres.
  g.lineWidth = Math.max(0.4, w * 0.03)
  for (let i = 0; i < len / w * 5; i++) {
    const x = roll() * len, q = y + (roll() - 0.5) * w
    g.strokeStyle = roll() < 0.5 ? css(light(c, 0.8), 0.22) : css(dark(c, 0.8), 0.2)
    g.beginPath()
    g.moveTo(x, q)
    g.lineTo(x + w * (0.3 + roll() * 0.5), q - w * 0.16)
    g.stroke()
  }
  // Mercerised cotton shines where it arches over the cloth and darkens where it dives in.
  const along = g.createLinearGradient(0, 0, len, 0)
  along.addColorStop(0, css(dark(c, 0.9), 0.5))
  along.addColorStop(0.16, css(dark(c, 0.9), 0))
  along.addColorStop(0.3, `rgba(255,253,246,0)`)
  along.addColorStop(0.5, `rgba(255,253,246,${black ? shine * 0.7 : shine})`)
  along.addColorStop(0.7, `rgba(255,253,246,0)`)
  along.addColorStop(0.84, css(dark(c, 0.9), 0))
  along.addColorStop(1, css(dark(c, 0.9), 0.5))
  g.fillStyle = along
  g.fillRect(0, y - w, len, w * 2)
  g.restore()
}

// A leg of a cross as a small picture, PAD squares of room all round.
export const PAD = 0.3
const legCache = new Map()
export function legSprite(key, slant, strands, twisted, variant, s) {
  const id = `${key}|${slant}|${strands}|${twisted}|${variant}|${s}`
  let c = legCache.get(id)
  if (c) return c
  if (legCache.size > 900) legCache.clear()
  c = make(s * (1 + 2 * PAD))
  const g = c.getContext('2d')
  g.translate(s * PAD, s * PAD)
  // Along x from one hole to the other.
  if (slant === '\\') g.rotate(Math.PI / 4)
  else {
    g.translate(0, s)
    g.rotate(-Math.PI / 4)
  }
  const len = s * Math.SQRT2, roll = dice(variant * 77 + (slant === '/' ? 5 : 0) + key.length)
  const colors = threadColors(key)
  // Twisted floss pulls in and covers less; flat, railroaded strands spread out.
  const full = s * (strands === 1 ? 0.27 : strands === 2 ? 0.52 : 0.62) * (twisted ? 0.72 : 1)
  const w = full / (strands * 0.86 + 0.14)
  g.save()
  g.shadowColor = 'rgba(20,10,5,.5)'
  g.shadowBlur = s * 0.07
  g.shadowOffsetX = s * 0.02
  g.shadowOffsetY = s * 0.05
  g.fillStyle = css(dark(colors[0], 0.6))
  g.beginPath()
  g.ellipse(len / 2, 0, len * 0.45, full * 0.44, 0, 0, 7)
  g.fill()
  g.restore()
  for (let i = 0; i < strands; i++) {
    const y = (i - (strands - 1) / 2) * w * 0.86 + (roll() - 0.5) * w * 0.08
    strand(g, len, w * (twisted ? 1.1 : 1.04), y, colors[(i + (variant & 1)) % colors.length], variant * 31 + i * 7 + 1, { twist: twisted ? 1.5 : 1, shine: slant === '\\' ? 0.24 : 0.12 })
  }
  legCache.set(id, c)
  return c
}
export const spriteSize = (s) => (s <= 12 ? 12 : s <= 28 ? 28 : s <= 64 ? 64 : 144)

// Thread between any two points: backstitch, carries on the back, thread in the air.
export function threadLine(g, key, x1, y1, x2, y2, s, { strands = 1, shadow = true, shine = 0.16 } = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1)
  if (len < 0.5) return
  const w = s * (strands === 1 ? 0.17 : 0.2)
  g.save()
  g.translate(x1, y1)
  g.rotate(Math.atan2(y2 - y1, x2 - x1))
  if (shadow) {
    g.fillStyle = 'rgba(20,10,5,.28)'
    g.beginPath()
    g.roundRect(0, -w * strands * 0.4 + s * 0.05, len, w * strands * 0.9, w / 2)
    g.fill()
  }
  const colors = threadColors(key)
  if (s < 9) {
    g.fillStyle = css(colors[0])
    g.fillRect(0, (-w * strands) / 2, len, w * strands)
  } else for (let i = 0; i < strands; i++) strand(g, len, w, (i - (strands - 1) / 2) * w * 0.85, colors[i % colors.length], Math.round(len) + i, { pinch: 0.7, shine })
  g.restore()
}

// Loose thread through a list of points, drawn as a smooth soft cord.
export function looseThread(g, key, pts, w) {
  if (pts.length < 2) return
  const colors = threadColors(key), c = colors[0], c2 = colors[colors.length - 1]
  const trace = (dx, dy) => {
    g.beginPath()
    g.moveTo(pts[0][0] + dx, pts[0][1] + dy)
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0] + dx, pts[i][1] + dy, (pts[i][0] + pts[i + 1][0]) / 2 + dx, (pts[i][1] + pts[i + 1][1]) / 2 + dy)
    const e = pts[pts.length - 1]
    g.lineTo(e[0] + dx, e[1] + dy)
  }
  g.lineCap = g.lineJoin = 'round'
  const line = (dx, dy, width, style, dash) => {
    trace(dx, dy)
    g.setLineDash(dash || [])
    g.lineWidth = width
    g.strokeStyle = style
    g.stroke()
  }
  g.save()
  line(w * 0.5, w * 0.9, w * 1.1, 'rgba(20,10,5,.22)')
  line(0, 0, w, css(dark(c, 0.45)))
  line(0, 0, w * 0.74, css(luma(c) < 40 ? light(c, 0.14) : c))
  line(-w * 0.05, -w * 0.12, w * 0.34, css(light(c2, luma(c2) < 40 ? 0.22 : 0.26), 0.75))
  if (w > 4) {
    // The twist, laid across the cord all the way along.
    const at = []
    for (let i = 0; i < pts.length - 1; i++) {
      const a = i ? [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2] : pts[0]
      const m = i ? pts[i - 1 + 1] : pts[0]
      const e = i < pts.length - 2 ? [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2] : pts[i + 1]
      const n = Math.max(2, Math.round(Math.hypot(e[0] - a[0], e[1] - a[1]) / (w * 0.42)))
      for (let k = 0; k < n; k++) {
        const u = k / n, v = 1 - u
        at.push([v * v * a[0] + 2 * u * v * m[0] + u * u * e[0], v * v * a[1] + 2 * u * v * m[1] + u * u * e[1]])
      }
    }
    g.setLineDash([])
    for (const [style, off, width] of [[css(dark(c, 0.75), 0.38), 0, 0.13], [css(light(c2, 0.6), luma(c2) < 40 ? 0.18 : 0.3), 0.16, 0.1]]) {
      g.strokeStyle = style
      g.lineWidth = w * width
      g.beginPath()
      for (let i = 1; i < at.length; i++) {
        const [x, y] = at[i], q = Math.atan2(y - at[i - 1][1], x - at[i - 1][0]), z = q + 0.95
        const X = x + Math.cos(q) * w * off, Y = y + Math.sin(q) * w * off
        g.moveTo(X - Math.cos(z) * w * 0.44, Y - Math.sin(z) * w * 0.44)
        g.lineTo(X + Math.cos(z) * w * 0.44, Y + Math.sin(z) * w * 0.44)
      }
      g.stroke()
    }
  }
  g.restore()
}

// --- Beads ----------------------------------------------------------------------------------------------------

export function bead(g, key, x, y, r) {
  const c = threadColors(key)[0]
  g.save()
  g.shadowColor = 'rgba(10,5,0,.5)'
  g.shadowBlur = r * 0.5
  g.shadowOffsetX = r * 0.15
  g.shadowOffsetY = r * 0.3
  const b = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
  b.addColorStop(0, css(light(c, 0.7)))
  b.addColorStop(0.35, css(light(c, 0.12)))
  b.addColorStop(0.75, css(dark(c, 0.25)))
  b.addColorStop(1, css(dark(c, 0.55)))
  g.fillStyle = b
  g.beginPath()
  g.ellipse(x, y, r, r * 0.88, -0.78, 0, 7)
  g.fill()
  g.restore()
  g.fillStyle = 'rgba(15,8,5,.55)'
  g.beginPath()
  g.ellipse(x + r * 0.08, y - r * 0.02, r * 0.2, r * 0.28, 0.78, 0, 7)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,.85)'
  g.beginPath()
  g.ellipse(x - r * 0.4, y - r * 0.42, r * 0.2, r * 0.12, -0.78, 0, 7)
  g.fill()
}

// --- Needles ----------------------------------------------------------------------------------------------------

export const NEEDLES = {
  nickel: { name: 'Nickel', stops: ['#6d7278', '#f4f7fa', '#a9afb6', '#54585e'], need: 0 },
  gold: { name: 'Gold-plated', stops: ['#8a6415', '#fff0b8', '#dcae45', '#76520c'], need: 250 },
  rose: { name: 'Rose gold', stops: ['#8d5244', '#ffe0d2', '#d99a85', '#7a4336'], need: 1000 },
  titanium: { name: 'Rainbow titanium', stops: ['#5b3f98', '#d7e6ff', '#d77ab0', '#2d7f8c'], along: ['#e0a43a', '#d4588c', '#7a55c8', '#2f8fc4', '#3bb08a'], need: 2500 },
  midnight: { name: 'Midnight', stops: ['#17181d', '#8a90a0', '#3b3e49', '#0b0c0f'], need: 5000 },
}

// A blunt tapestry needle, tip at (x, y), lying back along `angle`.
export function needle(g, finish, x, y, angle, len, { lift = 0.5, hide = 0 } = {}) {
  const f = NEEDLES[finish] || NEEDLES.nickel, w = len * 0.05
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  const body = () => {
    g.beginPath()
    g.moveTo(hide, -w * 0.3)
    g.quadraticCurveTo(hide - w * 0.4, 0, hide, w * 0.3)
    g.lineTo(len * 0.2, w * 0.5)
    g.lineTo(len * 0.72, w * 0.5)
    g.quadraticCurveTo(len * 0.8, w * 0.95, len * 0.93, w * 0.8)
    g.quadraticCurveTo(len * 1.01, w * 0.5, len, 0)
    g.quadraticCurveTo(len * 1.01, -w * 0.5, len * 0.93, -w * 0.8)
    g.quadraticCurveTo(len * 0.8, -w * 0.95, len * 0.72, -w * 0.5)
    g.lineTo(len * 0.2, -w * 0.5)
    g.closePath()
    g.moveTo(len * 0.955, 0)
    g.ellipse(len * 0.87, 0, len * 0.085, w * 0.36, 0, 0, 7)
  }
  g.save()
  g.shadowColor = `rgba(20,10,5,${0.45 - lift * 0.15})`
  g.shadowBlur = w * (0.7 + lift)
  g.shadowOffsetX = w * lift * 1.6
  g.shadowOffsetY = w * (0.6 + lift * 2.4)
  body()
  g.fillStyle = f.stops[2]
  g.fill('evenodd')
  g.restore()
  if (f.along) {
    const a = g.createLinearGradient(0, 0, len, 0)
    f.along.forEach((c, i) => a.addColorStop(i / (f.along.length - 1), c))
    body()
    g.fillStyle = a
    g.fill('evenodd')
    g.globalAlpha = 0.55
  }
  const across = g.createLinearGradient(0, -w * 0.8, 0, w * 0.8)
  f.stops.forEach((c, i) => across.addColorStop([0, 0.36, 0.6, 1][i], c))
  body()
  g.fillStyle = across
  g.fill('evenodd')
  g.restore()
}
// Where the eye is, for the thread to go through.
export const eyeOf = (x, y, angle, len) => [x + Math.cos(angle) * len * 0.87, y + Math.sin(angle) * len * 0.87]

// --- Hoops ------------------------------------------------------------------------------------------------------------

export const HOOPS = {
  round: { name: 'Round', need: 0 },
  oval: { name: 'Oval', need: 0 },
  square: { name: 'Square', need: 1 },
  hexagon: { name: 'Hexagon', need: 2 },
  heart: { name: 'Heart', need: 4 },
}
export const FINISHES = {
  beech: { name: 'Beech', c: ['#e3c08e', '#c99a5e', '#a87840'], grain: 1, need: 0 },
  walnut: { name: 'Walnut', c: ['#8a5c3a', '#654026', '#472b18'], grain: 1, need: 500 },
  white: { name: 'Painted white', c: ['#ffffff', '#ece8df', '#c9c3b6'], grain: 0, need: 1500 },
  sage: { name: 'Painted sage', c: ['#a9bd9c', '#8aa07c', '#66795a'], grain: 0, need: 3000 },
  brass: { name: 'Brass', c: ['#ffeeb4', '#cf9f3d', '#8a6216'], grain: 0, need: 6000 },
}

const HEX = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3 + Math.PI / 6), Math.sin((i * Math.PI) / 3 + Math.PI / 6)])
export function hoopPath(g, shape, cx, cy, rx, ry) {
  g.beginPath()
  if (shape === 'square') g.roundRect(cx - rx, cy - ry, rx * 2, ry * 2, Math.min(rx, ry) * 0.16)
  else if (shape === 'hexagon') {
    HEX.forEach(([u, v], i) => {
      const [p, q] = HEX[(i + 5) % 6]
      const [a, b] = HEX[(i + 1) % 6]
      const k = 0.1
      g[i ? 'lineTo' : 'moveTo'](cx + (u + (p - u) * k) * rx, cy + (v + (q - v) * k) * ry)
      g.quadraticCurveTo(cx + u * rx, cy + v * ry, cx + (u + (a - u) * k) * rx, cy + (v + (b - v) * k) * ry)
    })
    g.closePath()
  } else if (shape === 'heart') {
    const X = (u) => cx + u * rx, Y = (v) => cy + v * ry
    g.moveTo(X(0), Y(1))
    g.bezierCurveTo(X(-0.5), Y(0.62), X(-1), Y(0.3), X(-1), Y(-0.28))
    g.bezierCurveTo(X(-1), Y(-0.98), X(-0.24), Y(-1.14), X(0), Y(-0.6))
    g.bezierCurveTo(X(0.24), Y(-1.14), X(1), Y(-0.98), X(1), Y(-0.28))
    g.bezierCurveTo(X(1), Y(0.3), X(0.5), Y(0.62), X(0), Y(1))
    g.closePath()
  } else g.ellipse(cx, cy, rx, ry, 0, 0, 7)
}
const tester = () => (tester.g ||= make(4).getContext('2d'))

// The smallest hoop of this shape that holds every stitch. In squares, around the design's middle.
export function fitHoop(work, shape) {
  const { chart } = work
  const pts = []
  const cx = work.W / 2, cy = work.H / 2
  const add = (x, y) => pts.push([x - cx, y - cy])
  if (chart.free) for (const [x, y] of [[work.m, work.m], [work.W - work.m, work.m], [work.m, work.H - work.m], [work.W - work.m, work.H - work.m]]) add(x, y)
  else {
    for (let y = 0; y < chart.h; y++) {
      let a = -1, b = -1
      for (let x = 0; x < chart.w; x++) if (chart.cells[y * chart.w + x] >= 0) { if (a < 0) a = x; b = x }
      if (a >= 0) for (const x of [a, b + 1]) for (const q of [y, y + 1]) add(x + work.m, q + work.m)
    }
    for (const b of chart.bs) add(b.x1 + work.m, b.y1 + work.m), add(b.x2 + work.m, b.y2 + work.m)
    for (const b of chart.beads) add(b.x + work.m + 0.5, b.y + work.m + 0.5)
  }
  const ratio = shape === 'oval' || shape === 'square' ? Math.min(1.45, Math.max(0.69, chart.w / chart.h)) : 1
  const g = tester()
  let lo = 4, hi = 200
  for (let i = 0; i < 14; i++) {
    const r = (lo + hi) / 2
    hoopPath(g, shape, 0, 0, r * Math.sqrt(ratio) * 10, (r / Math.sqrt(ratio)) * 10)
    pts.every(([x, y]) => g.isPointInPath(x * 10, y * 10)) ? (hi = r) : (lo = r)
  }
  const r = hi + 1.4
  return { cx, cy, rx: r * Math.sqrt(ratio), ry: r / Math.sqrt(ratio) }
}
// The ring itself: wood or paint, lit from the top left, with the brass screw on top.
export function hoopRing(g, shape, finish, cx, cy, rx, ry, t) {
  const f = FINISHES[finish] || FINISHES.beech
  const ring = (a, b) => {
    const p = new Path2D()
    const rec = { beginPath() {}, roundRect: (...v) => p.roundRect(...v), moveTo: (...v) => p.moveTo(...v), lineTo: (...v) => p.lineTo(...v), quadraticCurveTo: (...v) => p.quadraticCurveTo(...v), bezierCurveTo: (...v) => p.bezierCurveTo(...v), closePath: () => p.closePath(), ellipse: (...v) => { p.moveTo(v[0] + v[2], v[1]); p.ellipse(...v.slice(0, 5), 0, Math.PI * 2) } }
    hoopPath(rec, shape, cx, cy, rx + b, ry + b)
    hoopPath(rec, shape, cx, cy, rx + a, ry + a)
    return p
  }
  const whole = ring(0, t)
  g.save()
  g.shadowColor = 'rgba(25,12,4,.45)'
  g.shadowBlur = t * 0.9
  g.shadowOffsetX = t * 0.25
  g.shadowOffsetY = t * 0.5
  const lg = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry)
  lg.addColorStop(0, f.c[0])
  lg.addColorStop(0.5, f.c[1])
  lg.addColorStop(1, f.c[2])
  g.fillStyle = lg
  g.fill(whole, 'evenodd')
  g.restore()
  g.save()
  g.clip(whole, 'evenodd')
  if (f.grain) {
    const roll = dice(3)
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = i % 2 ? 'rgba(70,35,8,.2)' : 'rgba(255,235,200,.16)'
      g.lineWidth = t * (0.03 + roll() * 0.05)
      g.setLineDash([rx * (0.3 + roll()), rx * roll() * 0.4])
      g.lineDashOffset = roll() * rx
      const o = t * (0.06 + 0.1 * i)
      hoopPath(g, shape, cx, cy, rx + o, ry + o)
      g.stroke()
    }
    g.setLineDash([])
  }
  // Two rings, one inside the other: a dark seam, a lit edge, a shaded edge.
  const edge = (o, w, style) => { hoopPath(g, shape, cx, cy, rx + o * t, ry + o * t); g.lineWidth = w * t; g.strokeStyle = style; g.stroke() }
  edge(0.42, 0.05, 'rgba(40,20,5,.5)')
  edge(0.49, 0.05, 'rgba(255,250,235,.35)')
  edge(0, 0.16, 'rgba(255,250,235,.3)')
  edge(1, 0.2, 'rgba(40,20,5,.28)')
  g.restore()
  // The screw.
  const top = shape === 'heart' ? cy - ry * 0.6 - t * 0.6 : cy - ry - t, w = t * 0.85
  g.save()
  g.shadowColor = 'rgba(25,12,4,.4)'
  g.shadowBlur = t * 0.3
  g.shadowOffsetY = t * 0.15
  const br = g.createLinearGradient(0, top - w, 0, top + w * 0.4)
  br.addColorStop(0, '#fff1c0')
  br.addColorStop(0.45, '#d0a146')
  br.addColorStop(1, '#7d5714')
  g.fillStyle = br
  for (const [x, ww, hh] of [[-1.1, 0.5, 1.15], [0.6, 0.5, 1.15], [-1.7, 3.5, 0.34], [1.55, 0.62, 0.8]]) {
    g.beginPath()
    g.roundRect(cx + x * w, top - w * 0.42 - (hh * w) / 2, ww * w, hh * w, w * 0.12)
    g.fill()
  }
  g.restore()
}

// --- The skein ---------------------------------------------------------------------------------------------------------

// A pulled skein with its two paper bands, for the thread box and the cutting table.
export function skein(g, key, x, y, w, h) {
  const colors = threadColors(key), roll = dice(key.length * 91 + Math.round(colors[0][0]))
  g.save()
  const n = Math.max(5, Math.round(h / 5)), bow = h * 0.5
  g.shadowColor = 'rgba(20,10,5,.35)'
  g.shadowBlur = h * 0.12
  g.shadowOffsetY = h * 0.07
  g.fillStyle = css(dark(colors[0], 0.5))
  g.beginPath()
  g.roundRect(x, y + h * 0.04, w, h * 0.92, bow)
  g.fill()
  g.shadowColor = 'transparent'
  g.save()
  g.beginPath()
  g.roundRect(x, y + h * 0.04, w, h * 0.92, bow)
  g.clip()
  for (let i = 0; i < n; i++) {
    const q = y + h * (0.08 + (0.84 * (i + 0.5)) / n)
    looseThread(g, colors.length > 1 ? key.split('+')[i % 2] : key, [[x + 1, y + h / 2], [x + w * 0.1, q], [x + w * 0.32, y + h / 2 + (q - y - h / 2) * 0.8], [x + w * 0.5, q + (roll() - 0.5) * 2], [x + w * 0.72, y + h / 2 + (q - y - h / 2) * 0.8], [x + w * 0.9, q], [x + w - 1, y + h / 2]], (h / n) * 1.25)
  }
  g.restore()
  const band = (bx, bw, text) => {
    const p = g.createLinearGradient(0, y, 0, y + h)
    p.addColorStop(0, '#4a4540')
    p.addColorStop(0.3, '#2b2825')
    p.addColorStop(1, '#141210')
    g.fillStyle = p
    g.fillRect(bx, y + h * 0.05, bw, h * 0.9)
    if (text) {
      g.fillStyle = '#f3e7c8'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      let size = h * 0.42
      g.font = `700 ${size}px system-ui, sans-serif`
      while (g.measureText(text).width > bw * 0.88 && size > 5) g.font = `700 ${(size -= 1)}px system-ui, sans-serif`
      g.fillText(text, bx + bw / 2, y + h * 0.52)
    }
  }
  band(x + w * 0.17, w * 0.33, threadLabel(key))
  band(x + w * 0.76, w * 0.07)
  g.restore()
}

// --- Chart symbols --------------------------------------------------------------------------------------------------------

// Plain signs only: hearts, stars and arrows turn into coloured emoji on some phones.
export const SYMBOLS = [...'●■▲◆○□△◇X/+=ZHNTVLEFKASPRUYDCMWBGJQ%&@#?234567890$~<>^!*;:']
export const symbolOf = (t) => SYMBOLS[t % SYMBOLS.length]
export const inkOn = (key) => (luma(rgbOf(key)) > 140 ? '#2a211a' : '#fffaf0')
const rgbOf = (key) => threadColors(key).reduce((s, c, _, a) => s.map((v, i) => v + c[i] / a.length), [0, 0, 0])
