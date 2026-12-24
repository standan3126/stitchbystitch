// The cloth on screen: draws the work, moves the needle, and turns fingers into stitches.
// Zoom and pan are the toolbox's PanZoom; here one finger may also sew, draw or aim.
import { PanZoom } from '/shared/v1/panzoom.js'
import { bead, CLOTHS, eyeOf, fillCloth, fitHoop, hoopPath, hoopRing, inkOn, legSprite, looseThread, make, needle, PAD, spriteSize, symbolOf, threadHex, threadLine } from './materials.js'

const HOLD = 280 // ms before a still finger starts aiming (counted) or sewing on (cozy)
const MOVE = 9

// PanZoom that asks the stage first what one finger is for.
class View extends PanZoom {
  listen() {
    const el = this.el
    const local = (e) => {
      const r = el.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const seen = new Map()
    this.one = null
    el.addEventListener('pointerdown', (e) => {
      try { el.setPointerCapture(e.pointerId) } catch {}
      const [x, y] = local(e)
      seen.set(e.pointerId, { x, y })
      if (seen.size === 1) {
        this.one = { x, y, sx: x, sy: y, moved: false, what: this.want?.(x, y) || 'pan', on: false }
        if (this.one.what !== 'pan') this.timer = setTimeout(() => this.one && !this.one.moved && this.begin('hold'), HOLD)
      } else {
        clearTimeout(this.timer)
        if (this.one?.on) this.onCancel?.()
        this.one = null
        const [a, b] = [...seen.values()]
        this.grip = seen.size === 2 ? { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, s: this.s, tx: this.tx, ty: this.ty } : null
      }
    })
    el.addEventListener('pointermove', (e) => {
      const p = seen.get(e.pointerId)
      const [x, y] = local(e)
      if (!p) return this.onHover?.(x, y)
      const px = p.x, py = p.y
      p.x = x
      p.y = y
      if (this.one) {
        const o = this.one
        if (!o.moved && Math.hypot(x - o.sx, y - o.sy) > MOVE) {
          o.moved = true
          clearTimeout(this.timer)
          if (o.what !== 'pan' && o.what !== 'aim' && !o.on) this.begin('drag')
        }
        if (o.on) this.onDrag?.(x, y)
        else if (o.moved) {
          this.tx += x - px
          this.ty += y - py
          this.clamp()
          this.changed()
        }
      } else if (this.grip && seen.size === 2) {
        const [a, b] = [...seen.values()], g = this.grip
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
        const s = Math.min(this.maxS, Math.max(this.fitScale, (g.s * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(1, g.d)))
        this.tx = mx - ((g.mx - g.tx) / g.s) * s
        this.ty = my - ((g.my - g.ty) / g.s) * s
        this.s = s
        this.clamp()
        this.changed()
      }
    })
    const end = (e) => {
      if (!seen.delete(e.pointerId)) return
      clearTimeout(this.timer)
      const o = this.one
      this.one = null
      if (seen.size < 2) this.grip = null
      if (!o) return
      if (o.on) e.type === 'pointerup' ? this.onEnd?.() : this.onCancel?.()
      else if (!o.moved && e.type === 'pointerup') this.onPoint?.(o.sx, o.sy)
    }
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
    el.addEventListener('wheel', (e) => {
      e.preventDefault()
      this.zoomBy(Math.exp(-e.deltaY * 0.0025), ...local(e))
    }, { passive: false })
  }

  begin(how) {
    const o = this.one
    o.on = true
    this.onBegin?.(o.sx, o.sy, how)
  }
}

const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2)

// Everything sewn on a set of squares, painted at s pixels a square with (0,0) at (ox, oy).
export function paintWork(g, work, ox, oy, s, { x0 = 0, y0 = 0, x1 = work.W, y1 = work.H, print = false, skip } = {}) {
  const ss = spriteSize(s), pad = s * PAD, size = s + pad * 2
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(work.W, x1); y1 = Math.min(work.H, y1)
  if (print) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const t = work.want(x, y)
    const on = work.at.get(y * work.W + x)
    if (t < 0 || (work.isCross(on) && !skip?.has(on[0]))) continue
    // The printed guide: ink soaked into the weave.
    const px = ox + x * s, py = oy + y * s
    g.globalAlpha = 0.3
    g.fillStyle = threadHex(work.pal[t].key)
    g.fillRect(px + s * 0.07, py + s * 0.07, s * 0.86, s * 0.86)
    g.globalAlpha = 0.55
    g.strokeStyle = g.fillStyle
    g.lineWidth = s * 0.17
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(px + s * 0.2, py + s * 0.2); g.lineTo(px + s * 0.8, py + s * 0.8)
    g.moveTo(px + s * 0.8, py + s * 0.2); g.lineTo(px + s * 0.2, py + s * 0.8)
    g.stroke()
    g.globalAlpha = 1
  }
  const beads = []
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const list = work.at.get(y * work.W + x)
    if (!list) continue
    for (const l of list) {
      if (skip?.has(l)) continue
      const p = work.pal[l.t]
      if (p.kind === 'bead') { beads.push([p.key, x, y]); continue }
      g.drawImage(legSprite(p.key, work.slant(l), work.strands(l.t), l.tw, (x * 7 + y * 13) % 4, ss), ox + x * s - pad, oy + y * s - pad, size, size)
    }
  }
  if (print) for (const b of work.chart.bs) {
    const m = work.m
    if (b.x1 + m < x0 - 1 || b.x1 + m > x1 + 1 || b.y1 + m < y0 - 1 || b.y1 + m > y1 + 1) continue
    g.setLineDash([s * 0.18, s * 0.16])
    g.lineWidth = Math.max(1, s * 0.09)
    g.strokeStyle = threadHex(work.pal[b.t].key)
    g.globalAlpha = 0.75
    g.beginPath()
    g.moveTo(ox + (b.x1 + m) * s, oy + (b.y1 + m) * s)
    g.lineTo(ox + (b.x2 + m) * s, oy + (b.y2 + m) * s)
    g.stroke()
    g.setLineDash([])
    g.globalAlpha = 1
  }
  for (const list of work.lines.values()) for (const l of list) {
    if (skip?.has(l) || Math.max(l.ax, l.bx) < x0 - 1 || Math.min(l.ax, l.bx) > x1 + 1 || Math.max(l.ay, l.by) < y0 - 1 || Math.min(l.ay, l.by) > y1 + 1) continue
    threadLine(g, work.pal[l.t].key, ox + l.ax * s, oy + l.ay * s, ox + l.bx * s, oy + l.by * s, s, { strands: work.strands(l.t) })
  }
  if (print) for (const b of work.chart.beads) {
    const x = b.x + work.m, y = b.y + work.m
    if (x < x0 || y < y0 || x >= x1 || y >= y1 || work.hasBead(y * work.W + x)) continue
    g.lineWidth = Math.max(1, s * 0.07)
    g.strokeStyle = threadHex(work.pal[b.t].key)
    g.beginPath()
    g.arc(ox + (x + 0.5) * s, oy + (y + 0.5) * s, s * 0.3, 0, 7)
    g.stroke()
  }
  for (const [key, x, y] of beads) bead(g, key, ox + (x + 0.5) * s, oy + (y + 0.5) * s, s * 0.44)
}

// The back of the work: straight carries from hole to hole, and the ends woven under.
export function paintBack(g, work, ox, oy, s) {
  const last = {}
  const w = Math.max(1, s * 0.17)
  for (const l of work.legs) {
    const key = work.pal[l.t].key, p = last[l.t]
    const at = (x, y) => [ox + x * s, oy + y * s]
    if (p && !l.cut) threadLine(g, key, ...at(p.bx, p.by), ...at(l.ax, l.ay), s, { strands: work.strands(l.t), shadow: s > 14 })
    else if (l.cut) {
      // A new length: the end tucked beside the first stitch.
      const [x, y] = at(l.ax, l.ay), k = (l.ax * 5 + l.ay * 3) % 4
      looseThread(g, key, [[x, y], [x + s * (k - 1.5), y + s * 0.4], [x + s * (k - 1.5) * 1.6, y + s * (k % 2 ? 0.9 : -0.6)]], w)
      if (p) {
        const [a, b] = at(p.bx, p.by)
        looseThread(g, key, [[a, b], [a - s * 0.8, b + s * 0.3], [a - s * 1.5, b - s * 0.3]], w)
      }
    }
    last[l.t] = l
  }
}

export function paintMarks(g, marks, ox, oy, s, washed = 0) {
  g.lineCap = g.lineJoin = 'round'
  for (const m of marks) {
    const a = m.k === 'pencil' ? 0.5 - washed * 0.32 : 0.62 * (1 - washed)
    if (a <= 0.01) continue
    g.strokeStyle = m.k === 'pencil' ? `rgba(70,68,72,${a})` : `rgba(40,120,205,${a})`
    g.lineWidth = Math.max(1, s * (m.k === 'pencil' ? 0.08 : 0.14))
    g.beginPath()
    for (let i = 0; i < m.p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](ox + m.p[i] * s, oy + m.p[i + 1] * s)
    if (m.p.length === 2) g.lineTo(ox + m.p[0] * s + 0.1, oy + m.p[1] * s)
    g.stroke()
  }
}

// A finished (or half-finished) piece as one picture, in its hoop.
export function portrait(work, size, { hoop = true, print = false, marks = false, table = null } = {}) {
  const f = fitHoop(work, work.hoop)
  const t = hoop ? Math.max(1.6, f.rx * 0.085) : 0
  const room = hoop ? t * 1.75 + 0.6 : 0
  const w = (f.rx + room) * 2, h = (f.ry + room) * 2 + t * 1.2
  const s = size / Math.max(w, h)
  const c = make(w * s, h * s), g = c.getContext('2d')
  const ox = c.width / 2 - f.cx * s, oy = c.height / 2 + t * 0.6 * s - f.cy * s
  if (table) { g.fillStyle = table; g.fillRect(0, 0, c.width, c.height) }
  const X = ox + f.cx * s, Y = oy + f.cy * s
  g.save()
  hoopPath(g, work.hoop, X, Y, f.rx * s, f.ry * s)
  g.clip()
  fillCloth(g, work.cloth, f.cx - f.rx - 1, f.cy - f.ry - 1, f.rx * 2 + 2, f.ry * 2 + 2, ox, oy, s)
  if (marks) paintMarks(g, work.marks, ox, oy, s)
  paintWork(g, work, ox, oy, s, { print })
  g.restore()
  if (hoop) {
    // The ring's shadow falls on the cloth inside it.
    g.save()
    hoopPath(g, work.hoop, X, Y, f.rx * s, f.ry * s)
    g.clip()
    g.shadowColor = 'rgba(30,15,5,.5)'
    g.shadowBlur = t * s * 0.6
    g.shadowOffsetX = t * s * 0.15
    g.shadowOffsetY = t * s * 0.25
    g.lineWidth = t * s * 0.4
    g.strokeStyle = '#6b4a2a'
    hoopPath(g, work.hoop, X, Y, (f.rx + t * 0.2) * s, (f.ry + t * 0.2) * s)
    g.stroke()
    g.restore()
    hoopRing(g, work.hoop, work.finish, X, Y, f.rx * s, f.ry * s, t * s)
  }
  c.meta = { ox, oy, s, f, t }
  return c
}

export class Stage {
  constructor(canvas, hooks) {
    this.el = canvas
    this.g = canvas.getContext('2d')
    this.hooks = hooks
    this.anims = []
    this.queue = []
    this.sel = 0
    this.tool = 'needle'
    this.pen = 'blue'
    this.speed = 1
    this.finish = 'nickel'
    this.table = '#cdbb9d'
    this.show = [] // squares or legs pointed out by Look it over
    this.view = new View(canvas, { width: 10, height: 10, maxZoom: 14, maxScale: 84, pad: 60, margin: 0.98, onChange: () => this.redraw() })
    const v = this.view
    v.want = (x, y) => this.want(x, y)
    v.onPoint = (x, y) => this.point(x, y)
    v.onBegin = (x, y, how) => this.begin(x, y, how)
    v.onDrag = (x, y) => this.drag(x, y)
    v.onEnd = () => this.end(false)
    v.onCancel = () => this.end(true)
    v.onHover = (x, y) => {
      if (this.work?.mode !== 'counted' || this.tool !== 'needle' || matchMedia('(hover: none)').matches) return
      this.hover = this.hole(x, y)
      this.redraw()
    }
    new ResizeObserver(() => this.resize()).observe(canvas)
  }

  open(work) {
    this.work = work
    this.back = false
    this.anims = []
    this.queue = []
    this.show = []
    this.hover = this.aim = null
    this.fitHoop()
    this.cache = null
    const b = this.box
    this.view.setContent(b.w, b.h)
    this.resize()
    this.rebuild()
    this.view.fit()
  }

  fitHoop() {
    const f = (this.hoop = fitHoop(this.work, this.work.hoop))
    f.t = Math.max(1.5, Math.min(3, f.rx * 0.08))
    const p = f.t + 1.2
    this.box = { x: f.cx - f.rx - p, y: f.cy - f.ry - p - f.t * 0.7, w: (f.rx + p) * 2, h: (f.ry + p) * 2 + f.t * 0.7 }
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight
    if (!w || !h) return
    this.dpr = Math.min(3, devicePixelRatio || 1)
    this.el.width = Math.round(w * this.dpr)
    this.el.height = Math.round(h * this.dpr)
    if (this.work) this.view.resize(w, h)
  }

  // The whole work at a middling size, for when it's zoomed out; kept up to date square by square.
  rebuild() {
    const w = this.work
    const P = (this.P = Math.min(28, Math.floor(2900 / Math.max(w.W, w.H))))
    this.cache ||= make(w.W * P, w.H * P)
    const g = this.cache.getContext('2d')
    g.clearRect(0, 0, this.cache.width, this.cache.height)
    if (this.back) paintBack(g, w, 0, 0, P)
    else paintWork(g, w, 0, 0, P, { print: this.printed })
    this.version = (this.version || 0) + 1
    this.redraw()
  }

  get printed() {
    return this.work.mode === 'cozy' && !this.work.chart.free
  }

  patch(x, y) {
    if (!this.cache || this.back) return
    const g = this.cache.getContext('2d'), P = this.P, r = 1
    g.save()
    g.beginPath()
    g.rect((x - r) * P, (y - r) * P, (2 * r + 1) * P, (2 * r + 1) * P)
    g.clip()
    g.clearRect((x - r) * P, (y - r) * P, (2 * r + 1) * P, (2 * r + 1) * P)
    paintWork(g, this.work, 0, 0, P, { x0: x - r - 1, y0: y - r - 1, x1: x + r + 2, y1: y + r + 2, print: this.printed, skip: this.hidden() })
    g.restore()
    this.repaint(x, y)
  }

  // Legs still on their way: counted as sewn, but not in the picture yet.
  hidden() {
    const all = new Set()
    for (const q of [...this.anims, ...this.queue]) for (const l of q.legs || []) all.add(l)
    return all
  }

  // The sharp picture of what's on screen is kept while the view holds still, so the needle can move
  // over it smoothly. After a stitch only the squares around it are painted again.
  repaint(x, y) {
    if (!this.layer || !this.layerKey) return
    const v = this.view, s = v.s * this.dpr, g = this.layer.getContext('2d')
    const ox = (v.tx - this.box.x * v.s) * this.dpr, oy = (v.ty - this.box.y * v.s) * this.dpr
    g.save()
    g.beginPath()
    g.rect(Math.floor(ox + (x - 1.5) * s), Math.floor(oy + (y - 1.5) * s), Math.ceil(s * 4), Math.ceil(s * 4))
    g.clip()
    this.base(g, ox, oy, s, { x0: x - 3, y0: y - 3, x1: x + 4, y1: y + 4 }, false)
    g.restore()
  }

  // --- Where things are ---------------------------------------------------------------------------------

  toWork(x, y) {
    const v = this.view
    let X = (x - v.tx) / v.s + this.box.x
    const Y = (y - v.ty) / v.s + this.box.y
    if (this.back) X = 2 * this.hoop.cx - X
    return [X, Y]
  }
  toScreen(X, Y) {
    const v = this.view
    return [v.tx + (X - this.box.x) * v.s, v.ty + (Y - this.box.y) * v.s]
  }
  square(x, y) {
    const [X, Y] = this.toWork(x, y)
    const cx = Math.floor(X), cy = Math.floor(Y)
    return cx < 0 || cy < 0 || cx >= this.work.W || cy >= this.work.H ? null : [cx, cy]
  }
  hole(x, y) {
    const [X, Y] = this.toWork(x, y)
    const hx = Math.round(X), hy = Math.round(Y)
    return hx < 0 || hy < 0 || hx > this.work.W || hy > this.work.H ? null : [hx, hy]
  }
  // Brings part of the cloth to the middle at a comfortable size.
  look(X, Y, scale = 34) {
    this.view.show(X - this.box.x, Y - this.box.y, scale)
  }

  // --- Fingers -------------------------------------------------------------------------------------------

  want(x, y) {
    if (!this.work || this.back) return 'pan'
    if (this.tool === 'pen') return 'draw'
    if (this.tool !== 'needle') return 'pan'
    if (this.work.mode === 'counted') return 'aim'
    const q = this.square(x, y)
    return q && this.hooks.canSew(...q) ? 'sew' : 'pan'
  }

  point(x, y) {
    if (!this.work) return
    if (this.back) return this.hooks.onBack?.()
    if (this.tool === 'needle' && this.work.mode === 'counted') {
      if (this.view.s < 20) return this.look(...this.toWork(x, y), 38)
      const h = this.hole(x, y)
      return h && this.hooks.onHole(...h)
    }
    const [X, Y] = this.toWork(x, y)
    if (this.tool === 'needle') {
      const q = this.square(x, y)
      return q && this.hooks.onSquare(...q, X, Y)
    }
    if (this.tool === 'pen') return this.hooks.onMark([X, Y])
    this.hooks.onTool(this.tool, X, Y)
  }

  begin(x, y, how) {
    if (this.tool === 'pen') {
      this.stroke = { k: this.pen, p: this.toWork(x, y).map((v) => Math.round(v * 20) / 20) }
      return
    }
    if (this.work.mode === 'counted') {
      this.aim = { x, y }
      this.redraw()
      return
    }
    const q = this.square(x, y)
    this.sewing = { q, how, x, y }
    if (how === 'hold') this.hooks.onHold(...q)
    else this.hooks.onSew(...q)
  }

  drag(x, y) {
    if (this.stroke) {
      const p = this.stroke.p, [X, Y] = this.toWork(x, y)
      if (Math.hypot(X - p[p.length - 2], Y - p[p.length - 1]) > 0.12) {
        p.push(Math.round(X * 20) / 20, Math.round(Y * 20) / 20)
        this.hooks.onInk?.()
        this.redraw()
      }
      return
    }
    if (this.aim) {
      this.aim = { x, y }
      return this.redraw()
    }
    const w = this.sewing
    if (!w || w.how === 'hold') return
    // Every square the finger passed over, even when it moves fast.
    const n = Math.ceil(Math.hypot(x - w.x, y - w.y) / Math.max(4, this.view.s * 0.4))
    for (let i = 1; i <= n; i++) {
      const q = this.square(w.x + ((x - w.x) * i) / n, w.y + ((y - w.y) * i) / n)
      if (q && (q[0] !== w.q[0] || q[1] !== w.q[1])) {
        w.q = q
        this.hooks.onSew(...q)
      }
    }
    w.x = x
    w.y = y
  }

  end(cancelled) {
    if (this.stroke) {
      const s = this.stroke
      this.stroke = null
      if (!cancelled) this.hooks.onStroke(s)
      return this.redraw()
    }
    if (this.aim) {
      const a = this.aim
      this.aim = null
      this.redraw()
      if (!cancelled) {
        const h = this.hole(a.x, a.y - 58)
        if (h) this.hooks.onHole(...h)
      }
      return
    }
    this.sewing = null
    this.hooks.onRelease?.()
  }

  // --- Sewing on screen --------------------------------------------------------------------------------------

  // Cozy: legs wait their turn, faster the more are waiting.
  play(legs, sound) {
    this.queue.push({ legs, sound })
    if (this.queue.length === 1) for (const l of legs) this.repaint(Math.min(l.ax, l.bx), Math.min(l.ay, l.by))
    this.redraw()
  }
  get busy() {
    return this.queue.length + this.anims.length > 0
  }

  // Counted: the needle's own moves. ('up' | 'down' | 'none')
  move(kind, data) {
    if (kind === 'none') this.anims = []
    else this.anims.push({ kind, t0: performance.now(), len: (kind === 'up' ? 260 : 620) / this.speed, ...data })
    this.redraw()
  }

  redraw() {
    if (this.frame) return
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0
      this.draw(now)
    })
  }

  draw(now = performance.now()) {
    const { g, work, view, dpr } = this
    if (!work || !this.el.width) return
    this.step(now)
    const s = view.s * dpr, W = this.el.width, H = this.el.height, f = this.hoop
    const ox = (view.tx - this.box.x * view.s) * dpr, oy = (view.ty - this.box.y * view.s) * dpr
    const seen = { x0: Math.floor(-ox / s) - 1, y0: Math.floor(-oy / s) - 1, x1: Math.ceil((W - ox) / s) + 1, y1: Math.ceil((H - oy) / s) + 1 }
    const flip = (c) => {
      c.setTransform(1, 0, 0, 1, 0, 0)
      if (this.back) c.setTransform(-1, 0, 0, 1, 2 * (view.tx - this.box.x * view.s + f.cx * view.s) * dpr, 0)
    }
    const key = [W, H, s, ox, oy, this.back, this.sel, this.table, work.marks.length, work.hoop, this.version].join()
    const moving = this.lastView !== `${s},${ox},${oy}`
    this.lastView = `${s},${ox},${oy}`
    if (this.stroke || (moving && s < this.P * 4)) {
      // On the move: the kept middling picture is quick; the sharp one follows when it settles.
      this.layerKey = ''
      flip(g)
      this.base(g, ox, oy, s, seen, moving)
      if (this.stroke) paintMarks(g, [this.stroke], ox, oy, s)
      clearTimeout(this.settle)
      this.settle = setTimeout(() => this.redraw(), 90)
    } else {
      if (key !== this.layerKey) {
        this.layer ||= make(W, H)
        if (this.layer.width !== W || this.layer.height !== H) Object.assign(this.layer, { width: W, height: H })
        const l = this.layer.getContext('2d')
        flip(l)
        this.base(l, ox, oy, s, seen, false)
        l.setTransform(1, 0, 0, 1, 0, 0)
        this.layerKey = key
      }
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.drawImage(this.layer, 0, 0)
      flip(g)
    }
    if (!this.back) {
      this.points(g, ox, oy, s, now)
      for (const a of this.anims) this.act(g, a, ox, oy, s, now)
      this.parked(g, ox, oy, s)
    }
    hoopRing(g, work.hoop, work.finish, ox + f.cx * s, oy + f.cy * s, f.rx * s, f.ry * s, f.t * s)
    if (!this.back) this.cursor(g, ox, oy, s)
    g.setTransform(1, 0, 0, 1, 0, 0)
    if (this.busy || this.show.length) this.redraw()
  }

  // Everything that lies still: table, cloth, creases, pen marks, stitches, printed guide.
  base(g, ox, oy, s, seen, quick) {
    const { work } = this, f = this.hoop
    g.fillStyle = this.table
    g.fillRect(-9999, -9999, 29999, 29999)
    // The loose cloth around the hoop, then what's stretched inside it.
    const e = f.t + 0.9, cw = Math.max(f.rx, work.W / 2) + e * 0.4, ch = Math.max(f.ry, work.H / 2) + e * 0.4
    g.save()
    g.shadowColor = 'rgba(30,15,5,.4)'
    g.shadowBlur = Math.min(40, s * 0.8)
    g.shadowOffsetY = Math.min(16, s * 0.3)
    g.fillStyle = CLOTHS[work.cloth].hex
    g.fillRect(ox + (f.cx - cw) * s, oy + (f.cy - ch) * s, cw * 2 * s, ch * 2 * s)
    g.restore()
    fillCloth(g, work.cloth, f.cx - cw, f.cy - ch, cw * 2, ch * 2, ox, oy, s)
    g.fillStyle = 'rgba(60,40,20,.13)'
    g.fillRect(ox + (f.cx - cw) * s, oy + (f.cy - ch) * s, cw * 2 * s, ch * 2 * s)
    g.save()
    hoopPath(g, work.hoop, ox + f.cx * s, oy + f.cy * s, f.rx * s, f.ry * s)
    g.clip()
    fillCloth(g, work.cloth, f.cx - f.rx, f.cy - f.ry, f.rx * 2, f.ry * 2, ox, oy, s)
    g.restore()
    if (work.mode === 'counted' && !work.chart.free) this.creases(g, ox, oy, s)
    if (!this.back) paintMarks(g, work.marks, ox, oy, s)
    g.imageSmoothingQuality = 'high'
    if (this.cache && (quick || s <= this.P * 1.25)) g.drawImage(this.cache, ox, oy, work.W * s, work.H * s)
    else if (this.back) paintBack(g, work, ox, oy, s)
    else paintWork(g, work, ox, oy, s, { ...seen, print: this.printed, skip: this.hidden() })
    if (!this.back) this.guide(g, ox, oy, s, seen)
  }

  // Counted work starts by folding the cloth in half twice: the creases cross in the middle.
  creases(g, ox, oy, s) {
    const w = this.work, f = this.hoop
    const mx = ox + (w.m + Math.floor(w.chart.w / 2)) * s, my = oy + (w.m + Math.floor(w.chart.h / 2)) * s
    for (const [d, c] of [[0, 'rgba(70,45,20,.34)'], [Math.max(1, s * 0.09), 'rgba(255,255,255,.5)']]) {
      g.strokeStyle = c
      g.lineWidth = Math.max(1, s * 0.09)
      g.beginPath()
      g.moveTo(mx + d, oy + (f.cy - f.ry) * s); g.lineTo(mx + d, oy + (f.cy + f.ry) * s)
      g.moveTo(ox + (f.cx - f.rx) * s, my + d); g.lineTo(ox + (f.cx + f.rx) * s, my + d)
      g.stroke()
    }
  }

  // Cozy: the squares waiting for the thread in the needle, and symbols once they're big enough.
  guide(g, ox, oy, s, { x0, y0, x1, y1 }) {
    const w = this.work
    if (!this.printed) return
    const big = this.view.s > 13, kind = w.pal[this.sel]?.kind
    const waiting = this.hidden()
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `600 ${s * 0.6}px ui-monospace, Menlo, monospace`
    const dimCloth = w.cloth === 'navy' || w.cloth === 'black'
    for (let y = Math.max(0, y0); y < Math.min(w.H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w.W, x1); x++) {
      const t = w.want(x, y)
      if (t < 0) continue
      const c = y * w.W + x
      if (w.isCross(w.at.get(c)) && !waiting.has(w.at.get(c)[0])) continue
      const mine = t === this.sel
      const px = ox + x * s, py = oy + y * s
      if (mine) {
        g.fillStyle = threadHex(w.pal[t].key)
        g.globalAlpha = 0.62
        g.fillRect(px + s * 0.05, py + s * 0.05, s * 0.9, s * 0.9)
        g.globalAlpha = 1
        g.strokeStyle = dimCloth ? 'rgba(255,240,200,.9)' : 'rgba(40,25,10,.75)'
        g.lineWidth = Math.max(1, s * 0.05)
        g.strokeRect(px + s * 0.05, py + s * 0.05, s * 0.9, s * 0.9)
      }
      if (big) {
        g.fillStyle = mine ? inkOn(w.pal[t].key) : dimCloth ? 'rgba(255,245,220,.6)' : 'rgba(40,25,10,.5)'
        g.fillText(symbolOf(t), px + s / 2, py + s * 0.54)
      }
    }
    if (kind === 'bs') for (const b of w.chart.bs) {
      if (b.t !== this.sel || w.lines.has(segment(b, w.m))) continue
      g.lineCap = 'round'
      g.lineWidth = s * 0.2
      g.strokeStyle = 'rgba(230,160,40,.6)'
      g.beginPath()
      g.moveTo(ox + (b.x1 + w.m) * s, oy + (b.y1 + w.m) * s)
      g.lineTo(ox + (b.x2 + w.m) * s, oy + (b.y2 + w.m) * s)
      g.stroke()
    }
    if (kind === 'bead') for (const b of w.chart.beads) {
      if (b.t !== this.sel || w.hasBead((b.y + w.m) * w.W + b.x + w.m)) continue
      g.lineWidth = Math.max(1.5, s * 0.12)
      g.strokeStyle = 'rgba(230,160,40,.9)'
      g.beginPath()
      g.arc(ox + (b.x + w.m + 0.5) * s, oy + (b.y + w.m + 0.5) * s, s * 0.46, 0, 7)
      g.stroke()
    }
  }

  // What Look it over found: soft rings, breathing slowly.
  points(g, ox, oy, s, now) {
    if (!this.show.length) return
    const k = 0.55 + 0.3 * Math.sin(now / 420)
    g.lineWidth = Math.max(2, s * 0.13)
    for (const p of this.show) {
      g.strokeStyle = p.kind === 'crossed' ? `rgba(120,70,200,${k})` : p.kind === 'missing' ? `rgba(200,130,20,${k})` : p.kind === 'hop' ? `rgba(25,110,190,${k})` : `rgba(215,40,50,${k})`
      g.beginPath()
      g.arc(ox + (p.x + 0.5) * s, oy + (p.y + 0.5) * s, Math.max(s * 0.72, 7 * this.dpr), 0, 7)
      g.stroke()
    }
  }

  // Moves finished animations into the picture and starts the next.
  step(now) {
    for (const a of [...this.anims]) if (now - a.t0 >= a.len) {
      this.anims.splice(this.anims.indexOf(a), 1)
      for (const l of a.legs || []) this.patch(Math.min(l.ax, l.bx), Math.min(l.ay, l.by))
      a.done?.()
    }
    if (!this.anims.length && this.queue.length) {
      const wait = this.queue.length
      const next = this.queue.shift()
      const len = (wait > 14 ? 26 : wait > 5 ? 70 : wait > 1 ? 140 : 330) * (next.legs.length > 1 ? 1 : 0.6) / this.speed
      next.sound?.(len < 120)
      this.anims.push({ kind: 'sew', legs: next.legs, t0: now, len })
      if (len < 40) for (let i = 0; i < Math.min(2, this.queue.length); i++) this.anims.push({ kind: 'sew', legs: this.queue.shift().legs, t0: now, len })
    }
  }

  angle() {
    return this.left ? -2.45 : -0.7
  }

  // Part of a leg, laid from hole to hole.
  partLeg(g, l, k, ox, oy, s) {
    const w = this.work, p = w.pal[l.t], x = Math.min(l.ax, l.bx), y = Math.min(l.ay, l.by)
    const kind = w.kind(l)
    if (kind === 'line') return threadLine(g, p.key, ox + l.ax * s, oy + l.ay * s, ox + (l.ax + (l.bx - l.ax) * k) * s, oy + (l.ay + (l.by - l.ay) * k) * s, s, { strands: w.strands(l.t) })
    if (kind === 'bead') return bead(g, p.key, ox + (x + 0.5) * s, oy + (y + 1.6 - 1.1 * k) * s - (1 - k) * s, s * 0.44)
    const pad = s * PAD
    g.save()
    // Clip to the part the thread has reached.
    const ax = ox + l.ax * s, ay = oy + l.ay * s, dx = (l.bx - l.ax) * s, dy = (l.by - l.ay) * s
    g.beginPath()
    const n = 0.7
    g.moveTo(ax - dx * 0.4 - dy * n, ay - dy * 0.4 + dx * n)
    g.lineTo(ax - dx * 0.4 + dy * n, ay - dy * 0.4 - dx * n)
    g.lineTo(ax + dx * k + dy * n, ay + dy * k - dx * n)
    g.lineTo(ax + dx * k - dy * n, ay + dy * k + dx * n)
    g.clip()
    g.drawImage(legSprite(p.key, w.slant(l), w.strands(l.t), l.tw, (x * 7 + y * 13) % 4, spriteSize(s)), ox + x * s - pad, oy + y * s - pad, s + pad * 2, s + pad * 2)
    g.restore()
  }

  needleLen(s) {
    return Math.min(190 * this.dpr, Math.max(56 * this.dpr, s * 3.2))
  }

  act(g, a, ox, oy, s, now) {
    const k = Math.min(1, Math.max(0, (now - a.t0) / a.len)), len = this.needleLen(s), ang = this.angle()
    const at = (x, y) => [ox + x * s, oy + y * s]
    const key = this.work.pal[a.legs?.[0]?.t ?? a.t].key
    const w = Math.max(1.6 * this.dpr, s * 0.15)
    if (a.kind === 'sew') {
      const n = a.legs.length, i = Math.min(n - 1, Math.floor(k * n)), q = ease(k * n - i)
      for (let j = 0; j < i; j++) this.partLeg(g, a.legs[j], 1, ox, oy, s)
      const l = a.legs[i]
      this.partLeg(g, l, q, ox, oy, s)
      if (a.len > 60) {
        const up = Math.sin(q * Math.PI) * s * 0.35
        const [x, y] = at(l.ax + (l.bx - l.ax) * q, l.ay + (l.by - l.ay) * q)
        const e = eyeOf(x, y - up, ang, len)
        const [hx, hy] = at(l.ax, l.ay)
        looseThread(g, key, [[hx, hy], [(hx + e[0]) / 2 + s * 0.4, (hy + e[1]) / 2 + s * 0.9], e], w)
        needle(g, this.finish, x, y - up, ang, len, { lift: 0.3 + up / s })
      }
      return
    }
    if (a.kind === 'up') {
      // Tip first, then the rest of the needle, drawn clear of the hole.
      const [x, y] = at(...a.hole), e = ease(k)
      g.save()
      if (k < 0.6) {
        g.beginPath()
        g.moveTo(x, y)
        g.arc(x, y, len * 2, ang - 0.5 - k, ang + 0.5 + k)
        g.clip()
      }
      const back = (1 - e) * len
      needle(g, this.finish, x + Math.cos(ang) * (s * 0.55 * e - back), y + Math.sin(ang) * (s * 0.55 * e - back), ang, len, { lift: e })
      g.restore()
      return
    }
    if (a.kind === 'down') {
      const l = a.legs[0], [x1, y1] = at(l.ax, l.ay), [x2, y2] = at(l.bx, l.by)
      const goes = Math.min(1, k / 0.3), dive = Math.min(1, Math.max(0, (k - 0.3) / 0.25)), pull = Math.max(0, (k - 0.5) / 0.5)
      if (k < 0.55) {
        const e = ease(goes), sx = x1 + Math.cos(ang) * s * 0.55, sy = y1 + Math.sin(ang) * s * 0.55
        const nx = sx + (x2 - sx) * e, ny = sy + (y2 - sy) * e
        g.save()
        if (dive) {
          // Sinking through the cloth: what's past the hole is gone from sight.
          g.beginPath()
          g.moveTo(x2, y2)
          g.arc(x2, y2, len * 2, ang - 1.4, ang + 1.4)
          g.clip()
        }
        const d = dive * len
        const eye = eyeOf(nx - Math.cos(ang) * d, ny - Math.sin(ang) * d, ang, len)
        if (dive < 0.86) looseThread(g, key, [[x1, y1], [(x1 + eye[0]) / 2 - s * 0.5, (y1 + eye[1]) / 2 + s * 1.3], eye], w)
        needle(g, this.finish, nx - Math.cos(ang) * d, ny - Math.sin(ang) * d, ang, len, { lift: 1 - dive * 0.7 })
        g.restore()
        if (dive >= 0.86) this.loop(g, key, x1, y1, x2, y2, 1, s, w)
      } else if (pull < 0.86) this.loop(g, key, x1, y1, x2, y2, 1 - ease(pull / 0.86), s, w)
      else this.partLeg(g, l, 1, ox, oy, s)
    }
  }

  // The slack standing up from the cloth, drawn smaller as the thread is pulled through.
  loop(g, key, x1, y1, x2, y2, k, s, w) {
    const h = s * 2.4 * k + s * 0.05, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, side = s * 0.9 * k
    looseThread(g, key, [[x1, y1], [x1 - side * 0.4, y1 - h * 0.6], [mx - side, my - h], [mx + side, my - h], [x2 + side * 0.4, y2 - h * 0.6], [x2, y2]], w)
  }

  // Needles waiting on the front, threads through their holes: the one in hand, and any parked.
  parked(g, ox, oy, s) {
    const w = this.work
    if (w.mode !== 'counted' || this.anims.some((a) => a.kind !== 'sew')) return
    const len = this.needleLen(s), ang = this.angle(), tw = Math.max(1.6 * this.dpr, s * 0.15)
    for (const [t, n] of Object.entries(w.needles).sort(([a]) => (Number(a) === this.sel ? 1 : -1))) {
      if (!n.up) {
        if (Number(t) === this.sel && n.last) {
          // Behind the cloth: a ring where it went down.
          g.strokeStyle = threadHex(w.pal[t].key)
          g.lineWidth = Math.max(1.5, s * 0.08)
          g.beginPath()
          g.arc(ox + n.last[0] * s, oy + n.last[1] * s, s * 0.26, 0, 7)
          g.stroke()
        }
        continue
      }
      const mine = Number(t) === this.sel, x = ox + n.up[0] * s, y = oy + n.up[1] * s
      const a = mine ? ang : ang + 0.5, d = s * (mine ? 0.55 : 0.8)
      const nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d, e = eyeOf(nx, ny, a, len)
      const slack = Math.min(5, 1 + w.left(t) / 4) * s * 0.55, side = this.left ? -1 : 1
      g.globalAlpha = mine ? 1 : 0.6
      looseThread(g, w.pal[t].key, [[x, y], [x + side * slack * 0.3, y + slack * 0.9], [x + side * slack * 1.7, y + slack], [e[0] + side * s * 0.5, e[1] + slack * 0.8], e], tw)
      needle(g, this.finish, nx, ny, a, len, { lift: 0.8 })
      g.globalAlpha = 1
    }
  }

  // Aiming: a finger hides the hole it's on, so the target floats above it with a closer look.
  cursor(g, ox, oy, s) {
    const d = this.dpr
    if (this.hover && !this.aim) {
      g.strokeStyle = 'rgba(200,120,20,.95)'
      g.lineWidth = 2 * d
      g.beginPath()
      g.arc(ox + this.hover[0] * s, oy + this.hover[1] * s, Math.max(5 * d, s * 0.2), 0, 7)
      g.stroke()
    }
    if (!this.aim) return
    const ax = this.aim.x, ay = this.aim.y - 58, h = this.hole(ax, ay)
    if (!h) return
    const x = ax * d, y = ay * d, r = 50 * d, big = Math.max(s * 1.4, 44 * d)
    const lx = Math.min(this.el.width - r - 6 * d, Math.max(r + 6 * d, x)), ly = Math.max(r + 6 * d, y - 46 * d)
    const from = [ox + h[0] * s, oy + h[1] * s]
    g.strokeStyle = 'rgba(200,120,20,1)'
    g.lineWidth = 2.5 * d
    g.beginPath()
    g.arc(...from, Math.max(6 * d, s * 0.24), 0, 7)
    g.stroke()
    const [X, Y] = this.toWork(ax, ay)
    g.save()
    g.beginPath()
    g.arc(lx, ly, r, 0, 7)
    g.shadowColor = 'rgba(0,0,0,.4)'
    g.shadowBlur = 12 * d
    g.fillStyle = '#fff'
    g.fill()
    g.shadowColor = 'transparent'
    g.clip()
    const zx = lx - X * big, zy = ly - Y * big, w = this.work
    fillCloth(g, w.cloth, X - 2, Y - 2, 4, 4, zx, zy, big)
    paintMarks(g, w.marks, zx, zy, big)
    paintWork(g, w, zx, zy, big, { x0: Math.floor(X) - 2, y0: Math.floor(Y) - 2, x1: Math.floor(X) + 3, y1: Math.floor(Y) + 3 })
    const n = w.needles[this.sel]
    if (n?.up) looseThread(g, w.pal[this.sel].key, [[zx + n.up[0] * big, zy + n.up[1] * big], [zx + h[0] * big, zy + h[1] * big]], big * 0.2)
    g.strokeStyle = 'rgba(200,120,20,1)'
    g.lineWidth = 3 * d
    g.beginPath()
    g.arc(zx + h[0] * big, zy + h[1] * big, big * 0.2, 0, 7)
    g.stroke()
    g.restore()
    g.strokeStyle = 'rgba(90,60,30,.9)'
    g.lineWidth = 3 * d
    g.beginPath()
    g.arc(lx, ly, r, 0, 7)
    g.stroke()
  }

  setBack(on) {
    this.back = on
    this.show = []
    this.rebuild()
  }
}

const segment = (b, m) => {
  const [ax, ay, bx, by] = [b.x1 + m, b.y1 + m, b.x2 + m, b.y2 + m]
  return ax < bx || (ax === bx && ay < by) ? `${ax},${ay},${bx},${by}` : `${bx},${by},${ax},${ay}`
}
export { segment }
