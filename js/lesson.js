// The optional lesson for counted cross stitch: short, hands-on, on a scrap of real cloth.
import { button, closeSheet, el, sheet } from './ui.js'
import { eyeOf, fillCloth, inkOn, looseThread, needle, symbolOf, threadHex } from './materials.js'
import { paintBack, paintWork } from './stage.js'
import { readChart, Work } from './work.js'

const scrap = (w, h, count = 14) => {
  const work = new Work(readChart({ id: 'scrap', w, h, pal: ['321', '312'], cells: `.!${w * h}!`, bs: [], beads: [], cloth: 'white', hoop: 'square' }), { mode: 'counted', count })
  work.load(0, 99, 'knot')
  work.load(1, 99, 'knot')
  return work
}
const sew = (w, t, ...holes) => { for (let i = 0; i < holes.length; i += 2) { w.up(t, ...holes[i]); w.needles[t].tw = 0; w.down(t, ...holes[i + 1]) } }
const SW = (x, y) => [[x, y + 1], [x + 1, y]], NW = (x, y) => [[x + 1, y + 1], [x, y]]
const cross = (w, x, y, flip = false, t = 0) => sew(w, t, ...(flip ? [...NW(x, y), ...SW(x, y)] : [...SW(x, y), ...NW(x, y)]))
const sewnInches = (w, t = 0) => { let n = 0, last = null; for (const l of w.legs) if (l.t === t) { n += w.cost(l.ax, l.ay, l.bx, l.by, last); last = [l.bx, l.by] } return n }

// Fifteen crosses, five by three with cloth to spare: across and back, a row at a time.
const inRows = (w) => {
  for (let y = 1; y < 4; y++) {
    for (let x = 1; x < 6; x++) sew(w, 0, ...SW(x, y))
    for (let x = 5; x > 0; x--) sew(w, 0, ...NW(x, y))
  }
}

export function openLesson({ sfx, table, finish, onClose }) {
  const canvas = el('canvas', { className: 'bench lesson', label: 'A scrap of cloth to practise on' })
  const text = el('p'), note = el('p', { className: 'soft lesson-note' }), step = el('span', { className: 'soft' })
  const back = button('quiet', 'Back', () => go(at - 1)), next = button('go', 'Next', () => (at === LESSONS.length - 1 ? closeSheet() : go(at + 1)))
  const extra = el('div', { className: 'picks lesson-picks' })
  let live = true, at = 0, g, d, W, H, state = {}, t0 = 0
  const fit = () => {
    d = Math.min(3, devicePixelRatio || 1)
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = W * d
    canvas.height = H * d
    g = canvas.getContext('2d')
  }

  // Draws a scrap of work with square (x0, y0) at the top left, s px a square.
  const lay = (w, x, y, s, cols, rows, { reverse = false, skip } = {}) => {
    g.save()
    g.beginPath()
    g.rect(x, y, cols * s, rows * s)
    g.clip()
    if (reverse) { g.translate(2 * x + cols * s, 0); g.scale(-1, 1) }
    fillCloth(g, 'white', 0, 0, cols, rows, x, y, s)
    reverse ? paintBack(g, w, x, y, s) : paintWork(g, w, x, y, s, { skip })
    g.restore()
  }
  const label = (s, x, y, { size = 13, color = null, align = 'center' } = {}) => {
    g.font = `600 ${size}px system-ui, sans-serif`
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillStyle = color || (table === '#23140a' ? '#ffcf9a' : '#33291f')
    g.fillText(s, x, y)
  }
  const badge = (n, x, y, on) => {
    g.fillStyle = on ? '#b5721a' : 'rgba(255,250,240,.92)'
    g.strokeStyle = '#b5721a'
    g.lineWidth = 2
    g.beginPath()
    g.arc(x, y, on ? 14 + Math.sin(performance.now() / 260) * 1.5 : 12, 0, 7)
    g.fill()
    g.stroke()
    label(String(n), x, y + 0.5, { color: on ? '#fff' : '#8a5210' })
  }
  // One leg growing from hole to hole, with the needle leading it.
  const growing = (key, a, b, k, x, y, s) => {
    const p = [x + a[0] * s, y + a[1] * s], q = [x + (a[0] + (b[0] - a[0]) * k) * s, y + (a[1] + (b[1] - a[1]) * k) * s]
    const n = [q[0], q[1] - Math.sin(k * Math.PI) * s * 0.3], len = Math.min(110, s * 1.7)
    looseThread(g, key, [p, q], s * 0.26)
    const e = eyeOf(...n, -0.7, len)
    looseThread(g, key, [p, [(p[0] + e[0]) / 2 + s * 0.2, (p[1] + e[1]) / 2 + s * 0.5], e], s * 0.13)
    needle(g, finish, ...n, -0.7, len, { lift: 0.5 })
  }
  const says = (s) => (note.textContent = s)
  const solved = (s) => { state.done = true; says(s); next.disabled = false; sfx.thread() }

  const LESSONS = [
    {
      title: 'Holes, not squares',
      text: 'Aida is woven in little blocks with a hole at each corner. Your needle only ever goes through the holes. Four holes around one block make room for one cross.',
      draw() {
        const s = Math.min(W / 4, H / 3.2), x = (W - s * 3) / 2, y = (H - s * 3) / 2 + 2
        lay(state.w ||= scrap(3, 3), x, y, s, 3, 3)
        const k = 0.5 + 0.5 * Math.sin(performance.now() / 420)
        g.strokeStyle = `rgba(181,114,26,${0.5 + 0.5 * k})`
        g.lineWidth = 3
        for (const [a, b] of [[1, 1], [2, 1], [1, 2], [2, 2]]) { g.beginPath(); g.arc(x + a * s, y + b * s, 12 + k * 3, 0, 7); g.stroke() }
      },
    },
    {
      title: 'One cross',
      text: 'Up through one corner, down through the opposite one: that’s half a cross. Then the other two corners, over the top. Try it: tap the holes in order.',
      wait: true,
      start() { state = { w: scrap(3, 3), n: 0 }; says('Tap hole 1.') },
      holes: [[1, 2], [2, 1], [2, 2], [1, 1]],
      place() { const s = Math.min(W / 4, H / 3.2); return [(W - s * 3) / 2, (H - s * 3) / 2 + 2, s] },
      draw(now) {
        const [x, y, s] = this.place(), { w } = state
        if (state.move) {
          const k = Math.min(1, (now - state.move.t) / 480), l = w.legs[w.legs.length - 1]
          lay(w, x, y, s, 3, 3, { skip: k < 1 ? new Set([l]) : undefined })
          if (k < 1) growing('321', [l.ax, l.ay], [l.bx, l.by], k, x, y, s)
        } else lay(w, x, y, s, 3, 3)
        if (state.n % 2 === 1) needle(g, finish, x + this.holes[state.n - 1][0] * s + 8, y + this.holes[state.n - 1][1] * s - 8, -0.7, 100, { lift: 0.8 })
        if (!state.done) this.holes.forEach((h, i) => i >= state.n && badge(i + 1, x + h[0] * s, y + h[1] * s, i === state.n))
      },
      tap(px, py) {
        if (state.done) return
        const [x, y, s] = this.place(), h = this.holes[state.n]
        if (Math.hypot(px - x - h[0] * s, py - y - h[1] * s) > s * 0.45) return says(`Look for hole ${state.n + 1}.`)
        state.n++
        if (state.n % 2) { sfx.pop(true); state.w.up(0, ...h); return says(state.n === 1 ? 'The needle’s up. Now down through 2.' : 'Up again. Now down through 4, over the first stitch.') }
        state.w.down(0, ...h)
        state.move = { t: performance.now() }
        sfx.pop(false)
        setTimeout(() => sfx.pull(6), 200)
        state.n === 4 ? solved('That’s a cross stitch. Everything else is this, again and again.') : says('Half a cross. Now up through 3.')
      },
    },
    {
      title: 'Top stitches all lie one way',
      text: 'It doesn’t matter which way you choose, only that every cross matches. Thread shines, so one that’s crossed the other way catches the light differently and stands out. Tap the odd one.',
      wait: true,
      start() {
        const w = scrap(4, 2)
        for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) cross(w, x, y, x === 2 && y === 1)
        state = { w }
        says('One of these has its top stitch lying the other way.')
      },
      place() { const s = Math.min((W - 24) / 4, (H - 16) / 2); return [(W - s * 4) / 2, (H - s * 2) / 2, s] },
      draw() {
        const [x, y, s] = this.place()
        lay(state.w, x, y, s, 4, 2)
        if (!state.done) return
        g.strokeStyle = 'rgba(120,70,200,.95)'
        g.lineWidth = 4
        g.beginPath()
        g.arc(x + 2.5 * s, y + 1.5 * s, s * 0.6, 0, 7)
        g.stroke()
      },
      tap(px, py) {
        if (state.done) return
        const [x, y, s] = this.place(), cx = Math.floor((px - x) / s), cy = Math.floor((py - y) / s)
        cx === 2 && cy === 1 ? solved('That’s it. To keep them alike, always sew the same half first: / then \\, every time.') : says('That one matches its neighbours. Look at which stitch is on top.')
      },
    },
    {
      title: 'Work along the row',
      text: 'For a patch of one color, sew the first halves going across, then come back sewing the second halves. Then drop down to the next row.',
      start() {
        const w = scrap(7, 5)
        inRows(w)
        state = { w, says: '' }
      },
      draw(now) {
        const s = Math.min(W / 7, H / 5), x = (W - s * 7) / 2, y = (H - s * 5) / 2
        const k = (Math.max(0, now - t0) / 330) % (30 + 7), i = Math.min(30, Math.floor(k)), legs = state.w.legs
        lay(state.w, x, y, s, 7, 5, { skip: new Set(legs.slice(i)) })
        if (i < 30) growing('321', [legs[i].ax, legs[i].ay], [legs[i].bx, legs[i].by], Math.min(1, (k - i) * 1.2), x, y, s)
        const now2 = i === 30 ? 'Fifteen crosses, all lying the same way.' : i % 10 < 5 ? 'Going across: first halves.' : 'Coming back: second halves on top.'
        if (now2 !== state.says) says((state.says = now2))
      },
    },
    {
      title: 'Hopping about wastes thread',
      text: 'Between stitches, the thread travels across the back. Watch the back of the same fifteen crosses, sewn two ways.',
      start() {
        const rows = scrap(7, 5), hop = scrap(7, 5)
        inRows(rows)
        for (const n of [0, 9, 3, 12, 6, 14, 1, 8, 10, 4, 11, 2, 13, 5, 7]) cross(hop, 1 + (n % 5), 1 + Math.floor(n / 5))
        state = { rows, hop, way: 'rows', front: false, t: performance.now(), most: sewnInches(hop) }
        const set = (patch) => { Object.assign(state, patch); if (patch.way) state.t = performance.now(); paint() }
        const paint = () => {
          extra.replaceChildren(
            button('pick', 'In rows', () => set({ way: 'rows' }), { pressed: state.way === 'rows' }),
            button('pick', 'Hopping', () => set({ way: 'hop' }), { pressed: state.way === 'hop' }),
            button('pick', state.front ? 'See the back' : 'See the front', () => set({ front: !state.front })))
          says(state.front ? 'From the front, you can’t tell them apart. The difference is all in the thread.'
            : state.way === 'rows' ? 'Short, straight steps behind the cloth. Now try Hopping.' : 'Long jumps every time. Finish one patch before starting the next, and if a color’s next patch is far off, fasten off and start fresh there.')
        }
        paint()
      },
      draw(now) {
        const s = Math.min(W / 7, (H - 66) / 5), x = (W - s * 7) / 2, y = 0, w = state[state.way]
        const i = Math.min(30, Math.floor((now - state.t) / 190))
        const part = Object.create(w, { legs: { value: w.legs.slice(0, i) } })
        lay(state.front ? w : part, x, y, s, 7, 5, { reverse: !state.front, skip: state.front ? new Set(w.legs.slice(i)) : undefined })
        // The thread each way uses, side by side.
        const seen = state.seen ||= {}
        seen[state.way] = Math.max(seen[state.way] || 0, sewnInches(part))
        for (const [j, id, name] of [[0, 'rows', 'In rows'], [1, 'hop', 'Hopping']]) {
          const by = y + s * 5 + 10 + j * 27, long = W - 158, n = seen[id] || 0
          label(name, 12, by + 10, { align: 'left', size: 14 })
          g.fillStyle = 'rgba(90,60,25,.2)'
          g.beginPath(); g.roundRect(78, by + 3, long, 14, 7); g.fill()
          if (n) { g.fillStyle = id === 'rows' ? '#4d7a45' : '#a3283a'; g.beginPath(); g.roundRect(78, by + 3, Math.max(14, (long * n) / state.most), 14, 7); g.fill() }
          label(n ? `${n.toFixed(1)} in` : '–', W - 12, by + 10, { align: 'right', size: 14 })
        }
      },
    },
    {
      title: 'Count from the middle',
      text: 'Each square on the chart is one cross; its symbol says which color. The red arrows mark the middle of the chart, and the creases mark the middle of the cloth. Find the ■ on the chart, count, and tap where it goes on the cloth.',
      wait: true,
      start() { state = { w: scrap(7, 7) }; says('Count squares from the middle: how many right, how many down?') },
      place() { const s = Math.min((W - 42) / 14, (H - 40) / 7); return [(W - s * 14 - 18) / 2, (H - s * 7) / 2 + 12, s] },
      draw() {
        const [x, y, s] = this.place(), x2 = x + s * 7 + 18
        label('Chart', x + s * 3.5, y - 22)
        label('Cloth', x2 + s * 3.5, y - 22)
        g.fillStyle = '#fffdf6'
        g.fillRect(x, y, s * 7, s * 7)
        g.strokeStyle = 'rgba(40,25,10,.3)'
        g.lineWidth = 1
        for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(x + i * s, y); g.lineTo(x + i * s, y + 7 * s); g.moveTo(x, y + i * s); g.lineTo(x + 7 * s, y + i * s); g.stroke() }
        g.fillStyle = threadHex('321')
        g.fillRect(x + 5 * s, y + 4 * s, s, s)
        label(symbolOf(1), x + 5.5 * s, y + 4.55 * s, { size: s * 0.7, color: inkOn('321') })
        lay(state.w, x2, y, s, 7, 7)
        for (const [ox, c, w] of [[x, 'rgba(40,25,10,.85)', 2], [x2, 'rgba(70,45,20,.5)', 2.5]]) {
          g.strokeStyle = c
          g.lineWidth = w
          g.beginPath()
          g.moveTo(ox + 3 * s, y); g.lineTo(ox + 3 * s, y + 7 * s)
          g.moveTo(ox, y + 3 * s); g.lineTo(ox + 7 * s, y + 3 * s)
          g.stroke()
        }
        g.fillStyle = '#b91c1c'
        g.beginPath()
        g.moveTo(x + 3 * s, y); g.lineTo(x + 3 * s - 5, y - 8); g.lineTo(x + 3 * s + 5, y - 8)
        g.moveTo(x, y + 3 * s); g.lineTo(x - 8, y + 3 * s - 5); g.lineTo(x - 8, y + 3 * s + 5)
        g.fill()
      },
      tap(px, py) {
        if (state.done) return
        const [x, y, s] = this.place(), x2 = x + s * 7 + 18, cx = Math.floor((px - x2) / s), cy = Math.floor((py - y) / s)
        if (cx < 0 || cx > 6 || cy < 0 || cy > 6) return says('That’s the chart. Tap the same place on the cloth.')
        if (cx !== 5 || cy !== 4) return says(`Not quite: that’s ${Math.abs(cx - 5) + Math.abs(cy - 4) === 1 ? 'one square out' : 'a few squares out'}. Count from where the creases cross.`)
        cross(state.w, 5, 4)
        sfx.pull(5)
        solved('Right. On a big piece, rule a grid of tens on the cloth with the blue pen and count from the nearest line.')
      },
    },
    {
      title: 'Look after the thread',
      text: 'Each stitch twists the thread a little. Twisted floss lies thin and lets the cloth show. When “Let it untwist” lights up, tap it: the needle dangles and the thread unwinds.',
      start() {
        const a = scrap(3, 2), b = scrap(3, 2)
        for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) { cross(a, x, y); cross(b, x, y) }
        for (const l of b.legs) l.tw = 1
        state = { a, b }
        says('And when the thread runs short, fasten off and cut a new length. 18 inches suits most people.')
      },
      draw() {
        const s = Math.min((W - 44) / 6, (H - 60) / 2), y = (H - s * 2) / 2 + 12, x = (W - s * 6 - 20) / 2
        lay(state.a, x, y, s, 3, 2)
        lay(state.b, x + s * 3 + 20, y, s, 3, 2)
        label('Flat', x + s * 1.5, y - 18, { size: 14 })
        label('Twisted', x + s * 4.5 + 20, y - 18, { size: 14 })
      },
    },
    {
      title: 'How your score works',
      text: 'Every counted piece starts at 100. Points come off for crosses lying the wrong way, squares missed or half made, wrong colors, miscounts, twisted stitches, and using much more thread than the piece needed.',
      start() {
        const w = scrap(5, 5), heart = ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..']
        heart.forEach((r, y) => [...r].forEach((c, x) => c === 'x' && cross(w, x, y)))
        state = { w }
        says('The back is never judged for looks. Each finished piece shows what cost points, where, and how to do better next time. Unpicking is free, so fix what you like before you finish.')
      },
      draw() { const s = (H - 20) / 5; lay(state.w, (W - s * 5) / 2, 10, s, 5, 5) },
    },
  ]

  const go = (n) => {
    at = Math.max(0, Math.min(LESSONS.length - 1, n))
    const l = LESSONS[at]
    state = {}
    note.textContent = ''
    extra.replaceChildren()
    t0 = performance.now()
    document.querySelector('#sheet h2').textContent = l.title
    text.textContent = l.text
    step.textContent = `${at + 1} of ${LESSONS.length}`
    l.start?.()
    back.style.visibility = at ? '' : 'hidden'
    next.textContent = at === LESSONS.length - 1 ? 'I’m ready' : 'Next'
    next.disabled = !!l.wait
    pass.hidden = !l.wait
  }
  const pass = button('quiet', 'Skip this one', () => go(at + 1))
  canvas.onpointerdown = (e) => {
    const r = canvas.getBoundingClientRect()
    LESSONS[at].tap?.(e.clientX - r.left, e.clientY - r.top)
  }
  sheet('', [text, canvas, extra, note, next, el('div', { className: 'lesson-foot' }, back, step, pass)], { onClose: () => { live = false; onClose?.() }, fixed: true })
  fit()
  go(0)
  const draw = (now) => {
    if (!live) return
    requestAnimationFrame(draw)
    if (canvas.clientWidth !== W) fit()
    g.setTransform(d, 0, 0, d, 0, 0)
    g.fillStyle = table
    g.fillRect(0, 0, W, H)
    LESSONS[at].draw(now)
  }
  requestAnimationFrame(draw)
}
