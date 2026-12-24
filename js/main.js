// Stitch by Stitch: pick a pattern, then sew it the easy way (printed on the cloth, tap and it's
// stitched) or the counted way (a paper chart, a blank cloth, and every hole is up to you).
// GameHub's toolbox gives the frame, settings, saves, sound and records.
import { gameFrame, setupPage, tapToStart, warmOffline } from '/shared/v1/kit.js'
import { recordBook, recordsButton, showRecords, sinceText } from '/shared/v1/records.js'
import { gameStore } from '/shared/v1/save.js'
import { choice, SettingsPanel, toggle } from '/shared/v1/settings.js'
import { Sound } from '/shared/v1/sound/index.js'
import { threadNeedle } from './bench.js'
import { ChartView } from './chartview.js'
import { BY_ID, DMC } from './dmc.js'
import { bead, CLOTHS, clothTile, fillCloth, FINISHES, hoopRing, HOOPS, inkOn, legSprite, looseThread, make, needle, NEEDLES, PAD, skein, symbolOf, threadLabel, threadName } from './materials.js'
import { PATTERNS } from './patterns.js'
import { Basin } from './finishing.js'
import { openLesson } from './lesson.js'
import { photoPattern, readPhoto } from './photo.js'
import { ribbonFor, scorePiece } from './score.js'
import { Sfx } from './sfx.js'
import { paintBack, paintWork, portrait, segment, Stage } from './stage.js'
import { $, button, clock, closeSheet, el, icon, plural, radios, sheet, sheetOpen, sure, toast } from './ui.js'
import { COUNTS, readChart, SKEIN, TAIL, Work } from './work.js'

const GAME_ID = 'stitch-by-stitch'
const store = gameStore(GAME_ID)
const records = recordBook(GAME_ID)
const sound = new Sound({ notes: 0.7, nature: 0.5, music: 0.35 })
const sfx = new Sfx(sound)
const OPEN_AT_START = 5
const STANDARD = 18 // inches in a usual length

// --- Settings ----------------------------------------------------------------------------------------

const panel = new SettingsPanel({
  gameId: GAME_ID, store, sound, notesLabel: 'Stitching sounds',
  defaults: { speed: 'normal', hold: true, left: false, buzz: true, byHand: true, needle: 'nickel', wall: '#7f927c', cloth: null, hoopFinish: 'beech', lastMode: 'cozy' },
  keepOnReset: ['needle', 'wall', 'hoopFinish', 'lastMode'],
  onChange: () => applyLook(),
  beforeExport: () => save(),
  onRestore: () => { work = null; showHome() },
  sections: [{
    title: 'Stitching',
    build: (box, p) => box.append(
      choice({ label: 'Needle speed', value: p.settings.speed, options: [{ value: 'slow', label: 'Slow' }, { value: 'normal', label: 'Normal' }, { value: 'quick', label: 'Quick' }], onPick: (speed) => p.set({ speed }) }),
      toggle({ label: 'Hold to keep sewing', hint: 'Printed patterns: keep a finger down and the needle carries on', checked: p.settings.hold, onToggle: (hold) => p.set({ hold }) }),
      toggle({ label: 'Thread the needle by hand', hint: 'Counted cross stitch: cut, thread and knot each length yourself', checked: p.settings.byHand, onToggle: (byHand) => p.set({ byHand }) }),
      toggle({ label: 'Left-handed', hint: 'The needle leans the other way', checked: p.settings.left, onToggle: (left) => p.set({ left }) }),
      toggle({ label: 'Little buzz on each stitch', hint: 'Phones that can (not iPhone)', checked: p.settings.buzz, onToggle: (buzz) => p.set({ buzz }) }),
    ),
  }],
  manual: {
    fields: [{ id: 'finished', label: 'Pieces finished', get: () => records.total('finished') }, { id: 'stitches', label: 'Crosses sewn', get: () => records.total('stitches') }],
    onSet: (v) => {
      for (const [k, n] of Object.entries(v)) records.add(k, n - records.total(k))
      showHome()
      return 'Set.'
    },
  },
  credits: [
    'Patterns drawn for this game. Cloth, floss, needles and sounds are all made in code.',
    'Screen colors for the 489 DMC flosses: craft-color-codes by MakeBead (CC BY 4.0). DMC has never published official screen colors, so match real projects to the real skein.',
    'DMC is a trademark of DMC. This game isn’t made or endorsed by DMC.',
  ],
})
const settings = panel.settings
const own = (patch) => { Object.assign(settings, patch); panel.saveOwn() }

const stage = new Stage($('cloth'), {
  canSew: (x, y) => !!target(x, y),
  onSquare: tapSquare, onSew: sewSquare, onHold: holdSquare, onRelease: () => { clearInterval(holding); holding = 0 },
  onHole: tapHole, onTool: useTool, onMark: (p) => addMark({ k: stage.pen, p: p.map((v) => Math.round(v * 20) / 20) }), onStroke: addMark,
  onInk: () => sfx.pen(stage.pen === 'pencil'), onBack: () => toast('This is the back. Turn it over to sew.'),
})
const chart = new ChartView($('chart'), { onTap: tapChart })

function applyLook() {
  const night = panel.night
  document.documentElement.dataset.theme = night ? 'night' : 'day'
  document.querySelector('meta[name="theme-color"]').content = night ? '#1a0e06' : '#e9e0cc'
  stage.table = night ? '#23140a' : '#cdbb9d'
  stage.speed = { slow: 0.6, normal: 1, quick: 1.9 }[settings.speed] || 1
  stage.left = settings.left
  stage.finish = settings.needle
  chart.paper = night ? '#f6e2c2' : '#fffdf6'
  chart.redraw()
  stage.redraw()
}

// --- Patterns and saves ----------------------------------------------------------------------------------

const myPatterns = () => store.keys().filter((k) => k.startsWith('mine:')).map((k) => store.get(k)).filter(Boolean)
const findPattern = (id) => PATTERNS.find((p) => p.id === id) || store.get(`mine:${id}`)
const charts = new Map()
const chartOf = (p) => {
  if (p.mine) return readChart(p)
  if (!charts.has(p.id)) charts.set(p.id, readChart(p))
  return charts.get(p.id)
}
const finishedCount = () => records.total('finished')
// Pieces to finish before a pattern opens. The first set counts up one by one; later ones say it themselves.
const need = (p) => p.need ?? Math.max(0, PATTERNS.indexOf(p) - OPEN_AT_START + 1)
// The book's order: what opens first, then smallest first.
const BOOK = [...PATTERNS].sort((a, b) => need(a) - need(b) || a.w * a.h - b.w * b.h)
const isOpen = (p) => p.mine || finishedCount() >= need(p)
const keyFor = (id, mode) => `wip:${id}:${mode}`
const wips = () => store.keys().filter((k) => k.startsWith('wip:')).map((k) => ({ key: k, ...store.get(k) })).filter((w) => findPattern(w.pid)).sort((a, b) => b.at - a.at)
const donePieces = () => store.keys().filter((k) => k.startsWith('done:')).map((k) => ({ key: k, ...store.get(k) })).filter((d) => d.work && (d.pattern || findPattern(d.pid))).sort((a, b) => b.at - a.at)
const reopen = (s) => Work.unpack(chartOf(s.pattern || findPattern(s.pid)), s.work)

let work = null
let pattern = null
let page = 'home'
let holding = 0
let saveTimer = 0
let fullWarned = false
let lastPrint = '' // what was last saved, so just opening a piece doesn't count as working on it

function save() {
  clearTimeout(saveTimer)
  saveTimer = 0
  if (!work || !pattern) return
  // Only looked at, nothing done yet: don't let it take the place of the piece in progress.
  const key = keyFor(pattern.id, work.mode), had = store.get(key)
  if (!work.legs.length && !work.marks.length && !Object.keys(work.needles).length && !pattern.free && !had) return
  const print = JSON.stringify([work.legs.length, work.inches, work.marks.length, work.ticks.size, work.legs.at(-1)])
  if (had && print === lastPrint) return
  lastPrint = print
  const ok = store.set(key, { pid: pattern.id, at: Date.now(), work: work.pack() })
  if (!ok && !fullWarned) {
    fullWarned = true
    toast('This phone’s storage is full, so new stitches can’t be saved. Take down an old piece in the gallery to make room.', 6000)
  }
}
const saveSoon = () => { saveTimer ||= setTimeout(save, 900) }
addEventListener('pagehide', save)
document.addEventListener('visibilitychange', () => document.hidden && save())

// Finished pictures of patterns are drawn once each, a few at a time so scrolling stays smooth.
const thumbs = new Map()
const jobs = []
function thumb(id, draw, size = 300) {
  const c = el('canvas', { width: size, height: size })
  const put = (from) => {
    c.width = from.width
    c.height = from.height
    c.getContext('2d').drawImage(from, 0, 0)
  }
  if (thumbs.has(id)) put(thumbs.get(id))
  else {
    jobs.push(() => {
      if (!thumbs.has(id)) thumbs.set(id, draw(size))
      put(thumbs.get(id))
    })
    if (jobs.length === 1) setTimeout(nextJob, 16)
  }
  return c
}
function nextJob() {
  jobs[0]?.()
  jobs.shift()
  if (jobs.length) setTimeout(nextJob, 8)
}
function sewn(p, opts = {}) {
  const w = new Work(chartOf(p), opts)
  // Quick and exact: no thread counting, just the stitches.
  for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) {
    const t = w.want(x, y)
    if (t >= 0) w.legs.push({ ax: x, ay: y + 1, bx: x + 1, by: y, t, cut: 0, tw: 0 }, { ax: x + 1, ay: y + 1, bx: x, by: y, t, cut: 0, tw: 0 })
  }
  for (const b of w.chart.bs) w.legs.push({ ax: b.x1 + w.m, ay: b.y1 + w.m, bx: b.x2 + w.m, by: b.y2 + w.m, t: b.t, cut: 0, tw: 0 })
  for (const b of w.chart.beads) w.legs.push({ ax: b.x + w.m, ay: b.y + w.m + 1, bx: b.x + w.m + 1, by: b.y + w.m, t: b.t, cut: 0, tw: 0 })
  w.index()
  return w
}

// --- Moving between pages -----------------------------------------------------------------------------------

const PAGES = ['home', 'patterns', 'setup', 'makePage', 'boxPage', 'gallery', 'finishing', 'stitching']
let goBack = () => showHome()
function show(id, back = showHome) {
  if (page === 'stitching' && id !== 'stitching') save()
  page = id
  $('toast').classList.remove('show')
  goBack = back
  for (const p of PAGES) $(p).hidden = p !== id
  document.body.classList.toggle('hub-scrolls', !['home', 'stitching'].includes(id))
  document.body.style.setProperty('--hub-fade', id === 'gallery' ? settings.wall : '')
  document.body.style.background = id === 'gallery' ? settings.wall : ''
  frame.setPage(id === 'home' ? 'launch' : 'play')
  if (id !== 'stitching') frame.help.hidden = true
  scrollTo(0, 0)
}

setupPage()
const frame = gameFrame({
  onSettings: () => panel.open(), beforeExit: save,
  onHome: () => { closeSheet(); goBack() },
  onHelp: () => help(work?.mode || 'cozy'),
})

// --- The launch page ----------------------------------------------------------------------------------------

const FONT = {
  S: ['.xxx.', 'x...x', 'x....', '.xxx.', '....x', 'x...x', '.xxx.'], t: ['.x..', '.x..', 'xxxx', '.x..', '.x..', '.x.x', '..x.'], i: ['.x', '..', 'xx', '.x', '.x', '.x', '.x'],
  c: ['....', '....', '.xxx', 'x...', 'x...', 'x...', '.xxx'], h: ['x...', 'x...', 'xxx.', 'x..x', 'x..x', 'x..x', 'x..x'], b: ['x...', 'x...', 'xxx.', 'x..x', 'x..x', 'x..x', 'xxx.'], y: ['....', '....', 'x..x', 'x..x', '.xxx', '...x', 'xxx.'],
}
// The name, really stitched: two rows of letters and a little border.
function drawTitle() {
  const W = 47, H = 27, cells = Array(W * H).fill('.')
  const put = (x, y, c) => (cells[y * W + x] = c)
  const word = (text, y, from) => {
    let x = from
    for (const ch of text) {
      if (ch === ' ') { x += 3; continue }
      FONT[ch].forEach((r, j) => [...r].forEach((v, i) => v === 'x' && put(x + i, y + j, 'A')))
      x += FONT[ch][0].length + 1
    }
  }
  word('Stitch by', 3, 2)
  word('Stitch', 13, 2)
  for (let x = 0; x < W; x++) { put(x, H - 1, x % 4 < 2 ? 'B' : 'C'); if (x % 4 === 1) put(x, 0, 'C'); if (x % 4 === 3) put(x, 0, 'B') }
  const heart = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...']
  heart.forEach((r, j) => [...r].forEach((v, i) => v === 'x' && put(36 + i, 14 + j, 'D')))
  const p = { id: 'title', mine: true, name: '', w: W, h: H, pal: ['815', '3346', '783', '321'], cells: cells.join(''), cloth: 'antique', hoop: 'square' }
  const w = sewn(p), s = 21, c = make((W + 4) * s, (H + 3) * s), g = c.getContext('2d')
  fillCloth(g, 'antique', 0, 0, W + 4, H + 4, 0, 0, s)
  paintWork(g, w, -(w.m - 2) * s, -(w.m - 2) * s, s)
  const e = [(28.5 + Math.cos(-0.25) * 7.83) * s, (24.6 + Math.sin(-0.25) * 7.83) * s]
  looseThread(g, '321', [[41.5 * s, 21.9 * s], [42 * s, 25 * s], [38.5 * s, 25.4 * s], e], s * 0.3)
  needle(g, settings.needle, 28.5 * s, 24.6 * s, -0.25, 9 * s, { lift: 0.8 })
  $('title').replaceChildren(c)
}

function showHome() {
  show('home')
  const list = wips(), now = list[0], body = $('homeBody')
  body.replaceChildren(recordsButton(openRecords))
  if (now) {
    const p = findPattern(now.pid), k = Math.min(1, now.work.done / Math.max(1, now.work.total))
    const face = el('canvas', { width: 232, height: 232 })
    setTimeout(() => {
      const pic = portrait(reopen(now), 232, { print: now.work.mode === 'cozy' && !p.free })
      face.width = pic.width
      face.height = pic.height
      face.getContext('2d').drawImage(pic, 0, 0)
    }, 20)
    body.append(button('wip', [face, el('span', {},
      el('span', { className: 'soft', textContent: 'On your hoop' }),
      el('strong', { textContent: p.name }),
      el('span', { className: 'soft', textContent: p.free ? `Blank cloth · ${plural(now.work.done, 'stitch', 'stitches')}` : `${now.work.mode === 'counted' ? 'Counted' : 'Printed'} · ${Math.floor(k * 100)}%` }),
      p.free ? null : el('span', { className: 'meter' }, el('i', { style: `width:${k * 100}%` })),
    )], () => resume(now)))
  }
  else {
    // Nothing on the go: an empty hoop, waiting.
    const c = make(232), g = c.getContext('2d')
    g.save()
    g.beginPath()
    g.arc(116, 122, 84, 0, 7)
    g.clip()
    fillCloth(g, 'white', 0, 0, 16, 16, 0, 0, 15)
    g.restore()
    hoopRing(g, 'round', settings.hoopFinish, 116, 122, 82, 82, 16)
    needle(g, settings.needle, 84, 150, -0.6, 86, { lift: 0.7 })
    body.append(button('wip empty', [c, el('span', {}, el('strong', { textContent: 'Your hoop is empty' }), el('span', { className: 'soft', textContent: 'The piece you’re working on waits here, right where you left it.' }))], () => showPatterns()))
  }
  const face = (draw) => { const c = el('canvas', { width: 192, height: 114 }); const g = c.getContext('2d'); g.scale(3, 3); draw(g); return c }
  body.append(el('div', { className: 'doors' },
    button('', [face((g) => { g.save(); g.beginPath(); g.arc(32, 20, 13, 0, 7); g.clip(); fillCloth(g, 'white', 0, 0, 12, 8, 0, 0, 6); g.restore(); hoopRing(g, 'round', settings.hoopFinish, 32, 21, 12, 12, 3.4) }), 'Gallery'], showGallery),
    button('', [face((g) => { skein(g, '3687', 6, 2, 50, 12); skein(g, '3346', 10, 14, 50, 12); skein(g, '783', 4, 26, 50, 12) }), 'Sewing box'], showBox),
    button('', [face((g) => { fillCloth(g, 'white', 1, 0.4, 8, 5.6, 0, 0, 6); needle(g, settings.needle, 20, 30, -0.6, 40) }), 'Make your own'], showMake)))
  $('play').textContent = now ? 'Keep stitching' : 'Start stitching'
  $('play').onclick = () => (now ? resume(now) : showPatterns())
}
$('toPatterns').onclick = () => showPatterns()

const resume = (w) => openWork(findPattern(w.pid), reopen(w))

const head = (title, sub) => el('header', { className: 'page-head' }, el('h2', { textContent: title }), sub && el('p', { className: 'soft', textContent: sub }))

function patternCard(p) {
  const open = isOpen(p), c = chartOf(p)
  const mine = wips().filter((w) => w.pid === p.id), sewnOnce = donePieces().some((d) => d.pid === p.id)
  const left = need(p) - finishedCount()
  const card = button(`card${open ? '' : ' locked'}`, [
    thumb(`pat:${p.id}`, (s) => portrait(sewn(p), s)),
    el('strong', { textContent: p.name }),
    el('small', { textContent: `${c.w} × ${c.h} · ${plural(c.pal.length, 'color')}` }),
    !open ? el('small', { className: 'state', textContent: `Finish ${plural(left, 'more piece')} to open` })
      : mine.length ? el('small', { className: 'state', textContent: `Started · ${Math.floor((100 * mine[0].work.done) / mine[0].work.total)}%` })
      : sewnOnce ? el('small', { className: 'state', textContent: 'In your gallery' }) : null,
  ], () => (open ? openSetup(p) : toast(`Finish ${plural(left, 'more piece')} to open ${p.name}.`)))
  card.dataset.id = p.id
  return card
}

function showPatterns() {
  show('patterns')
  const started = wips(), mine = myPatterns().filter((p) => !p.free)
  $('patterns').replaceChildren(head('Patterns', 'Each piece you finish opens more.'),
    ...(started.length > 1 ? [el('h3', { textContent: 'On the go' }), el('div', { className: 'cards' }, started.map((w) => {
      const p = findPattern(w.pid)
      return button('card', [thumb(`wip:${w.key}:${w.at}`, (s) => portrait(reopen(w), s, { print: w.work.mode === 'cozy' && !p.free })), el('strong', { textContent: p.name }), el('small', { textContent: p.free ? 'Blank cloth' : `${w.work.mode === 'counted' ? 'Counted' : 'Printed'} · ${Math.floor((100 * w.work.done) / w.work.total)}%` })], () => resume(w))
    }))] : []),
    ...(mine.length ? [el('h3', { textContent: 'Made by you' }), el('div', { className: 'cards' }, mine.map(patternCard))] : []),
    ...(started.length > 1 || mine.length ? [el('h3', { textContent: 'Pattern book' })] : []),
    el('div', { className: 'cards' }, BOOK.map(patternCard)))
}

// --- Setting up a piece ----------------------------------------------------------------------------------------

function clothFace(cloth) {
  const c = make(68), g = c.getContext('2d')
  g.drawImage(clothTile(cloth, 24), 0, 0)
  return c
}

function openSetup(p, back = showPatterns) {
  show('setup', back)
  const c = chartOf(p)
  const pick = { mode: settings.lastMode, cloth: p.cloth, count: 14, hoop: p.hoop, finish: settings.hoopFinish }
  if (HOOPS[pick.hoop].need > finishedCount() && pick.hoop !== p.hoop) pick.hoop = 'round'
  const preview = el('div', { className: 'preview' })
  const start = button('go', '', () => begin())
  const over = el('div', { className: 'row' })
  const size = el('p', { className: 'soft' })
  const learn = button('quiet wide', 'How cross stitch works: a short lesson', lesson)
  let turn = 0
  const refresh = () => {
    learn.hidden = pick.mode !== 'counted'
    const mine = ++turn
    setTimeout(() => mine === turn && preview.replaceChildren(portrait(sewn(p, pick), 660)), 10)
    const w = store.get(keyFor(p.id, pick.mode))
    start.textContent = w ? 'Keep stitching' : 'Start stitching'
    over.replaceChildren(...(w ? [sure('quiet', 'Start this one over', 'Tap again: its stitches go', () => { store.remove(keyFor(p.id, pick.mode)); refresh() })] : []))
    details.hidden = !!w
    const need = COUNTS[pick.count]
    size.textContent = `Sews up ${(c.w / pick.count).toFixed(1)} × ${(c.h / pick.count).toFixed(1)} inches, with ${plural(need.strands, 'strand')} and a size ${need.needle} needle.`
  }
  const begin = () => {
    own({ lastMode: pick.mode, hoopFinish: pick.finish })
    const w = store.get(keyFor(p.id, pick.mode))
    openWork(p, w ? Work.unpack(c, w.work) : new Work(c, pick))
  }
  const crosses = records.total('stitches')
  const details = el('div', { className: 'options' },
    el('h3', { textContent: 'Aida' }),
    radios('Cloth', Object.entries(CLOTHS).map(([id, v]) => ({ id, name: v.name, body: [clothFace(id), v.name] })), pick.cloth, (id) => { pick.cloth = id; refresh() }),
    el('h3', { textContent: 'Count (squares to the inch)' }),
    radios('Count', Object.entries(COUNTS).map(([n, v]) => ({ id: Number(n), name: n, body: el('span', {}, n, el('small', { textContent: v.note })) })), pick.count, (n) => { pick.count = n; refresh() }),
    size,
    el('h3', { textContent: 'Hoop' }),
    hoopPicks(pick, refresh, p.hoop),
    finishPicks(pick, refresh, crosses))
  $('setup').replaceChildren(head(p.name, p.note || `${plural(c.stitches, 'stitch', 'stitches')}`), preview,
    el('p', { className: 'soft', style: 'text-align:center', textContent: [plural(c.stitches, 'cross', 'crosses'), plural(c.pal.length, 'color'), c.bs.length && 'backstitch', c.beads.length && plural(c.beads.length, 'bead')].filter(Boolean).join(' · ') }),
    radios('Way of stitching', [
      { id: 'cozy', body: [el('strong', { textContent: 'Printed' }), el('span', { textContent: 'The picture is on the cloth. Tap, drag or hold, and it’s sewn.' })] },
      { id: 'counted', body: [el('strong', { textContent: 'Counted' }), el('span', { textContent: 'Blank cloth and a chart. You choose every hole, and it can go wrong.' })] },
    ], pick.mode, (m) => { pick.mode = m; refresh() }, 'choices'),
    start, learn, over, details,
    ...(p.mine ? [el('div', { className: 'row' }, sure('quiet', 'Delete this pattern', 'Tap again to delete', () => {
      for (const m of ['cozy', 'counted']) store.remove(keyFor(p.id, m))
      store.remove(`mine:${p.id}`)
      showPatterns()
    }))] : []))
  refresh()
}

function hoopPicks(pick, onPick, given) {
  const have = finishedCount()
  return radios('Hoop shape', Object.entries(HOOPS).map(([id, h]) => ({ id, off: h.need > have && id !== given, body: el('span', {}, h.name, h.need > have && id !== given ? el('small', { textContent: `after ${plural(h.need, 'piece')}` }) : null) })), pick.hoop, (id) => { pick.hoop = id; onPick() })
}
function finishPicks(pick, onPick, crosses = records.total('stitches')) {
  return radios('Hoop finish', Object.entries(FINISHES).map(([id, f]) => {
    const c = make(68), g = c.getContext('2d')
    hoopRing(g, 'round', id, 34, 36, 17, 17, 11)
    return { id, off: f.need > crosses, body: [c, el('span', {}, f.name, f.need > crosses ? el('small', { textContent: `at ${f.need.toLocaleString()} crosses` }) : null)] }
  }), pick.finish, (id) => { pick.finish = id; onPick() })
}

// --- Stitching ----------------------------------------------------------------------------------------------------

function openWork(p, w) {
  pattern = p
  work = w
  lastPrint = store.get(keyFor(p.id, w.mode)) ? JSON.stringify([w.legs.length, w.inches, w.marks.length, w.ticks.size, w.legs.at(-1)]) : ''
  show('stitching', () => { onLeave(); showHome() })
  $('pieceName').textContent = p.name
  const counted = w.mode === 'counted'
  stage.pen = 'blue'
  $('chartPane').hidden = !counted
  buildTools()
  stage.open(w)
  let t = w.pal.findIndex((q, i) => (p.free ? q : w.made[i] < q.n))
  if (t < 0) t = 0
  if (!w.pal.length) w.thread('321')
  selectThread(t)
  if (counted) {
    chart.open(w)
    requestAnimationFrame(() => {
      chart.start()
      stage.look(w.m + Math.floor(w.chart.w / 2), w.m + Math.floor(w.chart.h / 2), 30)
    })
  }
  save()
  const seen = store.get('seen-help', {})
  if (!seen[w.mode]) {
    store.set('seen-help', { ...seen, [w.mode]: true })
    help(w.mode)
  }
}
function onLeave() {
  clearInterval(holding)
  save()
}
// Only time with the cloth in view counts.
setInterval(() => { if (work && page === 'stitching' && !document.hidden && !sheetOpen() && !panel.dialog.open) work.seconds++ }, 1000)

const toolButton = (id, name, ico, onclick) => {
  const b = button('', [icon(ico), name], onclick, { data: { tool: id } })
  return b
}
function buildTools() {
  const counted = work.mode === 'counted', free = !!pattern.free
  const pick = (t) => () => setTool(t)
  $('tools').replaceChildren(
    toolButton('needle', 'Needle', 'needle', pick('needle')),
    toolButton('unpick', 'Unpick', 'unpick', pick('unpick')),
    toolButton('pen', 'Mark', 'pen', pick('pen')),
    counted ? toolButton('chart', 'Chart', 'chart', () => { $('chartPane').hidden = !$('chartPane').hidden; markTools(); requestAnimationFrame(() => { stage.resize(); chart.resize() }) })
      : free ? toolButton('color', 'Colors', 'color', () => colorCard({ picking: true })) : toolButton('find', 'Find', 'find', findNext),
    toolButton('back', 'Turn over', 'back', turnOver),
    toolButton('look', free ? 'Finish' : counted ? 'Look over' : 'Finish', 'look', lookOver))
  $('floaters').replaceChildren(
    button('', icon('plus'), () => stage.view.zoomBy(1.5), { label: 'Zoom in' }),
    button('', icon('minus'), () => stage.view.zoomBy(1 / 1.5), { label: 'Zoom out' }),
    button('', icon('fit'), () => stage.view.fit(), { label: 'Whole piece' }))
  setTool('needle')
}
function setTool(t) {
  if (stage.back) turnOver()
  stage.tool = t
  markTools()
  drawStrip()
}
function markTools() {
  for (const b of $('tools').children) {
    const t = b.dataset.tool
    b.setAttribute('aria-pressed', String(t === 'chart' ? !$('chartPane').hidden : t === 'back' ? stage.back : t === stage.tool))
    b.classList.toggle('glow', t === 'look' && !pattern.free && work.done >= work.total)
  }
}

function selectThread(t) {
  stage.sel = chart.sel = t
  drawStrip()
  drawThread()
  stage.redraw()
  chart.redraw()
}
const threadTitle = (p) => `${threadLabel(p.key)} ${threadName(p.key)}`
const KIND = { x: '', bs: 'Backstitch ', bead: 'Beads ' }

function drawStrip() {
  const strip = $('strip'), at = strip.scrollLeft
  if (stage.tool === 'pen') {
    const pen = (id, name) => button('pick', name, () => { stage.pen = id; stage.tool = 'pen'; drawStrip() }, { pressed: stage.pen === id })
    strip.replaceChildren(pen('blue', 'Water-soluble pen'), pen('pencil', 'Pencil'),
      button('pick', 'Eraser', () => { stage.tool = 'erase'; markTools(); toast('Tap a line to rub it out.') }),
      button('pick', 'Grid of tens', gridOfTens),
      sure('pick', 'Rub out all', 'Tap again', () => { work.marks = []; stage.redraw(); saveSoon(); drawStrip() }))
    strip.scrollLeft = 0
    return
  }
  strip.replaceChildren(...work.pal.map((p, t) => {
    const left = p.n - work.made[t], n = work.needles[t]
    const b = button(`floss${!pattern.free && left <= 0 ? ' done' : ''}${n?.up && t !== stage.sel ? ' parked' : ''}`, [
      el('i', { textContent: p.kind === 'bs' ? '—' : p.kind === 'bead' ? 'o' : pattern.free ? '' : symbolOf(t), style: `background:${swatch(p.key)};color:${inkOn(p.key)}` }),
      threadLabel(p.key), pattern.free ? null : el('small', { textContent: left > 0 ? left : 'done' }),
    ], () => { if (stage.tool !== 'needle') setTool('needle'); selectThread(t) }, { pressed: t === stage.sel, label: `${KIND[p.kind]}DMC ${threadTitle(p)}` })
    if (t === stage.sel) b.style.borderColor = 'var(--hub-accent)'
    return b
  }))
  strip.scrollLeft = at
  const cur = strip.children[stage.sel]
  if (cur && (cur.offsetLeft < strip.scrollLeft + 10 || cur.offsetLeft + 70 > strip.scrollLeft + strip.clientWidth)) strip.scrollLeft = cur.offsetLeft - strip.clientWidth / 2 + 30
}
const swatch = (key) => {
  const k = key.split('+').map((id) => BY_ID.get(id).hex)
  return k.length > 1 ? `repeating-linear-gradient(115deg, ${k[0]} 0 5px, ${k[1]} 5px 10px)` : k[0]
}

// The needle, and how much thread hangs from it.
function drawThread() {
  if (!work) return
  const t = stage.sel, p = work.pal[t], n = work.needles[t], c = $('threadBar'), d = 3
  c.width = 84 * d
  c.height = 36 * d
  const g = c.getContext('2d')
  g.scale(d, d)
  if (n) {
    const k = work.left(t) / Math.max(18, n.len), L = 62 * k, pts = [[21, 9]]
    for (let i = 1; i <= 8; i++) pts.push([21 + (L * i) / 8, 12 + Math.sin(i * 1.5) * 3 + i * 1.6 * k])
    looseThread(g, p.key, pts, 4)
  }
  needle(g, settings.needle, 5, 33, -0.98, 30, { lift: 0.4 })
  $('threadName').textContent = `${KIND[p.kind]}${p.kind === 'x' || p.kind === 'bs' ? 'DMC ' : ''}${threadTitle(p)}`
  const spare = work.spare(t), counted = work.mode === 'counted'
  $('threadLeft').textContent = n ? `${spare.toFixed(0)} in to sew with${counted ? (n.up ? ' · needle on top' : n.last ? ' · needle behind' : '') : ''}` : counted ? 'Not threaded yet' : 'Ready'
  const a = $('threadAction')
  a.hidden = !counted
  a.classList.toggle('plain', !!n && spare > 1.2 && n.tw <= 0.85)
  a.textContent = !n ? 'Thread it' : n.tw > 0.85 && spare > 1.2 ? 'Let it untwist' : 'Fasten off'
  a.onclick = () => (!n ? threadUp() : n.tw > 0.85 && spare > 1.2 ? untwist() : fastenOff())
  $('pieceProgress').textContent = pattern.free ? plural(work.done, 'stitch', 'stitches') : `${work.done.toLocaleString()} of ${work.total.toLocaleString()}`
}

const buzz = (ms = 8) => { if (settings.buzz) try { navigator.vibrate?.(ms) } catch {} }
let stripTimer = 0
function afterStitch() {
  drawThread()
  stripTimer ||= setTimeout(() => { stripTimer = 0; if (work && page === 'stitching' && stage.tool !== 'pen') drawStrip() }, 260)
  markTools()
  saveSoon()
}

// -- Printed: a tap sews the square. A finger is bigger than a small square, so the nearest one that
// wants this thread counts.
function target(cx, cy, X = cx + 0.5, Y = cy + 0.5) {
  const t = stage.sel, p = work.pal[t]
  if (!p) return null
  const reach = Math.max(0.5, 11 / stage.view.s)
  if (pattern.free) {
    if (p.kind === 'bead') return work.hasBead(cy * work.W + cx) ? null : { x: cx, y: cy }
    return work.isCross(work.at.get(cy * work.W + cx)) ? null : { x: cx, y: cy }
  }
  if (p.kind === 'bs') {
    let best = null, near = Math.max(0.75, reach)
    for (const b of work.chart.bs) {
      if (b.t !== t || work.lines.has(segment(b, work.m))) continue
      const d = Math.hypot((b.x1 + b.x2) / 2 + work.m - X, (b.y1 + b.y2) / 2 + work.m - Y)
      if (d < near) { near = d; best = b }
    }
    return best && { line: best }
  }
  if (p.kind === 'bead') {
    let best = null, near = Math.max(0.9, reach)
    for (const b of work.chart.beads) {
      const x = b.x + work.m, y = b.y + work.m, d = Math.hypot(x + 0.5 - X, y + 0.5 - Y)
      if (b.t === t && !work.hasBead(y * work.W + x) && d < near) { near = d; best = { x, y } }
    }
    return best
  }
  const open = (x, y) => work.want(x, y) === t && !work.isCross(work.at.get(y * work.W + x))
  if (open(cx, cy)) return { x: cx, y: cy }
  const r = Math.floor(reach)
  let best = null, near = 9
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    const d = Math.hypot(x - cx, y - cy)
    if (d < near && open(x, y)) { near = d; best = { x, y } }
  }
  return best
}

function quickSew(at) {
  const t = stage.sel, m = work.m
  const r = at.line ? work.sew(t, [[at.line.x1 + m, at.line.y1 + m, at.line.x2 + m, at.line.y2 + m]], STANDARD) : work.quick(t, at.x, at.y, STANDARD)
  const isBead = work.pal[t].kind === 'bead'
  stage.play(r.legs, (fast) => {
    if (r.rethread && work.lengths > 1) sfx.snip()
    sfx.pop()
    isBead ? sfx.bead() : sfx.pull(4, fast)
  })
  buzz()
  if (work.pal[t].kind === 'x') records.add('stitches')
  if (r.rethread) records.add('inches', STANDARD * work.strands(t))
  afterStitch()
  if (!pattern.free && work.made[t] >= work.pal[t].n) colorDone(t)
}
function colorDone(t) {
  onRelease()
  if (work.done >= work.total) {
    setTimeout(() => { sound.celebrate(); toast('Every stitch is in. Tap Finish when you’re ready.', 3600); markTools() }, 500)
    return
  }
  sound.chime()
  const next = work.pal.findIndex((p, i) => i !== t && work.made[i] < p.n && (p.kind === 'x' || work.pal.every((q, j) => q.kind !== 'x' || work.made[j] >= q.n)))
  toast(`That’s all the ${threadName(work.pal[t].key)}.`)
  if (next >= 0) setTimeout(() => page === 'stitching' && stage.sel === t && selectThread(next), 700)
}
const onRelease = () => { clearInterval(holding); holding = 0 }

function tapSquare(cx, cy, X, Y) {
  const at = target(cx, cy, X, Y)
  if (at) return quickSew(at)
  if (pattern.free) return toast('There’s a stitch there already. Unpick it to change it.')
  // Another color's square: pick up that thread.
  const t = work.want(cx, cy)
  if (t >= 0 && t !== stage.sel && !work.isCross(work.at.get(cy * work.W + cx))) {
    sfx.tap()
    selectThread(t)
    toast(`Now sewing with ${threadLabel(work.pal[t].key)}, ${threadName(work.pal[t].key)}.`)
  }
}
function sewSquare(cx, cy) {
  const t = stage.sel, p = work.pal[t]
  // Dragging only sews squares really passed over.
  const at = p.kind === 'x' && !pattern.free ? (work.want(cx, cy) === t && !work.isCross(work.at.get(cy * work.W + cx)) ? { x: cx, y: cy } : null) : target(cx, cy)
  if (at) quickSew(at)
}
// Keep a finger down and the needle carries on to the next square of the same color by itself.
function holdSquare(cx, cy) {
  let at = target(cx, cy)
  if (!at) return
  quickSew(at)
  if (pattern.free || at.line || !settings.hold) return
  const tick = () => {
    if (stage.queue.length > 1) return
    let best = null, near = 1e9
    const t = stage.sel
    if (work.pal[t].kind === 'bead') return onRelease()
    for (let y = 0; y < work.chart.h; y++) for (let x = 0; x < work.chart.w; x++) {
      if (work.chart.cells[y * work.chart.w + x] !== t) continue
      const X = x + work.m, Y = y + work.m
      if (work.isCross(work.at.get(Y * work.W + X))) continue
      // Along the row first, as a stitcher would.
      const d = Math.abs(X - at.x) + Math.abs(Y - at.y) * 1.6
      if (d < near) { near = d; best = { x: X, y: Y } }
    }
    if (!best || near > 12) return onRelease()
    at = best
    quickSew(at)
  }
  holding = setInterval(tick, 150 / stage.speed)
}

function findNext() {
  const t = stage.sel, p = work.pal[t]
  let best = null
  const [mx, my] = stage.toWork(stage.view.vw / 2, stage.view.vh / 2)
  const see = (x, y) => { const d = Math.hypot(x - mx, y - my); if (!best || d < best.d) best = { x, y, d } }
  if (p.kind === 'bs') { for (const b of work.chart.bs) if (b.t === t && !work.lines.has(segment(b, work.m))) see(b.x1 + work.m, b.y1 + work.m) }
  else if (p.kind === 'bead') { for (const b of work.chart.beads) if (b.t === t && !work.hasBead((b.y + work.m) * work.W + b.x + work.m)) see(b.x + work.m, b.y + work.m) }
  else for (let y = 0; y < work.H; y++) for (let x = 0; x < work.W; x++) if (work.want(x, y) === t && !work.isCross(work.at.get(y * work.W + x))) see(x, y)
  if (!best) return toast('Nothing left in this color.')
  stage.tool = 'needle'
  markTools()
  stage.look(best.x + 0.5, best.y + 0.5, 36)
}

// -- Counted: up through one hole, down through another.
function tapHole(x, y) {
  const t = stage.sel, n = work.needles[t]
  if (!n) return threadUp()
  if (!n.up) {
    if (n.last && n.last[0] === x && n.last[1] === y) return toast('That’s the hole it just went down. It would pull straight back out.')
    if (work.up(t, x, y)) return shortThread()
    stage.move('up', { hole: [x, y], t })
    sfx.pop(true)
    buzz()
    drawThread()
    saveSoon()
    return
  }
  if (n.up[0] === x && n.up[1] === y) {
    work.unUp(t)
    sfx.pop(false)
    stage.redraw()
    drawThread()
    return toast('Back behind the cloth.')
  }
  const why = work.why(t, ...n.up, x, y)
  if (why === 'far') return toast('Too long a stitch. It can reach 3 squares at most.')
  if (why === 'short') return shortThread()
  const before = work.crosses, inches = work.left(t)
  const leg = work.down(t, x, y)
  stage.move('down', { legs: [leg], t })
  const wait = 620 / stage.speed
  setTimeout(() => sfx.pop(false), wait * 0.3)
  setTimeout(() => sfx.pull(inches), wait * 0.46)
  buzz()
  if (work.crosses > before) records.add('stitches', 1)
  afterStitch()
  if (work.done === work.total && work.crosses >= work.chart.stitches) toast('That’s as many stitches as the chart has. Look over to finish.', 3600)
}
function shortThread() {
  toast(`Too short to go on. Keep ${TAIL} inches to fasten off with.`)
}
function threadUp() {
  const t = stage.sel, p = work.pal[t], strands = work.strands(t)
  const ready = ({ len, start }) => {
    own({ lastCut: { len, start } })
    work.load(t, len, start)
    records.add('inches', len * strands)
    drawThread()
    saveSoon()
  }
  if (!settings.byHand) {
    sfx.snip()
    return ready({ len: STANDARD, start: strands % 2 ? 'tails' : 'loop' })
  }
  threadNeedle({ key: p.key, strands, size: COUNTS[work.count].needle, finish: settings.needle, sfx, table: stage.table, last: settings.lastCut, done: ready })
}
function fastenOff() {
  const t = stage.sel
  work.unUp(t)
  work.fasten(t)
  sfx.pull(3)
  setTimeout(() => sfx.snip(), 420)
  toast('Tail woven in at the back, and snipped.')
  drawThread()
  drawStrip()
  stage.redraw()
  saveSoon()
}
function untwist() {
  work.needles[stage.sel].tw = 0
  const c = $('threadBar')
  c.classList.remove('spin')
  void c.offsetWidth
  c.classList.add('spin')
  sfx.thread()
  toast('You let the needle dangle, and the thread unwinds itself.')
  drawThread()
  saveSoon()
}

function tapChart(cx, cy) {
  const c = cy * work.chart.w + cx
  if ($('markOff').getAttribute('aria-pressed') === 'true') {
    work.ticks.has(c) ? work.ticks.delete(c) : work.ticks.add(c)
    sfx.pen(false)
    chart.redraw()
    return saveSoon()
  }
  const bd = work.chart.beads.find((b) => b.x === cx && b.y === cy)
  const t = bd && stage.sel !== bd.t ? bd.t : work.chart.cells[c]
  if (t < 0) return toast('Bare cloth here.')
  sfx.tap()
  selectThread(t)
}
$('markOff').onclick = (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'
  e.currentTarget.setAttribute('aria-pressed', String(on))
  toast(on ? 'Tap squares on the chart to mark them off.' : 'Tap a square to pick up its color.')
}

// -- Tools
function useTool(tool, X, Y) {
  if (tool === 'erase') {
    const i = work.marks.findIndex((m) => { for (let k = 0; k < m.p.length - (m.p.length > 2 ? 2 : 0); k += 2) { const [ax, ay] = [m.p[k], m.p[k + 1]], [bx, by] = m.p.length > 2 ? [m.p[k + 2], m.p[k + 3]] : [ax, ay]; const l = (bx - ax) ** 2 + (by - ay) ** 2, q = l ? Math.min(1, Math.max(0, ((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / l)) : 0; if (Math.hypot(ax + (bx - ax) * q - X, ay + (by - ay) * q - Y) < Math.max(0.5, 12 / stage.view.s)) return true } return false })
    if (i < 0) return
    work.marks.splice(i, 1)
    sfx.pen(true)
    stage.redraw()
    return saveSoon()
  }
  const gone = work.pickAt(X, Y)
  if (!gone.length) return
  const crosses = work.crosses
  work.remove(gone)
  if (work.crosses < crosses) records.add('stitches', work.crosses - crosses)
  records.add('unpicked')
  sfx.unpick()
  buzz(14)
  for (const l of gone) stage.patch(Math.min(l.ax, l.bx), Math.min(l.ay, l.by))
  if (gone.some((l) => work.kind(l) === 'line')) stage.rebuild()
  stage.show = []
  stage.redraw()
  afterStitch()
}

function addMark(m) {
  // A nearly straight stroke along the weave snaps to the holes, like drawing beside a thread.
  const xs = m.p.filter((_, i) => i % 2 === 0), ys = m.p.filter((_, i) => i % 2)
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys)
  if (w > 1.5 && h < 0.9) { const y = Math.round((ys[0] + ys[ys.length - 1]) / 2); m.p = [Math.round(xs[0]), y, Math.round(xs[xs.length - 1]), y] }
  else if (h > 1.5 && w < 0.9) { const x = Math.round((xs[0] + xs[xs.length - 1]) / 2); m.p = [x, Math.round(ys[0]), x, Math.round(ys[ys.length - 1])] }
  work.marks.push(m)
  sfx.pen(m.k === 'pencil')
  stage.redraw()
  saveSoon()
}
function gridOfTens() {
  const w = work, mx = w.m + Math.floor(w.chart.w / 2), my = w.m + Math.floor(w.chart.h / 2), k = stage.pen
  for (let x = mx % 10; x <= w.W; x += 10) w.marks.push({ k, p: [x, 1, x, w.H - 1] })
  for (let y = my % 10; y <= w.H; y += 10) w.marks.push({ k, p: [1, y, w.W - 1, y] })
  sfx.pen(k === 'pencil')
  stage.redraw()
  saveSoon()
  toast(k === 'pencil' ? 'Ruled in pencil. It may not wash out completely.' : 'Ruled in blue. It rinses out at the end.')
}

let turning = false
function turnOver() {
  if (turning) return
  turning = true
  const c = $('cloth'), on = !stage.back
  c.classList.add('turning')
  sfx.pull(3, true)
  setTimeout(() => {
    stage.setBack(on)
    c.classList.remove('turning')
    turning = false
    markTools()
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 230)
}

// -- Look it over: the honest check, only when asked for.
function lookOver() {
  if (stage.back) turnOver()
  if (pattern.free) return work.done ? startFinishing(null) : toast('Sew something first.')
  if (work.mode === 'cozy') {
    const left = work.total - work.done
    if (left > 0) return toast(`${plural(left, 'stitch', 'stitches')} to go. Find shows you where.`)
    return startFinishing(work.check())
  }
  const r = work.check(), sc = scorePiece(work, r)
  if (r.toDo || !r.right) work.looks++
  saveSoon()
  // Nearly all sewn is enough to finish: missed crosses then cost points, like any other slip.
  const enough = r.toDo <= work.total * 0.15
  const later = ['missing', 'lines', 'beads'], body = []
  if (r.right) body.push(el('p', { textContent: 'Every square right, every cross lying the same way.' }))
  else if (!work.legs.length) body.push(el('p', { className: 'soft', textContent: 'Nothing sewn yet. Find the middle of the chart (the red arrows) and the middle of the cloth (where the creases cross), and start there.' }))
  for (const q of sc.reasons.filter((q) => enough || !later.includes(q.id))) body.push(reasonRow(q, enough, q.spots.length ? () => {
    closeSheet()
    stage.show = q.spots
    stage.view.fit()
    toast('Ringed on the cloth. Tap Needle or Unpick to clear the rings.', 3200)
  } : null))
  if (r.toDo && !enough) body.push(el('p', { className: 'soft', textContent: `Still to sew: ${[r.missing.length + r.half.length && plural(r.missing.length + r.half.length, 'cross', 'crosses'), r.lines && `${r.lines} of backstitch`, r.beads && plural(r.beads, 'bead')].filter(Boolean).join(', ')}.` }))
  if (work.legs.length && (r.dx || r.dy)) body.push(el('p', { className: 'soft', textContent: `The whole design sits ${[r.dx && `${plural(Math.abs(r.dx), 'square')} ${r.dx > 0 ? 'right' : 'left'}`, r.dy && `${plural(Math.abs(r.dy), 'square')} ${r.dy > 0 ? 'low' : 'high'}`].filter(Boolean).join(' and ')} of the middle. That’s fine: it all moved together.` }))
  if (enough) body.push(el('p', { className: 'score-line' }, 'Finished now, it scores ', el('strong', { textContent: sc.score })),
    button('go', sc.score === 100 ? 'Finish the piece' : 'Finish it as it is', () => { closeSheet(); startFinishing(r) }),
    sc.score < 100 ? el('p', { className: 'soft', textContent: 'Or unpick and mend first. Mending never costs points.' }) : null)
  sheet('Look it over', body)
  if (sc.score === 100 && enough) sound.celebrate()
}
// One thing that took points off: how many, what it was, what to do about it, and where.
function reasonRow(q, points, onShow) {
  return el('div', { className: 'reason' },
    points ? el('b', { textContent: `−${q.lost}` }) : null,
    el('div', {}, el('strong', { textContent: q.what }), el('p', { className: 'soft', textContent: q.how })),
    onShow ? button('quiet', 'Show me', onShow) : null)
}
$('tools').addEventListener('click', () => { if (stage.show.length) { stage.show = []; stage.redraw() } }, true)

function help(mode) {
  const list = mode === 'cozy' ? [
    'The colors are printed on the cloth. Squares for the thread you’re holding are outlined.',
    'Tap a square to sew it, drag along a row, or press and hold and the needle keeps going.',
    'Tap a square of another color to pick up that thread.',
    'Move with one finger where there’s nothing to sew, or two fingers anywhere. Pinch to zoom.',
    'Unpick takes a stitch out. Turn over shows the back.',
  ] : [
    'Start in the middle: the red arrows on the chart, and the creases on the cloth.',
    'Tap Thread it to cut a length and thread the needle.',
    'Tap a hole to bring the needle up. Tap another to go down. Two slanting stitches make a cross.',
    'Lie every top stitch the same way: always \\ on top, or always /. That’s the whole secret of neat work.',
    'Hold your finger still for a close-up, then slide to the exact hole and let go.',
    'Tap the needle’s own hole to pull it back. Unpick takes out a stitch at a time.',
    'Change color any time: the other needle waits, parked where you left it.',
    'Nothing tells you when you slip. Look over checks it, when you want to know.',
    'Finished pieces get a score out of 100, and show what cost points and how to do better.',
  ]
  sheet(mode === 'cozy' ? 'Printed cross stitch' : 'Counted cross stitch', [el('ul', { className: 'help-list' }, list.map((t) => el('li', { textContent: t }))), button('go', 'Got it', closeSheet), mode === 'counted' ? button('quiet wide', 'New to this? Take the lesson', lesson) : null])
}
const lesson = () => openLesson({ sfx, table: stage.table, finish: settings.needle })

// --- Finishing: rinse, press, hoop, hang --------------------------------------------------------------------------

function startFinishing(r) {
  onLeave()
  const p = pattern, w = work
  show('finishing', () => openWork(p, w))
  const c = el('canvas', { width: 900, height: 900 }), g = c.getContext('2d')
  const title = el('h2'), say = el('p', { className: 'soft' }), more = el('div', { className: 'options' }), go = button('go', '', () => next())
  const skip = button('quiet', 'Skip this step', () => next())
  const meter = el('i'), pct = el('span', { className: 'soft' }), bar = el('div', { className: 'cover' }, el('span', { className: 'meter' }, meter), pct)
  $('finishing').replaceChildren(el('header', { className: 'page-head' }, title, say), c, bar, more, go, skip)
  let step = 0, prev = null, pic = null, live = true
  const steps = ['rinse', 'press', 'hoop'], basin = new Basin(c, w, stage.table)
  const progress = () => {
    const k = basin.cover.amount
    meter.style.width = `${k * 100}%`
    pct.textContent = `${Math.floor(k * 100)}% ${steps[step] === 'rinse' ? 'washed' : 'pressed'}`
    go.hidden = k < 1
    skip.hidden = k === 1
  }
  const enter = () => {
    prev = null
    if (steps[step] === 'rinse') {
      title.textContent = 'Rinse it'
      say.textContent = w.marks.some((m) => m.k === 'blue') ? 'Rub every part of the cloth in cool water. The grime and the blue lines lift where you’ve been.' : 'Rub every part of the cloth in cool water. The grime lifts where you’ve been.'
      go.textContent = 'All clean'
      basin.start(false)
      progress()
    } else if (steps[step] === 'press') {
      title.textContent = 'Press it'
      say.textContent = 'Face down on a towel, so the stitches stay plump. Iron out every crease, right to the edges.'
      go.textContent = 'All smooth'
      basin.start(true)
      progress()
    } else {
      title.textContent = 'Hoop it'
      say.textContent = 'Choose how it hangs, and give it a name if you like.'
      const pick = { hoop: w.hoop, finish: w.finish }
      const name = el('input', { type: 'text', value: p.free && p.name === 'Blank cloth' ? '' : p.name, placeholder: 'Name', maxLength: 40, label: 'Name of the piece' })
      const re = () => { w.hoop = pick.hoop; w.finish = pick.finish; sfx.hoop(); pic = portrait(w, 860, { marks: false }) }
      more.replaceChildren(hoopPicks(pick, re, pick.hoop), finishPicks(pick, re), name)
      go.textContent = 'Hang it in the gallery'
      go.hidden = false
      skip.hidden = bar.hidden = true
      next.hang = () => hang(name.value.trim() || p.name, r)
      pic = portrait(w, 860)
      sfx.hoop()
    }
  }
  const next = () => {
    if (steps[step] === 'hoop') { live = false; return next.hang() }
    step++
    enter()
  }
  const at = (e) => { const b = c.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * 900, y: ((e.clientY - b.top) / b.height) * 900 } }
  const rub = (q) => {
    const was = basin.cover.amount
    basin.rub(prev.x, prev.y, q.x, q.y)
    prev = q
    if (was < 1) progress()
    steps[step] === 'rinse' ? sfx.water() : sfx.steam()
    if (basin.cover.amount === 1 && was < 1) sound.chime()
  }
  c.onpointerdown = (e) => { try { c.setPointerCapture(e.pointerId) } catch {} if (steps[step] !== 'hoop') { prev = at(e); rub(prev) } }
  c.onpointermove = (e) => {
    if (!prev || steps[step] === 'hoop') return
    rub(at(e))
  }
  c.onpointerup = c.onpointercancel = () => (prev = null)
  const draw = (now) => {
    if (!live || page !== 'finishing') return
    requestAnimationFrame(draw)
    if (steps[step] !== 'hoop') return basin.draw(now)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = stage.table
    g.fillRect(0, 0, 900, 900)
    if (pic) g.drawImage(pic, (900 - pic.width) / 2, (900 - pic.height) / 2)
  }
  enter()
  requestAnimationFrame(draw)
}

function hang(name, r) {
  const w = work, p = pattern
  w.needles = {}
  w.marks = w.marks.filter((m) => m.k === 'pencil')
  w.ticks = new Set()
  const scored = w.mode === 'counted' && !p.free ? scorePiece(w).score : null
  const last = scored === null ? null : donePieces().find((d) => d.pid === p.id && d.work.mode === 'counted')
  const at = Date.now(), before = { n: finishedCount(), s: records.total('stitches') }
  const piece = { pid: p.id, name, at, score: scored, right: r ? r.right : null, work: w.pack(), ...(p.mine || p.free ? { pattern: p } : {}) }
  if (!store.set(`done:${at}`, piece)) return toast('This phone’s storage is full. Take down an old piece in the gallery first.', 5000)
  store.remove(keyFor(p.id, w.mode))
  if (p.free) store.remove(`mine:${p.id}`)
  records.add('finished')
  if (w.mode === 'counted' && !p.free) {
    records.add('counted')
    if (r?.right && !w.looks) records.add('perfect')
    records.best('score', scored, { note: name })
  }
  records.best('biggest', w.crosses, { note: name })
  work = null
  showGallery()
  sound.celebrate()
  const n = before.n + 1
  const news = [BOOK.filter((q) => need(q) === n).map((q) => q.name), Object.values(HOOPS).filter((h) => h.need === n).map((h) => `the ${h.name.toLowerCase()} hoop`)].flat()
  const tell = () => news.length && toast(`Now open: ${news.length > 1 ? `${news.slice(0, -1).join(', ')} and ${news.at(-1)}` : news[0]}.`, 4500)
  if (scored === null) return tell()
  showPiece({ key: `done:${at}`, ...piece }, { onClose: tell, last: last ? scoreOf(last) : null })
}

// --- Gallery ------------------------------------------------------------------------------------------------------------

const WALLS = [['#7f927c', 'Sage'], ['#93564c', 'Brick'], ['#566a80', 'Slate blue'], ['#b8925a', 'Ochre'], ['#5d5046', 'Umber']]
function showGallery() {
  show('gallery')
  const list = donePieces()
  $('gallery').style.setProperty('--wall', settings.wall)
  $('gallery').replaceChildren(head('Gallery', list.length ? plural(list.length, 'piece') : 'Your first finished piece will hang here.'),
    el('div', { className: 'hang' }, list.map((d) => {
      const px = Math.min(440, 220 + (d.work.total ? Math.sqrt(d.work.total) * 3.4 : 60))
      const c = thumb(`done:${d.at}`, (s) => portrait(reopen(d), s), Math.round(px * 1.6))
      c.style.width = `${px / 2.1}px`
      const n = scoreOf(d)
      return button('', [c, d.name, n === null ? null : el('span', { className: 'tag' }, rosette(n, 30), `Score ${n}`)], () => showPiece(d))
    })),
    ...(list.length ? [] : [el('div', { className: 'row' }, button('go', 'Pick a pattern', showPatterns))]),
    el('div', { className: 'dots', role: 'radiogroup', label: 'Wall color' }, WALLS.map(([hex, name]) => button('', '', () => { own({ wall: hex }); showGallery() }, { role: 'radio', checked: hex === settings.wall, label: name, style: `background:${hex}` }))))
}
// Older pieces were finished before scores: theirs is worked out from the stitches.
const scores = new Map()
function scoreOf(d) {
  if (d.work.mode !== 'counted' || d.pattern?.free) return null
  if (typeof d.score === 'number') return d.score
  if (!scores.has(d.at)) scores.set(d.at, scorePiece(reopen(d)).score)
  return scores.get(d.at)
}
// A show ribbon: pleated rosette and two tails.
function rosette(score, size) {
  const r = ribbonFor(score)
  if (!r) return null
  const c = make(size * 3, size * 4), g = c.getContext('2d'), s = size * 3, m = s / 2
  c.style.cssText = `width:${size}px;height:${(size * 4) / 3}px;filter:none`
  g.fillStyle = r.color
  g.strokeStyle = 'rgba(0,0,0,.25)'
  g.lineWidth = s * 0.012
  for (const k of [-1, 1]) {
    g.beginPath()
    g.moveTo(m, m); g.lineTo(m + k * s * 0.34, s * 1.27); g.lineTo(m + k * s * 0.17, s * 1.17); g.lineTo(m + k * s * 0.04, s * 1.3)
    g.closePath(); g.fill(); g.stroke()
  }
  for (let i = 0; i < 16; i++) {
    g.beginPath()
    g.moveTo(m, m)
    g.arc(m, m, s * 0.47, (i * Math.PI) / 8, ((i + 1) * Math.PI) / 8)
    g.fillStyle = r.color
    g.fill()
    g.fillStyle = i % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.16)'
    g.fill()
  }
  g.beginPath()
  g.arc(m, m, s * 0.31, 0, 7)
  g.fillStyle = '#fffaf0'
  g.fill()
  g.strokeStyle = '#c9983a'
  g.lineWidth = s * 0.03
  g.stroke()
  g.fillStyle = '#33291f'
  g.font = `700 ${s * (score === 100 ? 0.24 : 0.3)}px system-ui, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(score, m, m + s * 0.015)
  return c
}
// The piece with rings round whatever a reason points at.
function ringed(w, spots) {
  const c = portrait(w, 1000), g = c.getContext('2d'), { ox, oy, s } = c.meta
  for (const [color, wide] of [['rgba(255,255,255,.9)', 9], ['#c22535', 5]]) {
    g.strokeStyle = color
    g.lineWidth = wide
    for (const p of spots) { g.beginPath(); g.arc(ox + (p.x + 0.5) * s, oy + (p.y + 0.5) * s, Math.max(s * 0.8, 17), 0, 7); g.stroke() }
  }
  return c
}

function showPiece(d, { onClose, last } = {}) {
  const w = reopen(d), face = el('div', { className: 'preview' }, portrait(w, 800))
  const total = scoreOf(d), sc = total === null ? null : scorePiece(w), ribbon = sc && ribbonFor(total)
  const card = sc && el('section', { className: 'scorecard' },
    el('div', { className: 'score-top' }, ribbon ? rosette(total, 74) : el('b', { className: 'plain-score', textContent: total }),
      el('div', {}, el('h3', { textContent: `${total} out of 100` }),
        el('p', { className: 'soft', textContent: [ribbon?.name, typeof last === 'number' ? (total > last ? `${total - last} better than last time` : total === last ? 'Same as last time' : `Last time: ${last}`) : null].filter(Boolean).join('. ') || 'Every piece teaches the next one.' }))),
    ...(sc.reasons.length ? sc.reasons.map((q) => reasonRow(q, true, q.spots.length ? () => { face.replaceChildren(ringed(w, q.spots)); face.scrollIntoView({ behavior: 'smooth', block: 'center' }) } : null))
      : [el('p', { textContent: 'Nothing took a point off. Every cross right, and thread used well.' })]))
  let back = false
  const flip = button('quiet', 'See the back', () => {
    back = !back
    sfx.pull(3, true)
    flip.textContent = back ? 'See the front' : 'See the back'
    if (!back) return face.replaceChildren(portrait(w, 800))
    const f = 800 / Math.max(w.W, w.H), c = make(w.W * f, w.H * f), g = c.getContext('2d')
    g.translate(c.width, 0)
    g.scale(-1, 1)
    fillCloth(g, w.cloth, 0, 0, w.W, w.H, 0, 0, f)
    paintBack(g, w, 0, 0, f)
    face.replaceChildren(c)
  })
  const facts = [
    new Date(d.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }),
    (d.pattern?.free ? 'Blank cloth' : w.mode === 'counted' ? 'Counted' : 'Printed') + ` · ${w.count}-count Aida`,
    `${plural(w.crosses, 'cross', 'crosses')} · ${clock(w.seconds)} · ${(w.inches / 36).toFixed(0)} yards of single strand`,
    w.mode === 'counted' && !d.pattern?.free ? (w.looks ? `Looked over ${plural(w.looks, 'time')}` : 'Never needed checking') : null,
  ]
  sheet(d.name, [face, card, el('div', {}, facts.filter(Boolean).map((t) => el('p', { className: 'soft', textContent: t }))), el('div', { className: 'row' }, flip,
    window.STITCH_PREVIEW ? null : button('quiet', 'Save picture', () => savePicture(w, d.name)),
    sure('quiet', 'Take it down', 'Tap again: it’s gone for good', () => { store.remove(d.key); closeSheet(); showGallery() }))], { onClose })
}
async function savePicture(w, name) {
  const c = portrait(w, 1600, { table: '#efe6d2' })
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
  const file = new File([blob], `${name.replace(/[^\p{L}\d ._-]/gu, '') || 'piece'}.png`, { type: 'image/png' })
  try {
    if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] })
  } catch (e) { if (e.name === 'AbortError') return }
  const a = el('a', { href: URL.createObjectURL(blob), download: file.name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

// --- Sewing box ------------------------------------------------------------------------------------------------------------

function showBox() {
  show('boxPage')
  const sewnSoFar = records.total('stitches')
  const next = [...Object.values(NEEDLES).map((n) => [n.need, `the ${n.name.toLowerCase()} needle`]), ...Object.values(FINISHES).map((f) => [f.need, `the ${f.name.toLowerCase()} hoop`])].filter(([n]) => n > sewnSoFar).sort((a, b) => a[0] - b[0])[0]
  $('boxPage').replaceChildren(head('Sewing box', next ? `${plural(next[0] - sewnSoFar, 'more cross', 'more crosses')} until ${next[1]}.` : 'You have every needle and hoop there is.'),
    el('h3', { textContent: 'Needles' }),
    radios('Needle', Object.entries(NEEDLES).map(([id, n]) => {
      const c = make(150, 102), g = c.getContext('2d')
      needle(g, id, 18, 82, -0.55, 130)
      c.style.cssText = 'width:50px'
      return { id, off: n.need > sewnSoFar, body: [c, el('span', {}, n.name, n.need > sewnSoFar ? el('small', { textContent: `at ${n.need.toLocaleString()} crosses` }) : null)] }
    }), settings.needle, (id) => { own({ needle: id }); applyLook(); drawTitle(); sfx.tap() }),
    el('h3', { textContent: 'Hoops' }),
    el('p', { className: 'soft', textContent: 'You choose these for each piece. This one goes on the next.' }),
    finishPicks({ get finish() { return settings.hoopFinish }, set finish(v) { own({ hoopFinish: v }) } }, () => sfx.hoop()),
    el('h3', { textContent: 'Floss' }),
    el('p', { className: 'soft', textContent: 'All 489 colors, stitched up so you can see them. Try two in one needle.' }),
    el('div', { className: 'row' }, button('go', 'Open the color card', () => colorCard({}))))
}

function stitchedSwatch(key, asBead) {
  const n = 5, s = 52, c = make(n * s), g = c.getContext('2d')
  fillCloth(g, 'white', 0, 0, n, n, 0, 0, s)
  if (asBead) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((x + y) % 2 === 0) bead(g, key, (x + 0.5) * s, (y + 0.5) * s, s * 0.44)
    return c
  }
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) for (const d of ['/', '\\']) g.drawImage(legSprite(key, d, 2, 0, (x * 7 + y * 13) % 4, 64), x * s - s * PAD, y * s - s * PAD, s * (1 + PAD * 2), s * (1 + PAD * 2))
  return c
}

// The color card. picking: choose a thread for the blank cloth.
function colorCard({ picking = false }) {
  let first = picking && work.pal[stage.sel] ? work.pal[stage.sel].key.split('+')[0] : '321', second = null, blending = false, beads = false
  const top = el('div', { className: 'big-swatch' }), grid = el('div', { className: 'swatches' })
  const find = el('input', { type: 'search', placeholder: 'Number or name, like 321 or lavender', label: 'Find a color' })
  const key = () => (second ? `${first}+${second}` : first)
  const drawTop = () => top.replaceChildren(stitchedSwatch(key(), beads), el('div', { className: 'options' },
    el('strong', { textContent: beads ? `Beads to match ${first}` : `DMC ${threadLabel(key())}` }), el('span', { className: 'soft', textContent: threadName(key()) }),
    el('div', { className: 'picks' },
      button('pick', second ? 'Unblend' : 'Blend', () => { if (second) second = null; else { blending = true; toast('Now tap the second color.') } drawTop() }, { pressed: blending }),
      picking ? button('pick', 'As beads', () => { beads = !beads; if (beads) second = null; drawTop() }, { pressed: beads }) : null)))
  const drawGrid = () => {
    const q = find.value.trim().toLowerCase()
    grid.replaceChildren(...DMC.filter(([id, name]) => !q || id.toLowerCase().startsWith(q) || name.toLowerCase().includes(q)).map(([id, name, hex]) => button('', id, () => {
      if (blending && id !== first) { second = id; blending = false; beads = false } else { first = id; second = null }
      sfx.tap()
      drawTop()
    }, { label: `${id} ${name}`, style: `background:${hex};color:${inkOn(id)}` })))
  }
  find.oninput = drawGrid
  drawTop()
  drawGrid()
  sheet('Color card', [top, find, grid, picking ? button('go', 'Use this', () => {
    const t = work.thread(beads ? first : key(), beads ? 'bead' : 'x')
    closeSheet()
    if (t < 0) return toast('Sixty-two colors is all one cloth can hold.')
    setTool('needle')
    selectThread(t)
  }) : null])
}

// --- Make your own ------------------------------------------------------------------------------------------------------------

function showMake() {
  show('makePage')
  const pick = { size: 40, cloth: 'white', hoop: 'round' }
  const blank = () => {
    const p = { id: `free-${Date.now().toString(36)}`, name: 'Blank cloth', w: pick.size, h: pick.size, pal: ['321', '3346', '783', '799', '310'], cells: `.!${pick.size * pick.size}!`, bs: [], beads: [], cloth: pick.cloth, hoop: pick.hoop, free: true, mine: true }
    store.set(`mine:${p.id}`, p)
    openWork(p, new Work({ ...readChart(p), free: true }, { mode: 'cozy', cloth: pick.cloth, hoop: pick.hoop, finish: settings.hoopFinish }))
  }
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true })
  file.onchange = async () => {
    if (!file.files[0]) return
    try { photoSheet(await readPhoto(file.files[0])) } catch { toast('That picture couldn’t be opened. Try a JPEG or PNG.') }
    file.value = ''
  }
  $('makePage').replaceChildren(head('Make your own'),
    el('h3', { textContent: 'From a photo' }),
    el('p', { className: 'soft', textContent: 'Turns a picture into a chart in real DMC colors. It stays on this phone.' }),
    file, button('go', 'Choose a photo', () => file.click()),
    el('h3', { textContent: 'Blank cloth' }),
    el('p', { className: 'soft', textContent: 'No pattern at all. Any of the 489 colors, blends and beads, wherever you like.' }),
    radios('Size', [[24, 'Small'], [40, 'Medium'], [64, 'Large']].map(([id, n]) => ({ id, body: el('span', {}, n, el('small', { textContent: `${id} × ${id}` })) })), pick.size, (v) => (pick.size = v)),
    radios('Cloth', Object.entries(CLOTHS).map(([id, v]) => ({ id, body: [clothFace(id), v.name] })), pick.cloth, (v) => (pick.cloth = v)),
    hoopPicks(pick, () => {}, 'round'),
    button('go', 'Start with blank cloth', blank))
}

function photoSheet(photo) {
  const pick = { size: 50, colors: 14, bare: false }
  const face = el('div', { className: 'preview' }), say = el('p', { className: 'soft', style: 'text-align:center' })
  const name = el('input', { type: 'text', placeholder: 'Name', maxLength: 40, label: 'Name of the pattern' })
  let p = null, turn = 0
  const go = button('go', 'Keep this pattern', () => {
    if (!p) return
    p.name = name.value.trim() || 'My photo'
    if (!store.set(`mine:${p.id}`, p)) return toast('This phone’s storage is full.')
    closeSheet()
    openSetup(p)
  })
  const re = () => {
    const mine = ++turn
    say.textContent = 'Working it out…'
    go.disabled = true
    setTimeout(() => {
      if (mine !== turn) return
      p = photoPattern(photo, pick)
      if (!p) { say.textContent = 'Nothing left to sew like that. Try leaving the background in.'; return }
      const c = readChart(p)
      face.replaceChildren(portrait(sewn(p), 700))
      say.textContent = `${c.w} × ${c.h} · ${plural(c.stitches, 'cross', 'crosses')} · ${plural(c.pal.length, 'color')}`
      go.disabled = false
    }, 40)
  }
  sheet('Photo to pattern', [face, say,
    radios('Size', [[30, 'Tiny'], [50, 'Small'], [70, 'Medium'], [100, 'Big']].map(([id, n]) => ({ id, name: n })), pick.size, (v) => { pick.size = v; re() }),
    radios('Colors', [6, 14, 24, 40].map((n) => ({ id: n, name: `${n} colors` })), pick.colors, (v) => { pick.colors = v; re() }),
    radios('Background', [{ id: false, name: 'Sew it all' }, { id: true, name: 'Leave pale parts bare' }], pick.bare, (v) => { pick.bare = v; re() }),
    name, go])
  re()
}

// --- Records ---------------------------------------------------------------------------------------------------------------------

function openRecords() {
  const all = donePieces(), inches = records.total('inches'), big = records.bestEntry('biggest')
  for (const d of all) if (scoreOf(d) !== null) records.best('score', scoreOf(d), { note: d.name })
  const top = records.bestEntry('score')
  const seconds = all.reduce((n, d) => n + (d.work.seconds || 0), 0) + wips().reduce((n, w) => n + (w.work.seconds || 0), 0)
  showRecords({
    frame, afterClose: showHome,
    sections: [
      { title: 'Stitch by Stitch', high: { label: 'Crosses sewn', value: records.total('stitches').toLocaleString() }, rows: [
        ['Pieces finished', records.total('finished')], ['Biggest piece', big ? `${big.value.toLocaleString()} · ${big.note}` : null], ['Time at the hoop', seconds ? clock(seconds) : null],
        ['Floss used', inches ? `${(inches / 36).toFixed(1)} yards` : null], ['Skeins', inches ? (inches / (SKEIN * 6)).toFixed(2) : null], ['Stitches unpicked', records.total('unpicked') || null] ] },
      { title: 'Counted', high: { label: 'Best score', value: top ? `${top.value} of 100` : null, about: top?.note }, rows: [['Counted pieces', records.total('counted')], ['Perfect, never checked', records.total('perfect')]] },
    ],
    note: `Counting since ${sinceText(records.since())}.`,
  })
}

// --- Start -------------------------------------------------------------------------------------------------------------------------

// iPhones answer a held finger with their own text-selection menu. Nothing here is text to select, so
// touches on the cloth, chart and other drawings are kept from the phone; typing boxes stay normal.
const typing = (e) => e.target.closest?.('input, textarea')
document.addEventListener('touchstart', (e) => { if (e.target.closest?.('.table, .bench, #finishing > canvas') && !e.target.closest('button')) e.preventDefault() }, { passive: false })
for (const type of ['selectstart', 'contextmenu']) document.addEventListener(type, (e) => { if (!typing(e)) e.preventDefault() })

applyLook()
drawTitle()
showHome()
window.stitchByStitch = { get work() { return work }, get pattern() { return pattern }, stage, chart, records, store, sound, openSetup, openWork, PATTERNS, Work, readChart, show: { showHome, showPatterns, showGallery, showBox, showMake } }
tapToStart({ title: 'Stitch by Stitch', subtitle: 'Something calm for your hands.', onStart: () => sound.unlock() }).then(() => warmOffline('/stitchbystitch/offline-files.json'))
