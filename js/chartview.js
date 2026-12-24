// The paper chart beside the cloth, for counted cross stitch: a symbol for every square, bold lines
// every ten, arrows at the middle, and a highlighter for marking off what's done.
import { PanZoom } from '/shared/v1/panzoom.js'
import { inkOn, symbolOf, threadHex } from './materials.js'

const EDGE = 2.2 // room round the grid for numbers and arrows
export class ChartView {
  constructor(canvas, { onTap }) {
    this.el = canvas
    this.g = canvas.getContext('2d')
    this.view = new PanZoom(canvas, {
      width: 10, height: 10, maxZoom: 8, maxScale: 44, pad: 20, margin: 0.98, onChange: () => this.redraw(),
      onTap: (x, y) => {
        const cx = Math.floor(x - EDGE), cy = Math.floor(y - EDGE), c = this.work.chart
        if (cx >= 0 && cy >= 0 && cx < c.w && cy < c.h) onTap(cx, cy)
      },
    })
    new ResizeObserver(() => this.resize()).observe(canvas)
  }
  open(work) {
    this.work = work
    this.sel = 0
    this.view.setContent(work.chart.w + EDGE * 2, work.chart.h + EDGE * 2)
    this.resize()
  }
  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight
    if (!w || !h || !this.work) return
    this.dpr = Math.min(3, devicePixelRatio || 1)
    this.el.width = w * this.dpr
    this.el.height = h * this.dpr
    this.view.resize(w, h)
  }
  start() {
    const c = this.work.chart
    this.view.show(EDGE + c.w / 2, EDGE + c.h / 2, 17)
  }
  redraw() {
    if (this.frame || !this.work) return
    this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw() })
  }
  draw() {
    const { g, view: v, dpr: d, work } = this
    if (!work || !this.el.width) return
    const c = work.chart, s = v.s * d, ox = v.tx * d + EDGE * s, oy = v.ty * d + EDGE * s
    g.fillStyle = this.paper || '#fffdf6'
    g.fillRect(0, 0, this.el.width, this.el.height)
    const x0 = Math.max(0, Math.floor(-ox / s)), y0 = Math.max(0, Math.floor(-oy / s))
    const x1 = Math.min(c.w, Math.ceil((this.el.width - ox) / s)), y1 = Math.min(c.h, Math.ceil((this.el.height - oy) / s))
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `700 ${s * 0.68}px ui-monospace, Menlo, monospace`
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const t = c.cells[y * c.w + x]
      if (t < 0) continue
      const px = ox + x * s, py = oy + y * s, done = work.ticks.has(y * c.w + x)
      g.fillStyle = threadHex(work.pal[t].key)
      g.globalAlpha = t === this.sel ? 1 : 0.38
      g.fillRect(px, py, s, s)
      g.globalAlpha = 1
      if (done) {
        g.fillStyle = 'rgba(255,225,60,.72)'
        g.fillRect(px, py, s, s)
      }
      if (v.s > 7) {
        g.fillStyle = t === this.sel && !done ? inkOn(work.pal[t].key) : 'rgba(35,25,15,.85)'
        g.fillText(symbolOf(t), px + s / 2, py + s * 0.55)
      }
    }
    const line = (x1, y1, x2, y2) => { g.moveTo(ox + x1 * s, oy + y1 * s); g.lineTo(ox + x2 * s, oy + y2 * s) }
    // Bold lines are counted from the middle, like the creases on the cloth.
    const mx = Math.floor(c.w / 2), my = Math.floor(c.h / 2)
    for (const bold of [0, 1]) {
      g.beginPath()
      for (let x = 0; x <= c.w; x++) if (((x - mx) % 10 === 0) === !!bold) line(x, 0, x, c.h)
      for (let y = 0; y <= c.h; y++) if (((y - my) % 10 === 0) === !!bold) line(0, y, c.w, y)
      g.strokeStyle = bold ? 'rgba(40,25,10,.85)' : 'rgba(40,25,10,.22)'
      g.lineWidth = (bold ? 1.6 : 0.7) * d
      g.stroke()
    }
    g.strokeStyle = 'rgba(40,25,10,.9)'
    g.strokeRect(ox, oy, c.w * s, c.h * s)
    for (const b of c.bs) {
      g.beginPath()
      line(b.x1, b.y1, b.x2, b.y2)
      g.lineCap = 'round'
      g.strokeStyle = b.t === this.sel ? '#c2410c' : threadHex(work.pal[b.t].key)
      g.lineWidth = Math.max(1.5 * d, s * 0.16)
      g.stroke()
    }
    for (const b of c.beads) {
      g.beginPath()
      g.arc(ox + (b.x + 0.5) * s, oy + (b.y + 0.5) * s, s * 0.36, 0, 7)
      g.fillStyle = threadHex(work.pal[b.t].key)
      g.fill()
      g.strokeStyle = b.t === this.sel ? '#c2410c' : '#2a211a'
      g.lineWidth = Math.max(1, s * 0.09)
      g.stroke()
    }
    g.fillStyle = '#6b5a48'
    g.font = `600 ${Math.min(13 * d, s * 1.1)}px system-ui, sans-serif`
    for (let x = mx % 10; x <= c.w; x += 10) if (x) g.fillText(x, ox + x * s, oy - s * 0.7)
    for (let y = my % 10; y <= c.h; y += 10) if (y) g.fillText(y, ox - s * 1, oy + y * s)
    g.fillStyle = '#b91c1c'
    for (const [x, y, a] of [[mx, 0, 0], [mx, c.h, Math.PI], [0, my, -Math.PI / 2], [c.w, my, Math.PI / 2]]) {
      g.save()
      g.translate(ox + x * s, oy + y * s)
      g.rotate(a)
      g.beginPath()
      const k = Math.max(5 * d, s * 0.55)
      g.moveTo(0, -1); g.lineTo(-k * 0.7, -k); g.lineTo(k * 0.7, -k)
      g.fill()
      g.restore()
    }
  }
}
