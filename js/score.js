// The score of a counted piece, out of 100. No screen code, so tests can run it in Node.
//
// It starts at 100, and everything that takes points off comes with what happened, where, and what to
// do about it next time. The back isn't judged for looks, but thread is: hopping about uses more
// floss for the same crosses than working along in a line.

const START_END = 3 // inches a new length costs before it sews anything: held at the back, then woven in
const EASY = 0.2 // this much over the thriftiest route is ordinary good stitching, and costs nothing

// The thread a piece took, and what a thrifty stitcher would need for the very same stitches.
// Measured along the needle, in inches. Lengths cut because of unpicking are never counted.
export function threadUse(work) {
  const inch = 1.12 / work.count, usable = 18 - START_END
  const by = new Map()
  for (const l of work.legs) {
    if (!by.has(l.t)) by.set(l.t, [])
    by.get(l.t).push(l)
  }
  const out = { used: 0, par: 0, hops: [], hopInches: 0, cuts: 0, cutInches: 0, over: 0, worst: null }
  let worst = 0
  for (const [t, legs] of by) {
    const kind = work.pal[t].kind, base = kind === 'bs' ? 2 : 1
    let front = 0, back = 0, cuts = 0, last = null
    for (const l of legs) {
      front += Math.hypot(l.ax - l.bx, l.ay - l.by)
      if (l.cut) { if (!l.fix) cuts++ }
      else if (last) {
        const hop = Math.hypot(last.bx - l.ax, last.by - l.ay)
        back += hop
        if (hop > 2.9) out.hops.push({ x: Math.min(l.ax, l.bx), y: Math.min(l.ay, l.by), t, hop })
      }
      last = l
    }
    // Thriftiest: patches of touching stitches worked in lines, one square of thread behind each leg,
    // and the shortest way from patch to patch (or a fresh start where a patch is far off).
    const { gaps } = spread(legs.map((l) => [(l.ax + l.bx) / 2, (l.ay + l.by) / 2]))
    let far = 0, parBack = Math.max(0, legs.length - 1) * base
    for (const d of gaps) { parBack += d * 1.25; if (d > 5) far++ }
    const parSew = (front + parBack) * inch
    const parCuts = Math.max(1, Math.ceil(parSew / usable)) + far
    const used = (front + back) * inch + cuts * START_END, par = parSew + parCuts * START_END
    out.used += used
    out.par += par
    out.cuts += Math.max(0, cuts - parCuts)
    out.cutInches += Math.max(0, cuts - parCuts) * START_END
    out.hopInches += Math.max(0, back - parBack) * inch
    if (used - par > worst) { worst = used - par; out.worst = t }
  }
  out.over = out.par ? Math.max(0, out.used / out.par - 1) : 0
  return out
}

// How far apart the separate patches are: the links of the shortest net joining them all.
function spread(points) {
  const at = new Map()
  for (const [x, y] of points) at.set(`${x},${y}`, [x, y, -1])
  const all = [...at.values()], groups = []
  for (const p of all) {
    if (p[2] >= 0) continue
    const g = [p]
    p[2] = groups.length
    for (let i = 0; i < g.length; i++) for (let dy = -1; dy <= 1; dy += 0.5) for (let dx = -1; dx <= 1; dx += 0.5) {
      const n = at.get(`${g[i][0] + dx},${g[i][1] + dy}`)
      if (n && n[2] < 0) { n[2] = groups.length; g.push(n) }
    }
    groups.push(g)
  }
  const near = groups.map(() => Infinity), gaps = [], left = new Set(groups.keys())
  let g = 0
  left.delete(0)
  while (left.size) {
    for (const o of left) for (const a of groups[g]) for (const b of groups[o]) {
      const d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (d < near[o]) near[o] = d
    }
    g = [...left].reduce((m, o) => (near[o] < near[m] ? o : m))
    gaps.push(near[g] - 1)
    left.delete(g)
  }
  return { gaps }
}

const some = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

// { score, reasons: [{ id, lost, what, how, spots: [{ x, y, kind }] }], thread }
export function scorePiece(work, check = work.check()) {
  const { W } = work, total = Math.max(1, work.total), r = check
  const cells = (list, kind) => list.map((c) => ({ x: c % W, y: Math.floor(c / W), kind }))
  const lines = (list, kind) => list.map((l) => ({ x: Math.min(l.ax, l.bx), y: Math.min(l.ay, l.by), kind }))
  const reasons = []
  // weight: points for each slip as a share of the piece, so one slip matters less on a big one.
  const add = (id, n, weight, most, what, how, spots = []) => {
    if (n > 0) reasons.push({ id, n, lost: Math.min(most, Math.max(1, Math.round((n / total) * 100 * weight))), what, how, spots })
  }
  const top = r.way === '\\' ? '\\' : '/', under = top === '/' ? '\\' : '/'
  add('crossed', r.crossed.length, 1.5, 40, `${some(r.crossed.length, 'cross', 'crosses')} lying the other way`,
    `Most of yours have ${top} on top. Sew ${under} first and ${top} second, every time, and they all catch the light alike.`, cells(r.crossed, 'crossed'))
  add('missing', r.missing.length, 2, 60, `${some(r.missing.length, 'cross', 'crosses')} missed`,
    'Mark squares off on the chart as you sew them, and look over the piece before you finish.', cells(r.missing, 'missing'))
  add('half', r.half.length, 1.5, 40, `${some(r.half.length, 'cross', 'crosses')} only half made`,
    'If you sew a row of half stitches and come back along it, check that you came all the way back.', cells(r.half, 'missing'))
  add('colour', r.colour.length, 1.5, 40, `${some(r.colour.length, 'square')} in the wrong color`,
    'Tap a square on the chart to pick up its thread, so the symbol and the needle always agree.', cells(r.colour, 'wrong'))
  add('extra', r.extra.length, 1.5, 40, `${some(r.extra.length, 'square')} sewn where the chart is bare`,
    'Usually a miscount. Rule a grid of tens on the cloth and count from the nearest line.', cells(r.extra, 'wrong'))
  add('stray', r.stray.length, 1, 20, `${some(r.stray.length, 'stitch', 'stitches')} the chart doesn’t have`,
    'Often a needle one hole off. Hold your finger still for the close-up, then slide to the exact hole.', lines(r.stray, 'wrong'))
  add('lines', r.lines, 1.5, 30, `${some(r.lines, 'backstitch', 'backstitches')} missed`,
    'Backstitch goes on last, over the crosses. Pick its thread from the strip and follow the lines on the chart.', r.lineSpots.map((p) => ({ ...p, kind: 'missing' })))
  add('beads', r.beads, 1.5, 30, `${some(r.beads, 'bead')} missed`, 'Beads are the round marks on the chart, sewn on with one slanting stitch.', r.beadSpots.map((p) => ({ ...p, kind: 'missing' })))
  const twisted = work.legs.filter((l) => l.tw)
  add('twisted', twisted.length, 0.25, 10, `${some(twisted.length, 'stitch', 'stitches')} sewn with twisted thread`,
    'Twisted floss lies thin, and the cloth peeps through. When “Let it untwist” lights up, tap it before the next stitch.', lines(twisted, 'crossed'))
  const pencil = work.marks.filter((m) => m.k === 'pencil')
  if (pencil.length) reasons.push({ id: 'pencil', n: pencil.length, lost: Math.min(3, pencil.length), what: 'Pencil still shows on the cloth',
    how: 'Pencil doesn’t rinse out. Use the blue pen, or rub pencil lines out before you finish.', spots: [] })

  const thread = threadUse(work), past = Math.round((thread.over - EASY) * 100 * 0.45)
  if (past > 0) {
    const hops = thread.hopInches >= thread.cutInches
    const extra = Math.round(thread.used - thread.par), key = thread.worst === null ? '' : work.pal[thread.worst].key.replace('+', ' + ')
    reasons.push({ id: 'thread', n: extra, lost: Math.min(30, past),
      what: `About ${extra} ${extra === 1 ? 'inch' : 'inches'} more thread than it needed`,
      how: hops
        ? `Mostly from hopping between squares that don’t touch${key ? `, ${key} most of all` : ''}. Work along a row, then step to the next, and finish one patch before moving on.`
        : `Mostly from ${some(thread.cuts, 'extra length')}: each one spends about ${START_END} inches on starting and fastening off. Cut 18 inches or more, and sew until it runs short.`,
      spots: hops ? [...thread.hops].sort((a, b) => b.hop - a.hop).slice(0, 40).map((h) => ({ x: h.x, y: h.y, kind: 'hop' })) : [] })
  }
  reasons.sort((a, b) => b.lost - a.lost)
  const score = Math.max(0, 100 - reasons.reduce((n, q) => n + q.lost, 0))
  return { score, reasons, thread }
}

export const RIBBONS = [
  { from: 95, name: 'Blue ribbon', color: '#2f62b5' },
  { from: 85, name: 'Red ribbon', color: '#b72d3c' },
  { from: 70, name: 'White ribbon', color: '#f4efe4' },
]
export const ribbonFor = (score) => RIBBONS.find((r) => score >= r.from) || null
