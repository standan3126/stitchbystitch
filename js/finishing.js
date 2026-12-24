// Washing and pressing by hand. The cloth is split into small patches; each counts once, the first
// time it's touched, so the bar only fills by reaching parts that haven't been done yet.
import { fillCloth, make, dice } from './materials.js'
import { paintMarks, paintWork } from './stage.js'

const SIZE = 900, PATCH = 20
export const DONE = 0.975 // a last sliver at an edge isn't worth hunting for

export class Cover {
  // rect: where the cloth lies on the 900-square picture
  constructor(rect) {
    this.rect = rect
    this.nx = Math.ceil(rect.w / PATCH)
    this.ny = Math.ceil(rect.h / PATCH)
    this.touched = new Uint8Array(this.nx * this.ny)
    this.count = 0
  }
  get amount() {
    const k = this.count / this.touched.length
    return k >= DONE ? 1 : k
  }
  // reach(dx, dy): is a patch that far from the hand under it? Returns how many patches were new.
  touch(x0, y0, x1, y1, reach, far = 170) {
    const { rect, nx, ny } = this, before = this.count
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / PATCH))
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n
      const a = Math.max(0, Math.floor((x - far - rect.x) / PATCH)), b = Math.min(nx - 1, Math.floor((x + far - rect.x) / PATCH))
      const c = Math.max(0, Math.floor((y - far - rect.y) / PATCH)), d = Math.min(ny - 1, Math.floor((y + far - rect.y) / PATCH))
      for (let py = c; py <= d; py++) for (let px = a; px <= b; px++) {
        const at = py * nx + px
        if (this.touched[at] || !reach(rect.x + (px + 0.5) * PATCH - x, rect.y + (py + 0.5) * PATCH - y)) continue
        this.touched[at] = 1
        this.count++
      }
    }
    return this.count - before
  }
}
// The palm of a hand, and the sole of an iron (point at the top).
export const hand = (dx, dy) => dx * dx + dy * dy < 74 * 74
export const sole = (dx, dy) => dy > -132 && dy < 92 && Math.abs(dx) < 80 * Math.min(1, (dy + 150) / 130)

export class Basin {
  constructor(canvas, work, table) {
    Object.assign(this, { c: canvas, g: canvas.getContext('2d'), w: work, table, drops: [], hand: null, pressing: false })
    const f = SIZE / (Math.max(work.W, work.H) + 2)
    this.f = f
    this.ox = (SIZE - work.W * f) / 2
    this.oy = (SIZE - work.H * f) / 2
    this.rough = make(SIZE)
    this.good = make(SIZE)
    this.mix = make(SIZE)
  }

  sheetOf(target, washed) {
    const { w, f, ox, oy } = this, q = target.getContext('2d')
    q.clearRect(0, 0, SIZE, SIZE)
    fillCloth(q, w.cloth, 0, 0, w.W, w.H, ox, oy, f)
    paintMarks(q, w.marks, ox, oy, f, washed)
    paintWork(q, w, ox, oy, f)
    return q
  }

  start(pressing) {
    this.pressing = pressing
    this.idle = performance.now()
    const { w, f, ox, oy } = this, W = w.W * f, H = w.H * f, roll = dice(pressing ? 5 : 9)
    const near = (v, k, o) => o + v * k
    // The same cloth twice: as it is, and as it will be.
    const q = this.sheetOf(this.rough, pressing ? 1 : 0)
    this.sheetOf(this.good, 1)
    q.save()
    q.globalCompositeOperation = 'source-atop'
    if (pressing) {
      const crease = (x, y, len, a, wide, strong) => {
        q.save()
        q.translate(x, y)
        q.rotate(a)
        const c = q.createLinearGradient(0, -wide, 0, wide)
        c.addColorStop(0, 'rgba(255,255,255,0)')
        c.addColorStop(0.42, `rgba(255,255,255,${0.62 * strong})`)
        c.addColorStop(0.58, `rgba(50,32,14,${0.5 * strong})`)
        c.addColorStop(1, 'rgba(50,32,14,0)')
        q.fillStyle = c
        q.beginPath()
        q.ellipse(0, 0, len, wide, 0, 0, 7)
        q.fill()
        q.restore()
      }
      for (let i = 0; i < 74; i++) crease(ox + roll() * W, oy + roll() * H, 70 + roll() * 210, roll() * Math.PI, 9 + roll() * 15, 0.5 + roll() * 0.5)
      for (const v of [0.33, 0.67]) { crease(ox + W / 2, oy + H * v, W * 0.6, 0, 15, 1); crease(ox + W * v, oy + H / 2, H * 0.6, Math.PI / 2, 15, 1) }
    } else {
      // Weeks in a lap: a yellowed cast, smudges, and the ring the hoop left.
      q.fillStyle = 'rgba(150,112,54,.24)'
      q.fillRect(0, 0, SIZE, SIZE)
      for (let i = 0; i < 46; i++) {
        const x = ox + roll() * W, y = oy + roll() * H, r = 26 + roll() * 86, s = q.createRadialGradient(x, y, 0, x, y, r)
        s.addColorStop(0, `rgba(105,74,34,${0.14 + roll() * 0.2})`)
        s.addColorStop(1, 'rgba(105,74,34,0)')
        q.fillStyle = s
        q.fillRect(x - r, y - r, r * 2, r * 2)
      }
      q.strokeStyle = 'rgba(95,66,30,.34)'
      q.lineWidth = 15
      q.beginPath()
      q.ellipse(SIZE / 2, SIZE / 2, W * 0.44, H * 0.44, 0, 0, 7)
      q.stroke()
    }
    q.restore()
    // Where the cloth lies once it's in the basin, or face down on the towel.
    this.k = pressing ? 0.889 : 0.911
    this.o = pressing ? 50 : 40
    this.cover = new Cover({ x: near(ox, this.k, this.o), y: near(oy, this.k, this.o), w: W * this.k, h: H * this.k })
    this.mask = make(this.cover.nx, this.cover.ny)
    this.iron = { x: 450, y: 760 }
    this.blend()
  }

  // The finished cloth showing through wherever it's been touched.
  blend() {
    const { cover, mask, mix } = this, m = mask.getContext('2d'), img = m.createImageData(cover.nx, cover.ny)
    const all = cover.amount === 1
    for (let i = 0; i < cover.touched.length; i++) img.data[i * 4 + 3] = all || cover.touched[this.pressing ? i - (i % cover.nx) + cover.nx - 1 - (i % cover.nx) : i] ? 255 : 0
    m.putImageData(img, 0, 0)
    const q = mix.getContext('2d')
    q.globalCompositeOperation = 'source-over'
    q.clearRect(0, 0, SIZE, SIZE)
    q.imageSmoothingEnabled = true
    q.drawImage(mask, this.ox, this.oy, cover.nx * PATCH / this.k, cover.ny * PATCH / this.k)
    q.globalCompositeOperation = 'source-in'
    q.drawImage(this.good, 0, 0)
    q.globalCompositeOperation = 'destination-over'
    q.drawImage(this.rough, 0, 0)
  }

  // A stroke of the hand or iron. Returns how much of it was new.
  rub(x0, y0, x1, y1) {
    this.idle = performance.now()
    if (this.pressing) this.iron = { x: x1, y: y1 }
    else for (let i = 0; i < 2; i++) this.drops.push({ x: x1 + (Math.random() - 0.5) * 130, y: y1 + (Math.random() - 0.5) * 130, r: 6 + Math.random() * 22, a: 1 })
    const fresh = this.cover.touch(x0, y0, x1, y1, this.pressing ? sole : hand)
    if (fresh) this.blend()
    return fresh
  }

  draw(now) {
    const { g, mix, cover } = this
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = this.table
    g.fillRect(0, 0, SIZE, SIZE)
    if (this.pressing) {
      g.fillStyle = '#d8cfc0'
      g.beginPath()
      g.roundRect(14, 14, 872, 872, 30)
      g.fill()
      g.save()
      g.translate(SIZE, 0)
      g.scale(-1, 1)
      g.drawImage(mix, 50, 50, 800, 800)
      g.restore()
      g.fillStyle = 'rgba(235,228,214,.3)'
      g.fillRect(cover.rect.x, cover.rect.y, cover.rect.w, cover.rect.h)
    } else {
      // The basin: water over the cloth, light moving on it.
      g.fillStyle = '#9ec3cc'
      g.fillRect(0, 0, SIZE, SIZE)
      for (let y = 0; y < SIZE; y += 18) g.drawImage(mix, 0, y, SIZE, 18, 40 + Math.sin(now / 700 + y / 70) * 5, 40 + y * 0.911, 820, 17.2)
      g.fillStyle = 'rgba(120,185,205,.2)'
      g.fillRect(0, 0, SIZE, SIZE)
      g.lineWidth = 5
      g.strokeStyle = 'rgba(255,255,255,.2)'
      for (let i = 0; i < 7; i++) {
        g.beginPath()
        for (let x = 0; x <= SIZE; x += 45) g.lineTo(x, 80 + i * 125 + Math.sin(x / 90 + now / 900 + i * 2) * 26)
        g.stroke()
      }
      this.drops = this.drops.filter((q) => (q.a -= 0.014) > 0).slice(-70)
      for (const q of this.drops) {
        q.y -= 0.5
        g.strokeStyle = `rgba(255,255,255,${q.a * 0.9})`
        g.fillStyle = `rgba(255,255,255,${q.a * 0.25})`
        g.lineWidth = 2.5
        g.beginPath()
        g.arc(q.x, q.y, q.r, 0, 7)
        g.fill()
        g.stroke()
      }
    }
    // Paused with patches left: they glow, so nobody has to hunt.
    if (cover.amount < 1 && cover.amount > 0.5 && now - this.idle > 1800) {
      g.fillStyle = `rgba(255,190,60,${0.28 + 0.2 * Math.sin(now / 300)})`
      for (let i = 0; i < cover.touched.length; i++) if (!cover.touched[i]) g.fillRect(cover.rect.x + (i % cover.nx) * PATCH, cover.rect.y + Math.floor(i / cover.nx) * PATCH, PATCH, PATCH)
    }
    if (this.pressing) drawIron(g, this.iron.x, this.iron.y)
  }
}

function drawIron(g, x, y) {
  g.save()
  g.translate(x, y)
  g.shadowColor = 'rgba(30,15,5,.45)'
  g.shadowBlur = 24
  g.shadowOffsetY = 14
  const m = g.createLinearGradient(-80, 0, 80, 0)
  m.addColorStop(0, '#8d9298'); m.addColorStop(0.4, '#f1f4f6'); m.addColorStop(1, '#7c8188')
  g.fillStyle = m
  g.beginPath()
  g.moveTo(0, -150)
  g.bezierCurveTo(70, -90, 84, 0, 80, 90)
  g.lineTo(-80, 90)
  g.bezierCurveTo(-84, 0, -70, -90, 0, -150)
  g.fill()
  g.shadowColor = 'transparent'
  g.fillStyle = '#a3283a'
  g.beginPath()
  g.moveTo(0, -112)
  g.bezierCurveTo(50, -66, 62, 0, 58, 72)
  g.lineTo(-58, 72)
  g.bezierCurveTo(-62, 0, -50, -66, 0, -112)
  g.fill()
  g.fillStyle = '#33231a'
  g.beginPath()
  g.roundRect(-17, -62, 34, 128, 17)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,.25)'
  g.fillRect(-9, -46, 6, 92)
  g.restore()
}
