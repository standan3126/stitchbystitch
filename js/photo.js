// A photo turned into a cross-stitch pattern, on this phone only (nothing is sent anywhere).
import { DMC } from './dmc.js'
import { encodeCells } from './work.js'
import { make, rgb } from './materials.js'

// Colours compared the way eyes do (CIELAB).
export function lab([r, g, b]) {
  const f = (v) => ((v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92)
  const R = f(r), G = f(g), B = f(b)
  const h = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116)
  const x = h((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = h(R * 0.2126 + G * 0.7152 + B * 0.0722), z = h((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
const FLOSS = DMC.map(([id, , hex]) => ({ id, lab: lab(rgb(hex)) }))

export async function readPhoto(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = make(img.naturalWidth * k, img.naturalHeight * k)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    return c
  } finally {
    URL.revokeObjectURL(url)
  }
}

// size: squares along the longer side. colors: how many flosses. bare: leave a pale background unsewn.
export function photoPattern(photo, { size = 60, colors = 14, bare = false, name = 'My photo' }) {
  const k = size / Math.max(photo.width, photo.height)
  const w = Math.max(8, Math.round(photo.width * k)), h = Math.max(8, Math.round(photo.height * k))
  // Shrink in halves so every photo dot counts.
  let c = photo
  while (c.width > w * 2.5) {
    const n = make(c.width / 2, c.height / 2)
    n.getContext('2d').drawImage(c, 0, 0, n.width, n.height)
    c = n
  }
  const small = make(w, h), g = small.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(c, 0, 0, w, h)
  const d = g.getImageData(0, 0, w, h).data
  const px = Array.from({ length: w * h }, (_, i) => (d[i * 4 + 3] < 100 ? null : lab([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]])))
  const skip = px.map((p) => !p || (bare && p[0] > 90 && Math.hypot(p[1], p[2]) < 9))
  const on = px.filter((_, i) => !skip[i])
  if (on.length < 10) return null
  // Pick the colours: start from spread-out squares, then settle (k-means).
  const mid = [on[on.length >> 1]]
  while (mid.length < Math.min(colors, on.length)) {
    let best = null, m = -1
    for (let i = 0; i < on.length; i += 2) {
      const q = Math.min(...mid.map((v) => far(v, on[i])))
      if (q > m) { m = q; best = on[i] }
    }
    if (m < 4) break
    mid.push(best)
  }
  for (let r = 0; r < 9; r++) {
    const sum = mid.map(() => [0, 0, 0, 0])
    for (const p of on) {
      let b = 0
      for (let i = 1; i < mid.length; i++) if (far(p, mid[i]) < far(p, mid[b])) b = i
      sum[b].forEach((_, i) => (sum[b][i] += i < 3 ? p[i] : 1))
    }
    sum.forEach((s, i) => s[3] && (mid[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]))
  }
  const floss = [...new Map(mid.map((m) => FLOSS.reduce((a, f) => (far(f.lab, m) < far(a.lab, m) ? f : a))).map((f) => [f.id, f])).values()]
  const cells = px.map((p, i) => (skip[i] ? -1 : floss.reduce((a, f, j) => (far(f.lab, p) < far(floss[a].lab, p) ? j : a), 0)))
  // A lone square between matching neighbours joins them: fewer fiddly single stitches.
  const calm = cells.slice()
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, n = [cells[i - 1], cells[i + 1], cells[i - w], cells[i + w]]
    if (cells[i] >= 0 && !n.includes(cells[i])) {
      const top = n.filter((v) => v >= 0).find((v, _, a) => a.filter((q) => q === v).length >= 3)
      if (top !== undefined) calm[i] = top
    }
  }
  const used = floss.map((_, i) => i).filter((i) => calm.includes(i))
  return {
    id: `mine-${Date.now().toString(36)}`, name, w, h, pal: used.map((i) => floss[i].id),
    cells: encodeCells(calm.map((v) => (v < 0 ? -1 : used.indexOf(v)))), bs: [], beads: [], cloth: 'white', hoop: 'square', mine: true,
  }
}
