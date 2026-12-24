// The sounds of stitching, made live from noise and short tones (no sound files). They play into the
// toolbox's Game sounds slider (sound.buses.notes), so Settings and Mute work as in every game.
import { noiseBuffer } from '/shared/v1/sound/noise.js'

export class Sfx {
  constructor(sound) {
    this.sound = sound
    this.last = {}
  }

  // A piece of noise through a moving filter. Returns nothing; safe before the first tap.
  noise({ kind = 'white', type = 'bandpass', from, to = from, q = 1, peak = 0.3, attack = 0.01, len, at = 0, rough = 0, curve }) {
    const ctx = this.sound.ctx
    if (!ctx || !this.sound.buses) return
    const t = ctx.currentTime + 0.005 + at
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx, kind)
    src.playbackRate.value = 0.9 + Math.random() * 0.2
    const f = ctx.createBiquadFilter()
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(from, t)
    f.frequency.exponentialRampToValueAtTime(to, t + len)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    if (curve === 'hold') g.gain.setValueAtTime(peak, t + len * 0.6)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    src.connect(f).connect(g)
    let out = g
    if (rough) {
      // Thread rasping past the weave: the level flutters, slowing as the loop closes.
      const r = ctx.createGain()
      r.gain.value = 0.62
      const lfo = ctx.createOscillator()
      lfo.type = 'triangle'
      lfo.frequency.setValueAtTime(rough, t)
      lfo.frequency.linearRampToValueAtTime(rough * 0.45, t + len)
      const depth = ctx.createGain()
      depth.gain.value = 0.38
      lfo.connect(depth).connect(r.gain)
      lfo.start(t)
      lfo.stop(t + len + 0.05)
      g.connect(r)
      out = r
    }
    out.connect(this.sound.buses.notes)
    src.start(t, Math.random() * 6, len + 0.05)
  }

  tone({ from, to = from, peak = 0.2, len = 0.1, at = 0, type = 'sine' }) {
    const ctx = this.sound.ctx
    if (!ctx || !this.sound.buses) return
    const t = ctx.currentTime + 0.005 + at
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(from, t)
    o.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(this.sound.buses.notes)
    o.start(t)
    o.stop(t + len + 0.05)
  }

  // Not the same sound twice within `gap` seconds, so quick rows don't pile up.
  calm(name, gap) {
    const now = performance.now() / 1000
    if (now - (this.last[name] || 0) < gap) return false
    this.last[name] = now
    return true
  }

  // The needle through taut cloth: a small drum tap and a prick.
  pop(up = true) {
    if (!this.calm('pop', 0.05)) return
    const v = 0.9 + Math.random() * 0.2
    this.tone({ from: (up ? 210 : 165) * v, to: 90, peak: 0.07, len: 0.08 })
    this.noise({ kind: 'pink', type: 'lowpass', from: 1300 * v, to: 700, q: 0.4, peak: 0.12, attack: 0.006, len: 0.04 })
  }
  // Thread pulled through the fabric. inches: how much there is to pull.
  pull(inches = 8, quick = false) {
    if (!this.calm('pull', quick ? 0.1 : 0.05)) return
    const len = quick ? 0.2 : Math.min(0.8, 0.28 + inches * 0.03), v = 0.94 + Math.random() * 0.12
    // Soft cotton: low, slow to start, and no hiss on top.
    this.noise({ kind: 'pink', type: 'lowpass', from: 650 * v, to: 1500 * v, q: 0.3, peak: quick ? 0.29 : 0.38, attack: len * 0.45, len, rough: 34 * v })
  }
  unpick() {
    this.noise({ kind: 'pink', from: 1500, to: 700, q: 0.7, peak: 0.5, attack: 0.06, len: 0.26, rough: 30 })
    this.noise({ from: 1900, q: 1.5, peak: 0.06, attack: 0.004, len: 0.03 })
  }
  snip() {
    for (const [at, f] of [[0, 3200], [0.09, 4600]]) {
      this.noise({ from: f, to: f * 1.3, q: 2, peak: 0.12, attack: 0.005, len: 0.055, at })
      this.tone({ from: f * 0.9, to: f * 0.7, peak: 0.025, len: 0.09, at, type: 'triangle' })
    }
  }
  thread() {
    this.noise({ kind: 'pink', from: 1100, to: 2100, q: 0.9, peak: 0.5, attack: 0.04, len: 0.22, rough: 40 })
  }
  bead() {
    if (!this.calm('bead', 0.05)) return
    const f = 2700 + Math.random() * 700
    this.tone({ from: f, peak: 0.12, len: 0.12 })
    this.tone({ from: f * 2.3, peak: 0.04, len: 0.06, at: 0.03 })
    this.tone({ from: f * 0.96, peak: 0.05, len: 0.08, at: 0.075 })
  }
  pen(pencil) {
    if (!this.calm('pen', 0.09)) return
    this.noise({ kind: pencil ? 'pink' : 'white', from: pencil ? 3000 : 1900, to: pencil ? 2400 : 2300, q: pencil ? 0.9 : 5, peak: pencil ? 0.55 : 0.4, attack: 0.02, len: 0.12 })
  }
  water() {
    if (!this.calm('water', 0.16)) return
    this.noise({ kind: 'pink', from: 500 + Math.random() * 500, to: 1300, q: 1.2, peak: 1.1, attack: 0.08, len: 0.4 })
    this.tone({ from: 420 + Math.random() * 500, to: 900, peak: 0.05, len: 0.09, at: Math.random() * 0.2 })
  }
  steam() {
    if (!this.calm('steam', 0.35)) return
    this.noise({ from: 5200, to: 3400, q: 0.5, peak: 0.24, attack: 0.1, len: 0.6 })
  }
  hoop() {
    this.tone({ from: 190, to: 120, peak: 0.24, len: 0.12 })
    this.noise({ from: 900, to: 500, q: 1.5, peak: 0.4, attack: 0.002, len: 0.07 })
    for (let i = 0; i < 3; i++) this.noise({ from: 2600, q: 4, peak: 0.1, attack: 0.004, len: 0.05, at: 0.24 + i * 0.12 })
  }
  tap() {
    this.tone({ from: 320, to: 240, peak: 0.08, len: 0.05 })
  }
}
