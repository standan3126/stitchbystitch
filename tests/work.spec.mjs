// The rules of stitching, tested without a screen.
import { expect, test } from '@playwright/test'
import { BY_ID, DMC } from '../js/dmc.js'
import { PATTERNS } from '../js/patterns.js'
import { scorePiece, threadUse } from '../js/score.js'
import { decodeCells, encodeCells, readChart, Work } from '../js/work.js'

const get = (id) => readChart(PATTERNS.find((p) => p.id === id))
// One cross, by hand. order: which leg goes first.
function cross(w, t, x, y, order = '/\\') {
  for (const d of order) {
    if (!w.needles[t] || w.spare(t) < 1) w.load(t, 30, 'knot')
    expect(w.up(t, ...(d === '/' ? [x, y + 1] : [x + 1, y + 1]))).toBe('')
    w.down(t, ...(d === '/' ? [x + 1, y] : [x, y]))
  }
}
function sewAll(w, { shift = 0, order } = {}) {
  for (let y = 0; y < w.chart.h; y++) for (let x = 0; x < w.chart.w; x++) {
    const t = w.chart.cells[y * w.chart.w + x]
    if (t >= 0) cross(w, t, x + w.m + shift, y + w.m, order)
  }
}

test('every pattern is sound: real DMC numbers, full grids, nothing off the edge', () => {
  expect(DMC.length).toBe(489)
  for (const p of PATTERNS) {
    const c = readChart(p)
    expect(c.cells.length, p.id).toBe(p.w * p.h)
    for (const t of c.pal) for (const n of t.key.split('+')) expect(BY_ID.has(n), `${p.id} ${n}`).toBe(true)
    for (const b of c.bs) { expect(Math.max(Math.abs(b.x1 - b.x2), Math.abs(b.y1 - b.y2)), p.id).toBe(1); for (const v of [b.x1, b.x2]) expect(v >= 0 && v <= p.w).toBe(true); for (const v of [b.y1, b.y2]) expect(v >= 0 && v <= p.h).toBe(true) }
    for (const b of c.beads) expect(b.x >= 0 && b.y >= 0 && b.x < p.w && b.y < p.h, p.id).toBe(true)
    expect(c.pal.length).toBeLessThan(62)
    expect(encodeCells(decodeCells(p.cells))).toBe(encodeCells(c.cells))
  }
})

test('every pattern can be sewn to the end the printed way', () => {
  for (const p of PATTERNS) {
    const w = new Work(readChart(p))
    for (let t = 0; t < w.pal.length; t++) if (w.pal[t].kind === 'x') for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) if (w.want(x, y) === t) w.quick(t, x, y, 18)
    for (const b of w.chart.bs) w.sew(b.t, [[b.x1 + w.m, b.y1 + w.m, b.x2 + w.m, b.y2 + w.m]], 18)
    for (const b of w.chart.beads) w.quick(b.t, b.x + w.m, b.y + w.m, 18)
    expect(w.done, p.id).toBe(w.total)
    expect(w.check().right, p.id).toBe(true)
    for (const n of Object.values(w.needles)) expect(n.used).toBeLessThanOrEqual(n.len)
  }
})

test('counted: a right piece, and either way of crossing, both pass', () => {
  for (const order of ['/\\', '\\/']) {
    const w = new Work(get('heart'), { mode: 'counted' })
    sewAll(w, { order })
    const r = w.check()
    expect([r.right, r.way]).toEqual([true, order[1]])
  }
})

test('counted: a cross lying the other way is found, and only that one', () => {
  const w = new Work(get('heart'), { mode: 'counted' })
  sewAll(w)
  const c = [...w.at.keys()][20], x = c % w.W, y = Math.floor(c / w.W), t = w.want(x, y)
  w.remove([...w.at.get(c)])
  expect(w.check().missing).toEqual([c])
  cross(w, t, x, y, '\\/')
  const r = w.check()
  expect(r.crossed).toEqual([c])
  expect(r.toDo).toBe(0)
  expect(r.right).toBe(false)
})

test('counted: wrong color, stray squares and halves are told apart', () => {
  const w = new Work(get('heart'), { mode: 'counted' })
  sewAll(w)
  const c = [...w.at.keys()][30], x = c % w.W, y = Math.floor(c / w.W), t = w.want(x, y)
  w.remove([...w.at.get(c)])
  cross(w, (t + 1) % 4, x, y)
  cross(w, 0, 1, 1)
  const c2 = [...w.at.keys()][60]
  w.remove([w.at.get(c2)[1]])
  const r = w.check()
  expect([r.colour, r.extra, r.half]).toEqual([[c], [1 * w.W + 1], [c2]])
})

test('counted: a whole design a few squares over is still right', () => {
  const w = new Work(get('heart'), { mode: 'counted' })
  sewAll(w, { shift: 3 })
  const r = w.check()
  expect([r.dx, r.dy, r.right]).toEqual([3, 0, true])
})

test('counted: a few stitches in the middle are taken where they are', () => {
  const w = new Work(get('strawberry'), { mode: 'counted' })
  const x = w.m + 11, y = w.m + 15
  cross(w, w.want(x, y), x, y)
  const r = w.check()
  expect([r.dx, r.dy, r.wrong]).toEqual([0, 0, 0])
})

test('thread: it runs out, long reaches are refused, unpicking gives it back', () => {
  const w = new Work(get('heart'), { mode: 'counted' })
  w.load(0, 12, 'loop')
  let n = 0
  while (n < 200) {
    if (w.up(0, n % 15, 5) || w.why(0, n % 15, 5, (n % 15) + 1, 4)) break
    w.down(0, (n % 15) + 1, 4)
    n++
  }
  expect(n).toBeGreaterThan(15)
  expect(n).toBeLessThan(80)
  const w2 = new Work(get('heart'), { mode: 'counted' })
  w2.load(0, 18, 'knot')
  const fresh = w2.left(0)
  w2.up(0, 5, 5)
  expect(w2.why(0, 5, 5, 9, 5)).toBe('far')
  const leg = w2.down(0, 6, 4)
  expect(w2.left(0)).toBeLessThan(fresh)
  w2.remove([leg])
  expect(w2.left(0)).toBeCloseTo(fresh, 5)
})

test('saving keeps everything', () => {
  const w = new Work(get('bee'), { mode: 'counted', cloth: 'sage', count: 16, hoop: 'heart', finish: 'brass' })
  sewAll(w)
  w.marks.push({ k: 'blue', p: [1, 2, 3, 2] })
  w.ticks.add(9)
  const s = JSON.parse(JSON.stringify(w.pack())), b = Work.unpack(get('bee'), s)
  expect(b.legs).toEqual(w.legs)
  expect([b.done, b.cloth, b.count, b.hoop, b.finish, b.marks.length, b.ticks.has(9)]).toEqual([w.done, 'sage', 16, 'heart', 'brass', 1, true])
  expect(b.needles).toEqual(s.needles)
})

// Each color in the order a sensible person would: always the nearest square next.
function sewWell(w, { order = '/\\', skip = () => false, mix = false } = {}) {
  for (let t = 0; t < w.pal.length; t++) {
    const left = []
    for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) if (w.want(x, y) === t && !skip(x, y)) left.push([x, y])
    let p = left[0]
    if (mix) left.sort((a, b) => ((a[0] * 7 + a[1] * 13) % 17) - ((b[0] * 7 + b[1] * 13) % 17))
    while (left.length) {
      const i = mix ? 0 : left.reduce((m, q, j) => (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) * 1.4 < Math.abs(left[m][0] - p[0]) + Math.abs(left[m][1] - p[1]) * 1.4 ? j : m), 0)
      p = left.splice(i, 1)[0]
      if (w.needles[t]) w.needles[t].tw = 0
      for (const d of order) {
        const a = d === '/' ? [p[0], p[1] + 1] : [p[0] + 1, p[1] + 1], b = d === '/' ? [p[0] + 1, p[1]] : [p[0], p[1]]
        if (!w.needles[t] || w.up(t, ...a) || w.why(t, ...a, ...b)) { w.unUp(t); w.load(t, 18, 'loop'); w.up(t, ...a) }
        w.down(t, ...b)
      }
    }
  }
}

test('score: a right piece sewn along in patches scores 100, on every pattern without extras', () => {
  for (const p of PATTERNS) {
    const c = readChart(p)
    if (c.bs.length || c.beads.length) continue
    const w = new Work(c, { mode: 'counted' })
    sewWell(w)
    const s = scorePiece(w)
    expect([s.score, s.reasons], p.id).toEqual([100, []])
  }
})

test('score: hopping about costs points for thread, says so, and shows where', () => {
  const w = new Work(get('heart'), { mode: 'counted' }), good = new Work(get('heart'), { mode: 'counted' })
  sewWell(w, { mix: true })
  sewWell(good)
  expect(threadUse(w).used).toBeGreaterThan(threadUse(good).used * 1.4)
  expect(threadUse(w).par).toBeCloseTo(threadUse(good).par, 5)
  const s = scorePiece(w)
  expect(s.reasons.map((r) => r.id)).toEqual(['thread'])
  expect(s.reasons[0].how).toContain('hopping')
  expect(s.reasons[0].spots.length).toBeGreaterThan(3)
})

test('score: every slip has a reason, a place and advice, and the points add up', () => {
  const w = new Work(get('heart'), { mode: 'counted' })
  const lost = [w.m + 8, w.m + 9]
  sewWell(w, { skip: (x, y) => x === lost[0] && y === lost[1] })
  const c = [...w.at.keys()].find((k) => k % w.W === w.m + 8 && Math.floor(k / w.W) === w.m + 7)
  const x = c % w.W, y = Math.floor(c / w.W), t = w.want(x, y)
  w.remove([...w.at.get(c)])
  cross(w, t, x, y, '\\/')
  w.legs[4].tw = 1
  w.marks.push({ k: 'pencil', p: [1, 1, 5, 1] })
  const s = scorePiece(w), ids = s.reasons.map((r) => r.id)
  expect(ids).toEqual(expect.arrayContaining(['crossed', 'missing', 'twisted', 'pencil']))
  expect(ids).not.toContain('thread')
  expect(s.reasons.find((r) => r.id === 'missing').spots).toEqual([{ x: lost[0], y: lost[1], kind: 'missing' }])
  expect(s.reasons.find((r) => r.id === 'crossed').spots).toEqual([{ x, y, kind: 'crossed' }])
  for (const r of s.reasons) { expect(r.lost).toBeGreaterThan(0); expect(r.how.length).toBeGreaterThan(20) }
  expect(s.score).toBe(100 - s.reasons.reduce((n, r) => n + r.lost, 0))
  // The same after saving and opening again.
  expect(scorePiece(Work.unpack(get('heart'), JSON.parse(JSON.stringify(w.pack()))))).toEqual(s)
})

test('score: mending a slip gives its points back', () => {
  const w = new Work(get('heart'), { mode: 'counted' })
  sewWell(w)
  const c = [...w.at.keys()][40], x = c % w.W, y = Math.floor(c / w.W), t = w.want(x, y)
  w.remove([...w.at.get(c)])
  expect(scorePiece(w).score).toBeLessThan(100)
  cross(w, t, x, y)
  expect(scorePiece(w).score).toBe(100)
})
