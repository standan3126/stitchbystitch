// A piece of work: the cloth, every thread laid on it, and the thread left in each needle.
// No screen code in here, so tests can run it in Node.
//
// Everything is measured in squares of the cloth. A hole is a corner of squares: hole (x, y) is
// the top left corner of square (x, y). A stitch is one thread leg on the front, from the hole the
// needle came up in to the hole it went down. A cross is two legs over the same square.
//
//   leg = { ax, ay, bx, by, t, cut, tw }   t: thread (index in pal), cut: first leg of a new
//                                          length, tw: the floss was twisted when it was laid,
//                                          fix: that cut came from unpicking

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export const REACH = 3 // the longest stitch, in squares
export const MARGIN = 6 // spare squares of cloth around the design
export const TAIL = 2 // inches kept at the end to fasten off
export const SKEIN = 315 // inches in a skein (8 metres), six strands thick

export const COUNTS = {
  11: { strands: 3, needle: 22, note: 'Big, easy squares' },
  14: { strands: 2, needle: 24, note: 'The everyday one' },
  16: { strands: 2, needle: 26, note: 'A little finer' },
  18: { strands: 1, needle: 28, note: 'Small and delicate' },
}

export function decodeCells(text) {
  const out = []
  for (let i = 0; i < text.length; i++) {
    const v = text[i] === '.' ? -1 : ALPHA.indexOf(text[i])
    if (text[i + 1] === '!') {
      const end = text.indexOf('!', i + 2)
      for (let n = Number(text.slice(i + 2, end)); n > 0; n--) out.push(v)
      i = end
    } else out.push(v)
  }
  return Int16Array.from(out)
}
export const encodeCells = (cells) => Array.from(cells, (v) => (v < 0 ? '.' : ALPHA[v])).join('').replace(/(.)\1{2,}/g, (m, c) => `${c}!${m.length}!`)

// A pattern made ready to stitch: one list of threads for crosses, backstitch and beads.
//   pal: [{ key: '321', kind: 'x' | 'bs' | 'bead', n: how many to do }]
export function readChart(p) {
  const cells = decodeCells(p.cells)
  const pal = p.pal.map((key) => ({ key, kind: 'x', n: 0 }))
  for (const v of cells) if (v >= 0) pal[v].n++
  const add = (key, kind) => {
    let i = pal.findIndex((c) => c.key === key && c.kind === kind)
    if (i < 0) i = pal.push({ key, kind, n: 0 }) - 1
    pal[i].n++
    return i
  }
  const bs = (p.bs || []).map(([key, x1, y1, x2, y2]) => ({ t: add(key, 'bs'), x1, y1, x2, y2 }))
  const beads = (p.beads || []).map(([key, x, y]) => ({ t: add(key, 'bead'), x, y }))
  return { ...p, cells, pal, bs, beads, stitches: cells.reduce((n, v) => n + (v >= 0), 0) }
}

const segKey = (ax, ay, bx, by) => (ax < bx || (ax === bx && ay < by) ? `${ax},${ay},${bx},${by}` : `${bx},${by},${ax},${ay}`)

export class Work {
  // chart: from readChart. opts: { mode: 'cozy' | 'counted', cloth, count, hoop }
  constructor(chart, opts = {}) {
    this.chart = chart
    this.mode = opts.mode || 'cozy'
    this.count = opts.count || 14
    this.cloth = opts.cloth || chart.cloth
    this.hoop = opts.hoop || chart.hoop
    this.finish = opts.finish || 'beech'
    this.m = MARGIN
    this.W = chart.w + 2 * MARGIN
    this.H = chart.h + 2 * MARGIN
    this.pal = chart.pal.map((p) => ({ ...p }))
    this.legs = []
    this.needles = {} // t -> { len, used, tw, up: [x, y] | null, last: [x, y] | null, start }
    this.marks = [] // pen and pencil: { k, p: [x, y, x, y, ...] }
    this.ticks = new Set() // chart squares marked off
    this.seconds = 0
    this.looks = 0 // times help was asked for
    this.inches = 0 // floss used, tails and all
    this.lengths = 0
    this.index()
  }

  // --- What's where -----------------------------------------------------------------------------

  index() {
    this.at = new Map() // square -> its diagonal legs, oldest first
    this.lines = new Map() // straight and backstitch legs by segment
    this.made = this.pal.map(() => 0)
    this.crosses = 0
    for (const leg of this.legs) this.note(leg, 1)
  }

  kind(leg) {
    const k = this.pal[leg.t]?.kind
    if (k === 'bs') return 'line'
    const dx = Math.abs(leg.ax - leg.bx), dy = Math.abs(leg.ay - leg.by)
    if (dx !== 1 || dy !== 1) return 'line'
    return k === 'bead' ? 'bead' : 'x'
  }

  square(leg) {
    return Math.min(leg.ay, leg.by) * this.W + Math.min(leg.ax, leg.bx)
  }

  // '/' or '\'
  slant(leg) {
    return (leg.bx - leg.ax) * (leg.by - leg.ay) > 0 ? '\\' : '/'
  }

  note(leg) {
    const kind = this.kind(leg)
    if (kind === 'line') {
      const k = segKey(leg.ax, leg.ay, leg.bx, leg.by)
      if (!this.lines.has(k)) this.lines.set(k, [])
      this.lines.get(k).push(leg)
      if (this.pal[leg.t]?.kind === 'bs') this.made[leg.t]++
      return
    }
    const c = this.square(leg)
    const list = this.at.get(c) || []
    const before = this.isCross(list)
    list.push(leg)
    this.at.set(c, list)
    if (kind === 'bead') this.made[leg.t]++
    else if (!before && this.isCross(list)) {
      this.crosses++
      this.made[leg.t]++
    }
  }

  isCross(list) {
    let a = false, b = false
    for (const l of list || []) if (this.pal[l.t]?.kind === 'x') this.slant(l) === '/' ? (a = true) : (b = true)
    return a && b
  }

  // The cross on a square: its two legs in the order laid, or null.
  cross(c) {
    const legs = (this.at.get(c) || []).filter((l) => this.pal[l.t].kind === 'x')
    if (!this.isCross(legs)) return null
    const top = legs[legs.length - 1]
    const under = legs.filter((l) => this.slant(l) !== this.slant(top)).pop()
    return { under, top, extra: legs.length - 2 }
  }

  hasBead(c) {
    return (this.at.get(c) || []).some((l) => this.pal[l.t].kind === 'bead')
  }

  // --- The chart, laid on the cloth ----------------------------------------------------------------

  want(cx, cy) {
    const x = cx - this.m, y = cy - this.m
    return x < 0 || y < 0 || x >= this.chart.w || y >= this.chart.h ? -1 : this.chart.cells[y * this.chart.w + x]
  }

  get total() {
    return this.chart.stitches + this.chart.bs.length + this.chart.beads.length
  }

  // How much is on the cloth (not whether it's right: only Look it over says that).
  get done() {
    const lines = this.pal.reduce((n, p, t) => n + (p.kind === 'x' ? 0 : this.made[t]), 0)
    return this.crosses + lines
  }

  // --- Thread --------------------------------------------------------------------------------------

  // Inches a stitch takes: along the front, plus the carry on the back from where the thread was.
  cost(ax, ay, bx, by, from) {
    const front = Math.hypot(ax - bx, ay - by)
    const back = from ? Math.hypot(from[0] - ax, from[1] - ay) : 0
    return ((front + back) / this.count) * 1.12
  }

  strands(t) {
    return this.pal[t].kind === 'x' ? COUNTS[this.count].strands : 1
  }

  // A new length in the needle. start: 'loop' | 'knot' | 'tails' (how it's held at the back).
  load(t, len, start = 'tails') {
    const lost = start === 'loop' ? 0.2 : start === 'knot' ? 0.8 : 1.5
    this.needles[t] = { len, used: lost, tw: 0, up: null, last: null, start }
    this.lengths++
    this.inches += len * this.strands(t)
  }

  left(t) {
    const n = this.needles[t]
    return n ? Math.max(0, n.len - n.used) : 0
  }

  spare(t) {
    return Math.max(0, this.left(t) - TAIL)
  }

  // Fasten off: the tail is woven in and snipped.
  fasten(t) {
    delete this.needles[t]
  }

  // Can the needle go down here? '' or why not.
  why(t, ax, ay, bx, by) {
    const n = this.needles[t]
    if (!n) return 'empty'
    if (ax === bx && ay === by) return 'same'
    if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) > REACH) return 'far'
    if (n.used + this.cost(ax, ay, bx, by, null) > n.len - TAIL + 0.3) return 'short'
    return ''
  }

  // The needle comes up. The carry along the back is paid for here.
  up(t, x, y) {
    const n = this.needles[t]
    const carry = n.last ? this.cost(n.last[0], n.last[1], x, y, null) : 0
    if (n.used + carry > n.len - TAIL + 0.3) return 'short'
    n.used += carry
    n.up = [x, y]
    return ''
  }

  unUp(t) {
    const n = this.needles[t]
    if (!n?.up) return
    if (n.last) n.used -= this.cost(n.last[0], n.last[1], n.up[0], n.up[1], null)
    n.up = null
  }

  down(t, x, y) {
    const n = this.needles[t]
    const [ax, ay] = n.up
    const leg = { ax, ay, bx: x, by: y, t, cut: n.last ? 0 : 1, tw: n.tw > 1 ? 1 : 0 }
    n.used += this.cost(ax, ay, x, y, null)
    n.up = null
    n.last = [x, y]
    n.tw += 0.035
    this.legs.push(leg)
    this.note(leg)
    return leg
  }

  // Cozy: a whole cross, bead or backstitch in one go. The thread takes care of itself: a new
  // length when the old one is used up, or when the next square is too far to carry to.
  // Returns { legs, rethread } or null if there's nothing to do there.
  quick(t, cx, cy, len) {
    const kind = this.pal[t].kind
    const path = kind === 'bead' ? [[cx, cy + 1, cx + 1, cy]] : [[cx, cy + 1, cx + 1, cy], [cx + 1, cy + 1, cx, cy]]
    return this.sew(t, path, len)
  }

  sew(t, path, len) {
    let n = this.needles[t]
    let rethread = false
    const [x, y] = path[0]
    const need = path.reduce((s, p) => s + this.cost(...p, null), 0) + 0.35
    if (!n || n.used + need > n.len - TAIL + 0.3 || (n.last && Math.hypot(n.last[0] - x, n.last[1] - y) > 6)) {
      this.load(t, len, this.strands(t) % 2 ? 'tails' : 'loop')
      n = this.needles[t]
      rethread = true
    }
    const legs = path.map(([ax, ay, bx, by]) => {
      if (n.last) n.used += this.cost(n.last[0], n.last[1], ax, ay, null)
      n.up = [ax, ay]
      n.tw = 0
      return this.down(t, bx, by)
    })
    return { legs, rethread }
  }

  // --- Unpicking -------------------------------------------------------------------------------------

  remove(gone) {
    const set = new Set(gone)
    // A thread picked out of the middle leaves two ends, so what follows starts afresh.
    const cutNext = new Set()
    for (const leg of this.legs) {
      if (set.has(leg)) cutNext.add(leg.t)
      else if (cutNext.has(leg.t)) {
        // Mending, not waste: the score doesn't count a length that starts here because of it.
        if (!leg.cut) leg.fix = 1
        leg.cut = 1
        cutNext.delete(leg.t)
      }
    }
    // Only the newest stitches of a length give their thread back to the needle.
    for (const t of new Set(gone.map((l) => l.t))) {
      const n = this.needles[t]
      const mine = this.legs.filter((l) => l.t === t)
      while (n && mine.length && set.has(mine[mine.length - 1])) {
        if (n.up) this.unUp(t)
        const l = mine.pop()
        const prev = mine[mine.length - 1]
        n.used -= this.cost(l.ax, l.ay, l.bx, l.by, l.cut ? null : prev && [prev.bx, prev.by])
        n.last = l.cut || !prev ? null : [prev.bx, prev.by]
        if (l.cut) break
      }
      if (n) n.used = Math.max(0.2, n.used)
    }
    this.legs = this.legs.filter((l) => !set.has(l))
    this.index()
  }

  // What the unpicker takes at a point: a backstitch line if one is close, else the square's
  // stitches (all of them in cozy; only the top leg when counted).
  pickAt(x, y) {
    let best = null, near = 0.28
    for (const list of this.lines.values()) {
      const l = list[list.length - 1]
      const dx = l.bx - l.ax, dy = l.by - l.ay
      const k = Math.min(1, Math.max(0, ((x - l.ax) * dx + (y - l.ay) * dy) / (dx * dx + dy * dy)))
      const d = Math.hypot(x - l.ax - k * dx, y - l.ay - k * dy)
      if (d < near) { near = d; best = l }
    }
    if (best) return [best]
    const list = this.at.get(Math.floor(y) * this.W + Math.floor(x)) || []
    if (!list.length) return []
    const bead = list.filter((l) => this.pal[l.t].kind === 'bead')
    if (bead.length) return bead
    return this.mode === 'counted' ? [list[list.length - 1]] : [...list]
  }

  // --- Look it over ------------------------------------------------------------------------------------

  // Compares the cloth with the chart. A whole design shifted a few squares over is still right
  // (that happens on real cloth), so the best-fitting place is found first. Crosses only have to
  // lie the same way as each other; which way is the stitcher's choice.
  check() {
    const { chart, W, m } = this
    const crosses = new Map()
    for (const c of this.at.keys()) {
      const x = this.cross(c)
      if (x) crosses.set(c, x)
    }
    const keyOf = (t) => this.pal[t]?.key
    let best = { hit: -1, dx: 0, dy: 0 }, home = 0
    // A handful of stitches could fit almost anywhere, so they're taken where they are.
    const reach = this.mode === 'counted' && crosses.size >= 12 ? MARGIN : 0
    for (let dy = -reach; dy <= reach; dy++)
      for (let dx = -reach; dx <= reach; dx++) {
        let hit = 0
        for (const [c, x] of crosses) {
          const v = this.want((c % W) - dx, Math.floor(c / W) - dy)
          if (v >= 0) hit += keyOf(x.top.t) === chart.pal[v].key ? 2 : 1
        }
        if (!dx && !dy) home = hit
        if (hit > best.hit || (hit === best.hit && Math.abs(dx) + Math.abs(dy) < Math.abs(best.dx) + Math.abs(best.dy))) best = { hit, dx, dy }
      }
    if (best.hit < home * 1.15) best = { hit: home, dx: 0, dy: 0 }
    const { dx, dy } = best
    const r = { dx, dy, missing: [], colour: [], crossed: [], half: [], extra: [], lines: 0, beads: 0, stray: [], lineSpots: [], beadSpots: [] }
    let back = 0
    for (const x of crosses.values()) if (this.slant(x.top) === '\\') back++
    const way = back * 2 >= crosses.size ? '\\' : '/'
    r.way = way
    for (let y = 0; y < chart.h; y++)
      for (let x = 0; x < chart.w; x++) {
        const v = chart.cells[y * chart.w + x]
        if (v < 0) continue
        const c = (y + m + dy) * W + x + m + dx
        const got = crosses.get(c)
        if (!got) (this.at.get(c)?.some((l) => this.pal[l.t].kind === 'x') ? r.half : r.missing).push(c)
        else if (keyOf(got.top.t) !== chart.pal[v].key || keyOf(got.under.t) !== chart.pal[v].key) r.colour.push(c)
        if (got && this.slant(got.top) !== way) r.crossed.push(c)
      }
    for (const [c, list] of this.at) {
      if (!list.some((l) => this.pal[l.t].kind === 'x')) continue
      if (this.want((c % W) - dx, Math.floor(c / W) - dy) < 0) r.extra.push(c)
    }
    const wanted = new Set(chart.bs.map((b) => segKey(b.x1 + m + dx, b.y1 + m + dy, b.x2 + m + dx, b.y2 + m + dy)))
    for (const k of wanted) if (!this.lines.has(k)) {
      const [ax, ay, bx, by] = k.split(',').map(Number)
      r.lines++
      r.lineSpots.push({ x: (ax + bx) / 2 - 0.5, y: (ay + by) / 2 - 0.5 })
    }
    for (const [k, list] of this.lines) if (!wanted.has(k)) r.stray.push(...list)
    for (const b of chart.beads) if (!this.hasBead((b.y + m + dy) * W + b.x + m + dx)) {
      r.beads++
      r.beadSpots.push({ x: b.x + m + dx, y: b.y + m + dy })
    }
    r.wrong = r.colour.length + r.extra.length + r.stray.length
    r.toDo = r.missing.length + r.half.length + r.lines + r.beads
    r.right = r.toDo + r.wrong + r.crossed.length === 0
    return r
  }

  // --- Saving ---------------------------------------------------------------------------------------------

  pack() {
    const legs = this.legs
      .map((l) => {
        const a = l.ay * (this.W + 1) + l.ax
        const rel = (l.by - l.ay + REACH) * 7 + (l.bx - l.ax + REACH)
        return B64[a >> 12] + B64[(a >> 6) & 63] + B64[a & 63] + B64[rel] + B64[l.t] + B64[l.cut | (l.tw << 1) | (l.fix ? 4 : 0)]
      })
      .join('')
    return {
      v: 1, mode: this.mode, count: this.count, cloth: this.cloth, hoop: this.hoop, finish: this.finish, legs,
      pal: this.chart.free ? this.pal.map((p) => [p.key, p.kind]) : undefined,
      needles: this.needles, marks: this.marks, ticks: [...this.ticks], seconds: Math.round(this.seconds),
      looks: this.looks, inches: Math.round(this.inches), lengths: this.lengths, done: this.done, total: this.total,
    }
  }

  static unpack(chart, s) {
    const w = new Work(chart, s)
    if (chart.free && s.pal) w.pal = s.pal.map(([key, kind]) => ({ key, kind, n: 0 }))
    const n = (i) => B64.indexOf(s.legs[i])
    for (let i = 0; i + 5 < s.legs.length; i += 6) {
      const a = (n(i) << 12) | (n(i + 1) << 6) | n(i + 2)
      const ax = a % (w.W + 1), ay = Math.floor(a / (w.W + 1)), rel = n(i + 3), f = n(i + 5)
      w.legs.push({ ax, ay, bx: ax + (rel % 7) - REACH, by: ay + Math.floor(rel / 7) - REACH, t: n(i + 4), cut: f & 1, tw: (f >> 1) & 1, ...(f & 4 ? { fix: 1 } : {}) })
    }
    Object.assign(w, { needles: s.needles || {}, marks: s.marks || [], ticks: new Set(s.ticks || []), seconds: s.seconds || 0, looks: s.looks || 0, inches: s.inches || 0, lengths: s.lengths || 0 })
    w.index()
    return w
  }

  // Free stitching: any color can join the palette. Returns its thread number.
  thread(key, kind = 'x') {
    let t = this.pal.findIndex((p) => p.key === key && p.kind === kind)
    if (t < 0) {
      if (this.pal.length >= 62) return -1
      t = this.pal.push({ key, kind, n: 0 }) - 1
      this.made.push(0)
    }
    return t
  }
}
