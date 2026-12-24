// Turns the drawings in tools/designs.mjs into cross-stitch charts (js/patterns.js).
// Each drawing is SVG measured in stitches; every square takes the color that covers most of it.
//   node tools/make-patterns.mjs            (needs Playwright)
import { writeFileSync } from 'node:fs'
import { DESIGNS } from './designs.mjs'
import { BY_ID } from '../js/dmc.js'
const { chromium } = await import(process.env.PW || '@playwright/test')
const K = 12
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
const page = await browser.newPage()
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const out = []
for (const d of DESIGNS) {
  const pal = []
  const code = (key) => {
    let i = pal.indexOf(key)
    if (i < 0) { for (const n of key.split('+')) if (!BY_ID.has(n)) throw new Error(`${d.id}: no DMC ${n}`); i = pal.push(key) - 1 }
    return `rgb(${(i + 1) * 4},${255 - (i + 1) * 4},${((i * 97) % 200) + 20})`
  }
  const [w, h] = d.size
  let cells
  if (d.cells) cells = d.cells((k) => { if (!k) return -1; code(k); return pal.indexOf(k) })
  else {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w * K}" height="${h * K}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" fill="none">${d.svg.replace(/\{([^}]+)\}/g, (_, k) => code(k))}</svg>`
    cells = await page.evaluate(async ({ svg, w, h, K, n }) => {
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode()
      const c = document.createElement('canvas'); c.width = w * K; c.height = h * K
      const x = c.getContext('2d'); x.drawImage(img, 0, 0); const p = x.getImageData(0, 0, c.width, c.height).data
      const cells = []
      for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) {
        const votes = new Map()
        for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
          const o = ((cy * K + j) * w * K + cx * K + i) * 4
          const v = p[o + 3] < 128 ? -1 : Math.round(p[o] / 4) - 1
          votes.set(v, (votes.get(v) || 0) + 1)
        }
        let best = -1, m = 0
        for (const [v, c] of votes) if (c > m && v < n) { m = c; best = v }
        cells.push(best)
      }
      return cells
    }, { svg, w, h, K, n: pal.length })
  }
  if (d.fix) d.fix({ cells, w, h, at: (x, y) => y * w + x, c: (k) => { code(k); return pal.indexOf(k) } })
  // Drop colors no square ended up using.
  const used = pal.filter((_, i) => cells.includes(i))
  cells = cells.map((v) => (v < 0 ? -1 : used.indexOf(pal[v])))
  // Backstitch: hole to hole, one square at a time.
  const lines = []
  const seen = new Set()
  const line = (k, x1, y1, x2, y2) => {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))
    if (!n) return
    const sx = (x2 - x1) / n, sy = (y2 - y1) / n
    for (let i = 0; i < n; i++) {
      const p = [Math.round(x1 + sx * i), Math.round(y1 + sy * i), Math.round(x1 + sx * (i + 1)), Math.round(y1 + sy * (i + 1))]
      const id = p[0] < p[2] || (p[0] === p[2] && p[1] < p[3]) ? p.join() : [p[2], p[3], p[0], p[1]].join()
      if (!seen.has(id)) { seen.add(id); lines.push([k, ...p]) }
    }
  }
  if (d.outline) {
    const get = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : cells[y * w + x])
    const skip = new Set((d.noOutline || []).map((k) => used.indexOf(k)))
    const solid = (x, y) => { const v = get(x, y); return v >= 0 && !skip.has(v) }
    for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) if (solid(x, y - 1) !== solid(x, y)) line(d.outline, x, y, x + 1, y)
    for (let x = 0; x <= w; x++) for (let y = 0; y < h; y++) if (solid(x - 1, y) !== solid(x, y)) line(d.outline, x, y, x, y + 1)
  }
  for (const [k, ...pts] of d.lines || []) for (let i = 0; i + 3 < pts.length; i += 2) line(k, pts[i], pts[i + 1], pts[i + 2], pts[i + 3])
  const beads = d.beads || []
  const rle = cells.map((v) => (v < 0 ? '.' : ALPHA[v])).join('').replace(/(.)\1{2,}/g, (m, c) => c + '!' + m.length + '!')
  out.push({ id: d.id, name: d.name, note: d.note, w, h, pal: used, cells: rle, bs: lines, beads, cloth: d.cloth || 'white', hoop: d.hoop || 'round', ...(d.need === undefined ? {} : { need: d.need }) })
  const n = cells.filter((v) => v >= 0).length
  console.log(d.id.padEnd(14), `${w}x${h}`, `${n} stitches`, `${used.length} colors`, `${lines.length} backstitch`, `${beads.length} beads`)
}
await browser.close()
writeFileSync(new URL('../js/patterns.js', import.meta.url), `// Made by tools/make-patterns.mjs from tools/designs.mjs. Don't edit by hand; run the tool.
// cells: one letter per square (A = first color in pal), "." = bare cloth, "A!12!" = twelve in a row.
// pal: DMC numbers ("a+b" = one strand of each). bs: [DMC, x1, y1, x2, y2] hole to hole. beads: [DMC, x, y].
export const PATTERNS = [
${out.map((p) => '  ' + JSON.stringify(p) + ',').join('\n')}
]
`)
