// Getting a needle ready, by hand: cut a length, put it through the eye, tie it on.
import { button, closeSheet, el, radios, sheet } from './ui.js'
import { looseThread, needle, skein, threadLabel, threadName } from './materials.js'

// Opens the sheet for one thread. done({ len, start }) once the needle's ready.
export function threadNeedle({ key, strands, size, finish, sfx, table, last, done }) {
  const pick = { len: last?.len || 18, start: strands % 2 ? 'knot' : last?.start || 'loop' }
  if (pick.start === 'loop' && strands % 2) pick.start = 'knot'
  const canvas = el('canvas', { className: 'bench', label: 'Your thread' })
  const say = el('p', { className: 'soft' })
  const more = el('div', { className: 'options' })
  const go = button('go', 'Cut', () => cut())
  sheet(`DMC ${threadLabel(key)}`, [say, canvas, more, go], { onClose: () => { live = false } })
  let live = true, step = 'cut', g, d, W, H
  const fit = () => {
    d = Math.min(3, devicePixelRatio || 1)
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = W * d
    canvas.height = H * d
    g = canvas.getContext('2d')
  }
  fit()

  // --- 1: cut -----------------------------------------------------------------------------------------
  say.textContent = `${threadName(key)}. ${strands === 1 ? 'One strand' : `${strands} strands`} for this cloth. How long a piece?`
  more.append(
    radios('Length', [12, 18, 24, 30].map((n) => ({ id: n, name: `${n} in` })), pick.len, (n) => { pick.len = n; sfx.thread() }),
    el('p', { className: 'soft', textContent: '18 inches is the usual: fingertips to elbow. Longer means fewer refills, but it twists up sooner.' }),
    el('h3', { textContent: 'How to hold it at the back' }),
    radios('Start', [
      { id: 'loop', name: 'Loop', off: strands % 2 === 1 },
      { id: 'knot', name: 'Knot' },
      { id: 'tails', name: 'Tuck the tail' },
    ], pick.start, (s) => { pick.start = s; note.textContent = NOTES[s] }),
  )
  const NOTES = {
    loop: 'Neatest: no knot at all. The thread is folded in half and caught through its own loop. Needs an even number of strands.',
    knot: 'Quick and sure. Leaves a small bump on the back.',
    tails: 'The tail is held behind and covered by your first stitches. Uses a little more thread.',
  }
  const note = el('p', { className: 'soft', textContent: NOTES[pick.start] })
  more.append(note)

  let shown = pick.len, snipped = 0
  const cut = () => {
    if (step !== 'cut') return
    sfx.snip()
    snipped = performance.now()
    step = 'snip'
    setTimeout(() => live && eye(), 420)
  }

  // --- 2: the eye --------------------------------------------------------------------------------------
  let end = null, held = false, damp = false, auto = 0, thru = 0
  const hole = () => ({ x: W * 0.68, y: H * 0.46, r: { 22: 27, 24: 22, 26: 18, 28: 15 }[size] || 20 })
  const eye = () => {
    step = 'eye'
    say.textContent = `Size ${size} needle. Drag the end of the thread through the eye.`
    end = { x: W * 0.24, y: H * 0.6 }
    more.replaceChildren(el('div', { className: 'row' },
      button('quiet', 'Damp the end', (e) => { damp = true; sfx.water(); e.currentTarget.disabled = true; say.textContent = 'The stray fibres lie flat now. Drag it through.' }),
      button('quiet', 'Use a needle threader', () => { auto = performance.now(); sfx.thread() })))
    go.hidden = true
  }
  const through = () => {
    if (step !== 'eye') return
    step = 'thru'
    thru = performance.now()
    sfx.thread()
    setTimeout(() => live && (pick.start === 'knot' ? knot() : finishUp()), 620)
  }

  // --- 3: the knot --------------------------------------------------------------------------------------
  let turn = 0, prev = null, tight = 0
  const knot = () => {
    step = 'knot'
    say.textContent = 'Now the knot: draw a circle with your finger to wrap the end round.'
    more.replaceChildren(el('div', { className: 'row' }, button('quiet', 'Tie it for me', () => pullTight())))
  }
  const pullTight = () => {
    if (step !== 'knot') return
    step = 'tight'
    tight = performance.now()
    sfx.pull(6)
    setTimeout(() => live && finishUp(), 700)
  }
  const finishUp = () => {
    live = false
    closeSheet()
    done(pick)
  }

  const at = (e) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  canvas.onpointerdown = (e) => {
    try { canvas.setPointerCapture(e.pointerId) } catch {}
    held = true
    prev = at(e)
  }
  canvas.onpointermove = (e) => {
    if (!held) return
    const p = at(e)
    if (step === 'eye' && !auto) {
      const h = hole(), was = { ...end }
      end.x += p.x - prev.x
      end.y += p.y - prev.y
      end.x = Math.min(W - 12, Math.max(12, end.x))
      end.y = Math.min(H - 12, Math.max(12, end.y))
      // Through the eye, or bumped against the needle beside it.
      const near = Math.abs(end.y - h.y) < h.r + (damp ? 5 : 0)
      if (was.x <= h.x && end.x > h.x) near ? through() : (end.x = h.x - 5)
    } else if (step === 'knot') {
      const c = { x: W * 0.5, y: H * 0.5 }
      const a = Math.atan2(p.y - c.y, p.x - c.x) - Math.atan2(prev.y - c.y, prev.x - c.x)
      turn += Math.atan2(Math.sin(a), Math.cos(a))
      if (Math.abs(turn) > 5.6) pullTight()
    }
    prev = p
  }
  canvas.onpointerup = canvas.onpointercancel = () => (held = false)

  const draw = (now) => {
    if (!live || !canvas.isConnected) return
    requestAnimationFrame(draw)
    if (canvas.clientWidth !== W) fit()
    g.setTransform(d, 0, 0, d, 0, 0)
    g.fillStyle = table
    g.fillRect(0, 0, W, H)
    if (step === 'cut' || step === 'snip') {
      shown += (pick.len - shown) * 0.16
      skein(g, key, W * 0.06, 22, Math.min(230, W * 0.62), 58)
      // A wooden ruler, and the thread pulled along it.
      const y = 168, x = 20, k = (W - 40) / 31
      g.fillStyle = '#e2bd84'
      g.fillRect(x - 8, y, W - 24, 34)
      g.fillStyle = '#5b3a18'
      g.font = '600 11px system-ui, sans-serif'
      g.textAlign = 'center'
      for (let i = 0; i <= 30; i++) {
        g.fillRect(x + i * k, y, 1, i % 6 ? (i % 2 ? 6 : 9) : 14)
        if (i % 6 === 0) g.fillText(i, x + i * k + 1, y + 27)
      }
      const drop = step === 'snip' ? Math.min(1, (now - snipped) / 380) ** 2 * 14 : 0
      const e = x + shown * k
      const pts = [[x, y - 12 + drop]]
      for (let i = 1; i <= 6; i++) pts.push([x + ((e - x) * i) / 6, y - 12 + drop + Math.sin(i * 1.9) * 2.5])
      if (step === 'cut') pts.push([e + 14, y - 40], [W * 0.62, 90], [W * 0.5, 72])
      looseThread(g, key, pts, 3 + strands * 1.6)
      g.save()
      g.translate(e + 2, y - 12)
      scissors(g, step === 'snip' ? Math.max(0, 1 - (now - snipped) / 120) : 1)
      g.restore()
    } else if (step === 'eye' || step === 'thru') {
      const h = hole(), len = h.r * 13, w = 5 + strands * 2.4
      if (auto) {
        const k = Math.min(1, (now - auto) / 700)
        end.x += (h.x - 30 + k * 60 - end.x) * 0.14
        end.y += (h.y - end.y) * 0.2
        if (k >= 1) through()
      }
      const e = step === 'thru' ? { x: h.x + 20 + Math.min(1, (now - thru) / 500) * 90, y: h.y + 10 } : end
      const needleOn = () => {
        g.save()
        g.translate(h.x, h.y)
        // Seen close and side on: the eye is as wide as the needle is.
        needle(g, finish, -Math.cos(-1.35) * len * 0.87, -Math.sin(-1.35) * len * 0.87, -1.35, len, { lift: 0.6 })
        g.restore()
        const p = g.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.r)
        p.addColorStop(0, 'rgba(255,235,190,.35)')
        p.addColorStop(1, 'rgba(255,235,190,0)')
        g.fillStyle = p
        g.beginPath()
        g.arc(h.x, h.y, h.r, 0, 7)
        g.fill()
      }
      const tail = [[-10, H * 0.9], [W * 0.1, H * 0.94], [Math.min(e.x - 50, W * 0.3), H * 0.8], [e.x - 34, e.y + 8], [e.x, e.y]]
      const body = () => {
        looseThread(g, key, tail, w)
        // The cut end: strands springing apart until they're damped.
        const n = 7
        for (let i = 0; i < n; i++) {
          const spread = damp || step === 'thru' ? 0.12 : 0.62
          const a = ((i / (n - 1)) * 2 - 1) * spread + Math.sin(now / 300 + i) * (damp ? 0 : 0.05)
          looseThread(g, key, [[e.x - 3, e.y], [e.x + Math.cos(a) * 9, e.y + Math.sin(a) * 9], [e.x + Math.cos(a) * 17, e.y + Math.sin(a) * 19]], 1.7)
        }
      }
      if (step === 'thru') {
        body()
        // The near side of the eye crosses over the thread.
        g.save()
        g.beginPath()
        g.rect(0, 0, h.x - 1, H)
        g.clip()
        needleOn()
        g.restore()
        g.save()
        g.beginPath()
        g.rect(h.x - 1, 0, W, H)
        g.clip()
        needleOn()
        body()
        g.restore()
      } else {
        needleOn()
        if (auto) {
          g.strokeStyle = '#c9c4ba'
          g.lineWidth = 1.5
          g.beginPath()
          g.moveTo(h.x + 90, h.y)
          g.lineTo(end.x, end.y - 9); g.lineTo(end.x - 9, end.y); g.lineTo(end.x, end.y + 9); g.closePath()
          g.stroke()
          g.fillStyle = '#d9a63e'
          g.beginPath()
          g.arc(h.x + 104, h.y, 16, 0, 7)
          g.fill()
        }
        body()
      }
    } else {
      const w = 6 + strands * 2.2, cx = W / 2, cy = H / 2
      const k = step === 'tight' ? 1 - Math.min(1, (now - tight) / 520) : 1, r = 6 + 62 * k
      const done = Math.min(1, Math.abs(turn) / 5.6), way = turn < 0 ? -1 : 1
      const lead = [[-10, cy - 6], [cx * 0.4, cy - 18 * k], [cx - r * 0.7, cy + r * 0.7]]
      const span = step === 'tight' ? 1 : done
      for (let i = 0; i <= 18 * span; i++) {
        const a = 2.4 + way * (i / 18) * 6.6
        lead.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.86])
      }
      if (span >= 0.99) lead.push([cx + r * 0.2, cy], [cx + r + 40, cy + 14], [cx + r + 66, cy + 6])
      looseThread(g, key, lead, w)
      if (step === 'knot' && !turn) {
        g.setLineDash([6, 8])
        g.lineWidth = 3
        g.strokeStyle = 'rgba(120,70,20,.6)'
        g.beginPath()
        g.arc(cx, cy, 68, 0, 5.4)
        g.stroke()
        g.setLineDash([])
      }
    }
  }
  requestAnimationFrame(draw)
}

// Little gold embroidery scissors, blades at the origin pointing left. open: 0..1
function scissors(g, open) {
  for (const side of [-1, 1]) {
    g.save()
    g.translate(18, 0)
    g.rotate(side * (0.06 + open * 0.3))
    const m = g.createLinearGradient(0, -5, 0, 5)
    m.addColorStop(0, '#fff')
    m.addColorStop(1, '#8b9096')
    g.fillStyle = m
    g.beginPath()
    g.moveTo(-30, 0)
    g.lineTo(6, -side * 5)
    g.lineTo(8, side * 1.5)
    g.fill()
    g.strokeStyle = '#c8962f'
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(4, 0)
    g.lineTo(26, -side * 9)
    g.stroke()
    g.beginPath()
    g.ellipse(38, -side * 14, 12, 9, -side * 0.4, 0, 7)
    g.stroke()
    g.restore()
  }
  g.fillStyle = '#7a5a14'
  g.beginPath()
  g.arc(19, 0, 3, 0, 7)
  g.fill()
}
