// The drawings behind every pattern, all original, measured in stitches (1 unit = 1 square).
// {321} is DMC 321; {3325+3756} is a blended needle, one strand of each.
// lines: backstitch as [DMC, x1, y1, x2, y2, ...] hole to hole. outline: backstitch around the
// whole shape. beads: [DMC, x, y] squares. Run tools/make-patterns.mjs after changing anything.

const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i * 360) / n, i)).join('')

// Eight-way symmetric designs, worked out from one wedge.
const kaleido = (rule) => (size) => (put) => {
  const c = (size - 1) / 2
  const out = []
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let a = Math.abs(x - c), b = Math.abs(y - c)
    if (b > a) [a, b] = [b, a]
    out.push(put(rule(a, b)))
  }
  return out
}

export const DESIGNS = [
  {
    id: 'heart', name: 'Little Heart', note: 'A first piece. Three reds.', size: [17, 15], cloth: 'white',
    svg: `<path fill="{498}" d="M8.5 15 L.5 7.4 C-1 4 1 0 4.6 0 C6.6 0 8 1.2 8.5 2.6 C9 1.2 10.4 0 12.4 0 C16 0 18 4 16.5 7.4 Z"/>
      <path fill="{321}" d="M8.5 13 L1.9 6.6 C.8 3.8 2.2 1 4.7 1 C6.8 1 8 2.4 8.5 4 C9 2.4 10.2 1 12.3 1 C14.4 1 15.6 3 15 5.6 L13.4 8 Z"/>
      <path fill="{3801}" d="M3 5.8 C2.6 3.4 3.6 2.1 5.2 2.2 L6 3 L5 5 L4.6 7 Z"/>
      <path fill="{963}" d="M4 3 h1.6 v1 h-.8 v1.2 h-.9 z"/>`,
  },
  {
    id: 'strawberry', name: 'Wild Strawberry', note: 'Gold bead seeds, if you like beads.', size: [23, 28], cloth: 'white',
    svg: `<path fill="{815}" d="M11.5 28 C5 25 1 17.5 1 12.5 C1 8.6 5 7.2 11.5 8 C18 7.2 22 8.6 22 12.5 C22 17.5 18 25 11.5 28Z"/>
      <path fill="{321}" d="M10.6 26 C5 23 2 17 2 12.5 C2 9.4 5 8 11.5 9 C17 8.2 20 9.6 20 12.6 C20 17 16 23.6 10.6 26Z"/>
      <path fill="{666}" d="M8.6 22 C5 19 3 15.6 3 12.6 C3 10.4 5.2 9.6 10 10.4 C14.6 10 15.6 11.6 15 14 C14 18 11.6 21 8.6 22Z"/>
      <path fill="{3801}" d="M4 12 h3 v1.6 h1 v3 h-2.4 z"/>
      <path fill="{986}" d="M11.5 5.6 L3 6 L1.4 9 L6 9.2 L6.2 12.6 L10 10 L12 13.6 L13.6 10 L17.4 12.4 L17.4 9 L21.8 9 L19.6 6Z"/>
      <path fill="{988}" d="M11.5 6 L5 6.6 L4 8 L8 8.2 L8.4 10 L10.6 9 L12 11 L13 9 L15.6 10 L15.8 8 L19 7.8 L17 6.6Z"/>
      <path stroke="{986}" stroke-width="1.5" d="M11.6 7 C11.6 4 12.4 2 15.4 .6"/>`,
    beads: [[726, 6, 14], [726, 10, 13], [726, 14, 14], [726, 18, 13], [726, 8, 18], [726, 12, 17], [726, 16, 18], [726, 10, 21], [726, 14, 21], [726, 12, 24]].map(([k, x, y]) => [String(k), x, y]),
  },
  {
    id: 'mushroom', name: 'Toadstool', note: 'A red cap in the moss.', size: [30, 31], cloth: 'antique',
    svg: `<path fill="{738}" d="M11 16 H19 C18.6 20 19.6 24 21 28 H9 C10.4 24 11.4 20 11 16Z"/>
      <path fill="{712}" d="M11.4 16 H16 C16 20 16 24 16.6 28 H9.6 C11 24 11.8 20 11.4 16Z"/>
      <path fill="{437}" d="M17.6 16 H19 C18.6 20 19.6 24 21 28 H18.6 C17.8 24 17.4 20 17.6 16Z"/>
      <path fill="{739}" d="M10 18 H20 L21 21 L18.8 20 L17 21.6 L15 20.2 L13 21.6 L11.2 20 L9 21Z"/>
      <path fill="{815}" d="M.5 16 C.5 6 7 .5 15 .5 C23 .5 29.5 6 29.5 16 C29.5 18.6 24 18.6 15 18.6 C6 18.6 .5 18.6 .5 16Z"/>
      <path fill="{321}" d="M1 14.6 C1.4 6 7.4 1 14.6 1 C21.6 1 26.6 6 27 13.4 C24 16 19 16.6 14 16.6 C8 16.6 2 16.6 1 14.6Z"/>
      <path fill="{666}" d="M3 12 C4 6.4 8.4 2.4 14 2.4 C18.6 2.4 21.6 5 22.4 9 C19 12.4 14 13.4 9.6 13.4 C6 13.4 4 13 3 12Z"/>
      <g fill="{Blanc}"><ellipse cx="9.5" cy="7" rx="2.6" ry="2"/><ellipse cx="17.6" cy="4.6" rx="2" ry="1.5"/><ellipse cx="16" cy="11.5" rx="3" ry="2.4"/><ellipse cx="23.8" cy="9.5" rx="1.6" ry="2"/><ellipse cx="5" cy="13" rx="1.5" ry="1.5"/><ellipse cx="24.5" cy="15.4" rx="2" ry="1"/><ellipse cx="10" cy="16" rx="1.6" ry=".8"/></g>
      <g fill="{762}"><path d="M8 8 h4 v1 h-4z M14 13 h5 v1 h-5z M17 5.4 h2.6 v.8 h-2.6z M23 11 h2 v.9 h-2z"/></g>
      <path fill="{3346}" d="M1 31 L2 27.6 L4 29 L5 25 L7 28.4 L9 26 L10.6 28.6 L13 27 L15 29 L17 27 L19.4 28.8 L21.4 25.6 L23 28.6 L25.6 25 L26.6 28.8 L28.6 27.4 L29.4 31Z"/>
      <path fill="{471}" d="M4 31 L5.4 28 L7 30 L9 28.6 L11 30.4 L14 29.4 L18 30.4 L20.6 28.4 L22 30.4 L24.6 28 L26 31Z"/>`,
  },
  {
    id: 'bee', name: 'Bumblebee', note: 'Backstitched wings and feelers.', size: [34, 28], cloth: 'white',
    svg: `<g fill="{3753}"><path d="M15 12 C8 11 4.6 6 8 2.6 C12 .4 17 5 17 12Z"/><path d="M17.4 12 C17 5 21.6 -.4 26 1.6 C30.4 4.6 26 10.6 19 12.4Z"/></g>
      <g fill="{Blanc}"><path d="M14 10 C10 9 7 6 9 4 C11.6 3 14.4 6 15 10Z"/><path d="M19 10 C19.6 6 22.6 2.6 25 3.4 C26.6 5 23.6 8.6 20 10Z"/></g>
      <ellipse cx="17" cy="18.4" rx="12.4" ry="8" fill="{310}"/>
      <clipPath id="b"><ellipse cx="17" cy="18.4" rx="12.4" ry="8"/></clipPath>
      <g clip-path="url(#b)"><path fill="{742}" d="M9 8 h4.4 v22 h-4.4z M17.6 8 h4.4 v22 h-4.4z"/><path fill="{726}" d="M9 8 h4.4 v9.6 h-4.4z M17.6 8 h4.4 v9.6 h-4.4z"/><path fill="{744}" d="M10 11 h2.4 v2.6 h-2.4z M18.6 10 h2.4 v2.6 h-2.4z"/><path fill="{762}" d="M26.4 8 h5 v22 h-5z"/><path fill="{3799}" d="M5 12 h3 v4 h-3z M14 11 h3 v2 h-3z M22.6 11 h3 v2 h-3z"/></g>
      <path fill="{3716}" d="M6 19 h2 v2 h-2z"/>`,
    lines: [['310', 6, 14, 3, 11, 3, 9, 2, 8], ['310', 8, 12, 6, 10, 6, 7, 5, 6], ['931', 15, 10, 12, 7, 11, 7], ['931', 19, 10, 22, 7, 23, 7], ['310', 11, 26, 10, 27], ['310', 17, 26, 16, 27], ['310', 22, 26, 23, 27], ['310', 29, 18, 31, 18]],
    beads: [['Blanc', 7, 16]],
  },
  {
    id: 'cactus', name: 'Pot of Prickles', note: 'Spines are single backstitches.', size: [30, 38], cloth: 'white',
    svg: `<rect x="10" y="7" width="10" height="24" rx="5" fill="{986}"/><rect x="10" y="7" width="6" height="24" rx="3" fill="{988}"/><path fill="{471}" d="M12 10 h1.4 v17 h-1.4z"/>
      <path stroke="{986}" stroke-width="4.4" stroke-linecap="round" d="M20 21 H25 V14"/><path stroke="{988}" stroke-width="2" stroke-linecap="round" d="M20 20.4 H24 V14"/>
      <path stroke="{986}" stroke-width="4" stroke-linecap="round" d="M10 24 H5 V18.6"/><path stroke="{988}" stroke-width="2" stroke-linecap="round" d="M9 23.4 H4.5 V18.6"/>
      <g fill="{3687}"><path d="M15 .8 L17 3 L20 2.6 L18.6 5.4 L20 8 H10 L11.4 5.4 L10 2.6 L13 3Z"/></g><path fill="{3689}" d="M15 3 L16.4 4.6 L18 4.4 L17 7 H13 L12 4.4 L13.6 4.6Z"/><path fill="{726}" d="M14 5.2 h2 v1.8 h-2z"/>
      <circle cx="25" cy="11" r="1.6" fill="{3687}"/><path fill="{3689}" d="M24 10 h1 v1 h-1z"/>
      <path fill="{920}" d="M6 29 H24 V33 H22.6 L21 38 H9 L7.4 33 H6Z"/><path fill="{922}" d="M6 29 H19 V32 H6Z M8.4 33 H15 L14.6 38 H10Z"/><path fill="{3825}" d="M7 29 h4 v1.6 h-4z M10 34 h1.4 v3 h-1.4z"/><path fill="{918}" d="M7.4 32 H22.6 V33.2 H7.4Z"/>`,
    lines: [['3823', 14, 12, 15, 11], ['3823', 17, 15, 18, 14], ['3823', 14, 18, 15, 17], ['3823', 17, 21, 18, 20], ['3823', 14, 24, 15, 23], ['3823', 17, 27, 18, 26], ['3823', 24, 17, 25, 16], ['3823', 5, 22, 6, 21]],
  },
  {
    id: 'hen', name: 'Speckled Hen', note: 'She has opinions about the run.', size: [44, 42], cloth: 'antique',
    svg: `<path fill="{413}" d="M36 15 C39 8 43 6 43.6 9 C44 14 43 20 39 25 L32 24Z"/><path fill="{317}" d="M34 17 C36 11 39 8 40.6 10 C41 15 39.6 20 36 24Z"/>
      <path fill="{413}" d="M8.6 12 C8 5.6 16 4 17.6 10 C18.6 15 23 17 29 16 C35 15 39 17 39.6 22 C40 31 32 37 23 37 C14 37 7.6 31 8 24Z"/>
      <path fill="{414}" d="M9.4 12 C9 7 15 5.6 16.4 10.6 C17.4 16 22 18.6 28 17.6 C33 17 36 18.6 36.4 22.6 C36.6 29.6 30.6 34.6 22.6 34.6 C14.6 34.6 8.6 30 9 24Z"/>
      <path fill="{415}" d="M10 14 C10 10 13 9 14.4 12 C15 17 17 20 20 21 C19 26 16.6 30 13.6 30 C10.6 28 9.4 25 9.6 22Z"/>
      <path fill="{317}" d="M21 21 C27 19 33 20 34.6 24 C34 29 29 31.6 25 31 C21.6 30 20 25 21 21Z"/><path fill="{318}" d="M23 22 C27 21 31 21.6 32.4 24 C31.6 26.6 28 28 25.4 27.6 C23.4 26.6 22.6 24 23 22Z"/>
      <g fill="{Blanc}">${[[12, 16], [14, 20], [11, 21], [13, 25], [16, 27], [17, 31], [21, 33], [26, 33], [16, 23], [19, 28], [31, 32], [35, 28], [25, 23], [29, 23], [27, 26], [30, 28], [23, 29], [37, 14], [40, 12], [37, 19], [27, 18], [33, 18], [12, 29], [38, 25]].map(([x, y]) => `<path d="M${x} ${y}h1v1h-1z"/>`).join('')}</g>
      <path fill="{321}" d="M8.6 8.6 L8 5 L10 6 L11 2.6 L13 5 L15 3 L15.6 6 L17.6 6 L16.6 9 L13 8Z"/><path fill="{321}" d="M8 13 L10.6 12.6 L10.6 17.6 L8.4 17.6Z"/><path fill="{498}" d="M9 16 h1.6 v1.6 h-1.6z"/><path fill="{321}" d="M10 9.6 h4 v3 h-4z"/>
      <path fill="{742}" d="M9 9.6 L5 11.6 L9 13.4Z"/>
      <path fill="{742}" d="M18.4 36.4 h1.8 v4 h2 v1.5 h-6 v-1.5 h2.2z M26 36.4 h1.8 v4 h2 v1.5 h-6 v-1.5 h2.2z"/>
      <path fill="{437}" d="M0 41 h15 v1 h-15z M31 41 h13 v1 h-13z"/><path fill="{471}" d="M1 38 h1 v3 h-1z M4 37 h1 v4 h-1z M7 39 h1 v2 h-1z M36 38 h1 v3 h-1z M39 37 h1 v4 h-1z M42 39 h1 v2 h-1z"/>`,
    beads: [['310', 11, 10]],
  },
  {
    id: 'teacup', name: 'Tea for One', note: 'Steam in one soft strand.', size: [42, 38], cloth: 'white',
    svg: `<ellipse cx="19" cy="33.6" rx="18.6" ry="4" fill="{799}"/><ellipse cx="19" cy="32.8" rx="17" ry="3.2" fill="{Blanc}"/><ellipse cx="19" cy="33" rx="10" ry="1.8" fill="{3753}"/>
      <path stroke="{799}" stroke-width="2.6" d="M32 18 C40 16 41 25 30 27"/>
      <path fill="{Blanc}" d="M4 14 H34 C34 24 29 32 19 32 C9 32 4 24 4 14Z"/><path fill="{3753}" d="M27 14 H34 C34 24 29 32 19 32 C26 28 27.6 21 27 14Z"/>
      <ellipse cx="19" cy="14" rx="15" ry="3.2" fill="{799}"/><ellipse cx="19" cy="14.2" rx="13.4" ry="2.2" fill="{433}"/><path fill="{435}" d="M9 13.6 h8 v1 h-8z"/>
      <path fill="{799}" d="M4.4 18 H33.6 V19 H4.4Z M9.6 28.6 H28.4 V29.6 H9.6Z"/>`,
    fix: ({ cells, at, c }) => {
      const k = { r: '3687', p: '3689', y: '726', g: '988', d: '961' }
      const rose = ['.rrr.', 'rpprr', 'rpyrd', 'rrrdd', '.ddd.']
      for (const x0 of [8, 17, 26]) {
        rose.forEach((l, j) => [...l].forEach((ch, i) => ch !== '.' && (cells[at(x0 + i, 21 + j)] = c(k[ch]))))
        for (const [x, y] of [[-1, 24], [-1, 25], [0, 25], [5, 24], [5, 25], [4, 25]]) cells[at(x0 + x, y)] = c('988')
      }
    },
    lines: [['415', 14, 11, 12, 9, 12, 7, 14, 5, 14, 3, 13, 2], ['415', 19, 10, 17, 8, 17, 6, 19, 4, 19, 1], ['415', 24, 11, 22, 9, 22, 7, 24, 5, 24, 3, 23, 2]],
  },
  {
    id: 'star', name: 'Quilt Star', note: 'All counting, no guessing: eight equal sides.', size: [41, 41], cloth: 'antique', hoop: 'square',
    cells: (put) =>
      kaleido((a, b) => {
        const s = a + b, d = a - b
        if (a === 20) return '336'
        if (a === 19) return b % 2 ? '336' : null
        if (a === 18) return '336'
        if (s <= 3) return '725'
        if (s === 4) return '780'
        if (s <= 8 && b >= 1) return '3687'
        if (b === 0 && a <= 9) return '783'
        if (s <= 11 && d <= 9) return a <= 7 ? '3685' : '3688'
        if (a <= 16 && a >= 8 && b <= (16 - a) * 0.9 + 0.5) return b <= (16 - a) * 0.4 ? '3325' : '312'
        if (d <= 3 && a >= 8 && a <= 15) return s >= 28 ? '988' : d <= 1 ? '471' : '988'
        if (a === 16 && b === 16) return '725'
        return null
      })(41)(put),
  },
  {
    id: 'butterfly', name: 'Monarch', note: 'The same wing, twice.', size: [48, 36], cloth: 'white',
    svg: (() => {
      const wing = `<path fill="{310}" d="M24 16 C20 7 10 0 2.4 1.4 C-1 3 1 11 5 15.6 C8 19 14 20 24 19.4Z"/>
        <path fill="{946}" d="M22.6 16 C19 9 11.6 3.6 5.6 3.6 C3.6 4.6 4.6 10 8 14 C11 17 16 18 22.6 17.4Z"/><path fill="{742}" d="M19 14 C16 10 11 6 7.4 6 C7 8 8.4 11 10.6 13 C13 15 16 15.6 19 15.4Z"/>
        <path stroke="{310}" stroke-width="1.05" d="M22 16.4 C17 11 11 8 5 5.4 M21 17 C15 14.4 10.6 13 6 12.6 M15 11 L11.6 4"/>
        <path fill="{310}" d="M23.6 18.4 C16 18.6 8 20.6 7 26 C6.6 31.6 11 35.6 15.6 35 C20 33.6 23.4 26 24 20Z"/>
        <path fill="{946}" d="M22.4 20 C17 20.4 10 22 9.6 26 C9.4 30 12 33 15 32.6 C18.6 31 22 25 22.4 20Z"/><path fill="{742}" d="M20 21.4 C16.6 22 12.4 23.6 12 26.4 C12 29 13.4 30.6 15 30 C17.6 28.6 19.8 25 20 21.4Z"/>
        <path stroke="{310}" stroke-width="1.05" d="M22 20.6 L10 27.6 M22 21 L15 33 M20.6 21 L11 23.4"/>
        <g fill="{Blanc}"><path d="M2 4h1v1h-1z M3 7h1v1h-1z M4 10h1v1h-1z M6 2h1v1h-1z M9 3h1v1h-1z M8 28h1v1h-1z M9 31h1v1h-1z M12 33h1v1h-1z M8 24h1v1h-1z"/></g>`
      return `${wing}<g transform="translate(48 0) scale(-1 1)">${wing}</g><path fill="{310}" d="M23 11 h2 v18 h-2z M22 14 h4 v8 h-4z"/><path fill="{3799}" d="M23 15 h1 v6 h-1z"/>`
    })(),
    fix: ({ cells, at }) => { for (let y = 0; y < 36; y++) for (let x = 24; x < 48; x++) cells[at(x, y)] = cells[at(47 - x, y)] },
    lines: [['310', 23, 11, 20, 8, 20, 6, 18, 4], ['310', 25, 11, 28, 8, 28, 6, 30, 4]],
  },
  {
    id: 'cardinal', name: 'Winter Cardinal', note: 'One bright thing in the snow.', size: [46, 48], cloth: 'sky',
    svg: `<path stroke="{801}" stroke-width="3" d="M0 38 C12 36 26 37 46 32"/><path stroke="{433}" stroke-width="1.2" d="M0 37.2 C12 35.2 26 36.2 46 31.2"/><path stroke="{801}" stroke-width="1.7" d="M30 36 C35 40 38 44 41 47.6 M9 37 C6 41 5 44 2 47"/>
      <path fill="{Blanc}" d="M0 37 C4 33.6 8 34 11 35 C15 33 17 34.4 19 35 L19 36 C12 35.6 6 36 0 37.4Z M31 34 C35 31 40 31 46 29.6 V31.4 C40 32.6 36 33.6 31 34.8Z"/>
      <path fill="{815}" d="M27 28 L38 42 L40 47 L35.6 47 L23.6 33Z"/><path fill="{498}" d="M26 30 L34 41 L35.6 46 L33 46 L23 33Z"/>
      <path fill="{498}" d="M14 5 L17.4 0 L20 4 L21 7.6 C27 11 32 17 32 25 C32 32 27 36 21.6 36 C14.6 36 11 30 11 23 C11 18 12 14 11 11Z"/>
      <path fill="{321}" d="M14.6 5.6 L17 2 L19 5 L20 9 C25 12 29 18 28.6 25 C28 31 25 34 21 34 C15 34 12 29 12 23 C12 18 13.4 14 12.6 11Z"/>
      <path fill="{666}" d="M15.4 13 C20 13 22 18 21.6 24 C21 29 19 31 17 30.6 C14 28.6 13 25 13.2 21 C13.4 17 14.6 15 15.4 13Z"/><path fill="{3801}" d="M15 18 h2 v5 h1 v4 h-2.4 v-3 h-1z"/>
      <path fill="{815}" d="M22 16 C27 18 31 23 31.6 29 L29 34 C25 31 22 25 22 16Z"/><path fill="{498}" d="M23.6 19 C26.6 21 29 25 29.4 29 C26.6 27 24 23.6 23.6 19Z"/>
      <path fill="{310}" d="M10.6 8.6 L16 7.6 L16.6 12 L14 14.6 L11 14Z"/><path fill="{946}" d="M12.6 8.8 L6.4 11 L12.6 13.2Z"/><path fill="{742}" d="M12 9.2 L8 10.4 L12 10.8Z"/>
      <path fill="{938}" d="M17 35 h1.4 v3 h-1.4z M22 35 h1.4 v3 h-1.4z"/>
      <g fill="{3346}"><path d="M4 31 L1 28 L6 28.6 L5.6 25 L9 29 L11.6 27 L10 32 L6 34Z"/></g><g fill="{321}"><circle cx="5" cy="34.4" r="1.5"/><circle cx="9" cy="34" r="1.5"/></g>
      <g fill="{Blanc}">${[[4, 4], [38, 6], [42, 18], [36, 13], [6, 19], [30, 3], [41, 25], [2, 12], [9, 44], [20, 44], [28, 43], [14, 41]].map(([x, y]) => `<path d="M${x} ${y}h1v1h-1z"/>`).join('')}</g>`,
    beads: [['B5200', 14, 8]],
  },
  {
    id: 'fox', name: 'Sleeping Fox', note: 'Curled up for the afternoon.', size: [50, 34], cloth: 'sage', hoop: 'oval',
    svg: `<path fill="{920}" d="M4 21 C4 9 15 3 27 3 C40 3 49 11 49 21 C49 30 40 34 26 34 C12 34 4 31 4 21Z"/>
      <path fill="{922}" d="M6 20 C7 10 16 4.6 27 4.6 C37 4.6 44.6 10 45 18 C42 13 36 11 30 12 C22 13 20 20 14 22Z"/><path fill="{3825}" d="M14 11 C19 7 26 6 31 7 L30 9 C24 8.6 18 11 14 14Z"/>
      <path fill="{920}" d="M46 16 C51 23 48 32 38 33.4 C28 34.6 20 33 15 29 C22 30 30 29 35 25 C40 22 42 18 46 16Z"/><path fill="{922}" d="M45 19 C48 24 45 30.6 38 31.6 C32 32.4 26 32 21 30.4 C28 30 34 28 38 25 C41 23 43 21 45 19Z"/>
      <path fill="{Blanc}" d="M22 30 C17 28 13 28.6 10 31.4 C14 34 21 34.4 26 33 L23 32Z"/><path fill="{762}" d="M14 32 h8 v1.4 h-8z"/>
      <path fill="{919}" d="M27 9 C31 14 31 22 26 27 L18 31 L14 22 L20 11Z"/>
      <path fill="{920}" d="M3 15 L3.6 3 L10 9.6 C14 8.8 18 9 21 10.2 L27.6 4 L27.6 16 C28 22 23.6 27 16 30 C8 28 2 22 3 15Z"/>
      <path fill="{922}" d="M4 15 L4.8 6.6 L10 11 C14 10 18 10.4 21 11.6 L26.4 7.4 L26.4 16 C26.4 21 22 25 16 28 C9.6 26 3.6 21 4 15Z"/>
      <path fill="{3371}" d="M3.6 3 L7 6.4 L4 7.6Z M27.6 4 L24 7.4 L27.4 8.4Z"/><path fill="{963}" d="M5 8.6 h2 v2.6 h-2z M24 9.6 h2 v2.4 h-2z"/>
      <path fill="{Blanc}" d="M4.4 18 C8 17 12.6 19 15.4 24 C18 19.6 22 18 26.4 18.4 C25 24 20.6 27 16 29.4 C10 27.4 6 24 4.4 18Z"/>
      <path fill="{3371}" d="M14 26 h4 v2 h-1 v1 h-2 v-1 h-1z"/>`,
    lines: [['3371', 7, 19, 8, 20, 10, 20, 11, 19], ['3371', 20, 19, 21, 20, 23, 20, 24, 19]],
  },
  {
    id: 'sampler', name: 'Hearth Sampler', note: 'Rows of old borders, the way everyone used to learn.', size: [61, 53], cloth: 'oatmeal', hoop: 'square',
    cells: (put) => {
      const rows = {
        zig: ['..x...', '.x.x..', 'x...x.', '.....x'],
        tree: ['....x....', '...xxx...', '..xxxxx..', '....x....', '...xxx...', '..xxxxx..', '.xxxxxxx.', 'xxxxxxxxx', '....o....', '....o....'],
        hearts: ['.xx.xx....', 'xxxxxxx...', 'xxxxxxx.o.', '.xxxxx.ooo', '..xxx...o.', '...x......'],
        house: ['.......xxx...........', '......xxxxx..........', '.....xxxxxxxxxxxxxx..', '....xxxxxxxxxxxxxxxx.', '...xxxxxxxxxxxxxxxxxx', '....wwwwwwwwwwwwwwww.', '....wwggwwggwwggwwww.', '....wwggwwggwwggwwww.', '....wwwwwwwwwwwwwwww.', '....wwggwwddwwwggwww.', '....wwggwwddwwwggwww.', '....wwwwwwddwwwwwwww.', '....wwwwwwddwwwwwwww.'],
        snow: ['x..x..x', '.x.x.x.', '..xxx..', 'xxxoxxx', '..xxx..', '.x.x.x.', 'x..x..x'],
      }
      const W = 61, H = 53, g = Array(W * H).fill(null)
      const set = (x, y, k) => { if (k && x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = k }
      const band = (name, y, map, step, from = 3, to = W - 3) => { const r = rows[name]; for (let x = from; x + (name === 'zig' ? 0 : r[0].length) <= to; x += step) r.forEach((l, j) => [...l].forEach((c, i) => x + i < to && set(x + i, y + j, map[c]))) }
      for (let x = 0; x < W; x++) { for (const y of [0, H - 1]) set(x, y, '930'); if (x % 2 === 0) for (const y of [1, H - 2]) set(x, y, '930') }
      for (let y = 0; y < H; y++) { for (const x of [0, W - 1]) set(x, y, '930'); if (y % 2 === 0) for (const x of [1, W - 2]) set(x, y, '930') }
      band('snow', 4, { x: '931', o: '321' }, 8, 3)
      for (let x = 3; x < W - 3; x++) set(x, 13, x % 4 < 2 ? '321' : '783')
      band('zig', 15, { x: '3346' }, 6, 3)
      band('tree', 21, { x: '3346', o: '801' }, 10, 3, 23); band('tree', 21, { x: '3346', o: '801' }, 10, 39, 59)
      const h = { x: '498', w: '739', g: '783', d: '801' }
      rows.house.forEach((l, j) => [...l].forEach((c, i) => set(20 + i, 19 + j, h[c])))
      for (let x = 3; x < W - 3; x++) { set(x, 32, '3346'); if (x % 3) set(x, 33, '469') }
      band('hearts', 36, { x: '321', o: '783' }, 11, 4)
      for (let x = 3; x < W - 3; x++) { const m = x % 6; set(x, 44 + (m < 3 ? m : 6 - m), '930'); if (m === 0) set(x, 47, '783'); if (m === 3) set(x, 44, '783') }
      for (let x = 3; x < W - 3; x++) set(x, 49, x % 4 < 2 ? '3346' : '321')
      return g.map(put)
    },
  },
  {
    id: 'wreath', name: 'Meadow Wreath', note: 'Beaded berries, and room in the middle.', size: [59, 59], cloth: 'white',
    svg: `<circle cx="29.5" cy="29.5" r="20.5" stroke="{3346}" stroke-width="1.1"/>
      ${ring(24, (a, i) => `<g transform="rotate(${a} 29.5 29.5) translate(29.5 ${i % 2 ? 9 : 9})"><path fill="{${['988', '3347', '986', '471'][i % 4]}}" d="M0 0 C${i % 2 ? '-3 -2 -4 -5 -2 -8' : '3 2 4 5 2.4 7.6'} C${i % 2 ? '1 -6 1.6 -3 0 0' : '-.8 6 -1.6 3 0 0'}Z"/></g>`)}
      ${ring(4, (a, i) => `<g transform="translate(${29.5 + 20.5 * Math.sin((a + 45) * Math.PI / 180)} ${29.5 - 20.5 * Math.cos((a + 45) * Math.PI / 180)})">${ring(8, (b) => `<ellipse transform="rotate(${b})" cx="0" cy="-4.4" rx="1.9" ry="3.4" fill="{${b % 90 ? '3687' : '3688'}}"/>`)}${ring(4, (b) => `<ellipse transform="rotate(${b})" cx="0" cy="-3.4" rx="1" ry="2" fill="{3689}"/>`)}<circle r="2.2" fill="{783}"/><circle cx="-.5" cy="-.5" r="1.2" fill="{726}"/></g>`)}
      ${ring(4, (a) => { const x = Math.round(29.5 + 20.5 * Math.sin(a * Math.PI / 180)) , y = Math.round(29.5 - 20.5 * Math.cos(a * Math.PI / 180)); return `<g transform="translate(${x} ${y})">${ring(5, (b) => `<circle cx="${2.6 * Math.sin(b * Math.PI / 180)}" cy="${-2.6 * Math.cos(b * Math.PI / 180)}" r="1.8" fill="{${b % 144 ? '799' : '809'}}"/>`)}<circle r="1.2" fill="{743}"/></g>` })}
      ${ring(8, (a) => `<g transform="translate(${29.5 + 20.5 * Math.sin((a + 22.5) * Math.PI / 180)} ${29.5 - 20.5 * Math.cos((a + 22.5) * Math.PI / 180)})"><circle r="2" fill="{3823}"/><circle r=".8" fill="{742}"/></g>`)}`,
    beads: [[29, 15], [15, 29], [43, 29], [29, 43], [20, 18], [38, 18], [20, 40], [38, 40], [29, 3], [29, 55], [3, 29], [55, 29]].map(([x, y]) => ['321', x, y]),
  },
  {
    id: 'owl', name: 'Night Owl', note: 'Dark cloth. Good light helps.', size: [44, 54], cloth: 'navy', hoop: 'oval',
    svg: `<path stroke="{801}" stroke-width="3.4" d="M0 48 C12 46 30 47 44 44"/><path stroke="{434}" stroke-width="1.2" d="M0 47 C12 45 30 46 44 43"/>
      <circle cx="36" cy="8" r="6.4" fill="{3823}"/><circle cx="33.6" cy="6.6" r="5.8" fill="{744}"/><path fill="{743}" d="M31 4 h2 v2 h-2z M36 9 h3 v2 h-3z M33 11 h2 v1 h-2z"/>
      <path fill="{433}" d="M6 12 L8.6 4 L14 9 C17 8 21 8 24 9 L29.4 4 L32 12 C35 18 34.6 24 34 31 C33 40 28 47 19 47 C10 47 5 40 4 31 C3.4 24 3 18 6 12Z"/>
      <path fill="{435}" d="M8 13 L9.6 7 L14 11 C17 10 21 10 24 11 L28.4 7 L30 13 C32 17 32 22 31.6 26 L6.4 26 C6 22 6 17 8 13Z"/>
      <path fill="{738}" d="M10 27 C15 24.6 23 24.6 28 27 C29 36 26 44 19 44.6 C12 44 9 36 10 27Z"/>
      <g fill="{436}">${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].slice(r > 2 ? 1 : 0, r > 2 ? 4 : 5).map((c) => `<path d="M${11 + c * 3.6} ${29 + r * 4} h2 v1 h1 v1.1 h-1 v1 h-2 v-1 h-1 v-1.1 h1z"/>`).join('')).join('')}</g>
      <path fill="{898}" d="M4.4 24 C8 27 10 34 9.6 41 C6 38 4 32 4.4 24Z M33.6 24 C30 27 28 34 28.4 41 C32 38 34 32 33.6 24Z"/>
      <circle cx="12.6" cy="18" r="6.4" fill="{739}"/><circle cx="25.4" cy="18" r="6.4" fill="{739}"/><circle cx="12.6" cy="18" r="4.4" fill="{742}"/><circle cx="25.4" cy="18" r="4.4" fill="{742}"/><circle cx="12.8" cy="18" r="2.7" fill="{310}"/><circle cx="25.2" cy="18" r="2.7" fill="{310}"/>
      <path fill="{782}" d="M17 20 H21 L19 25Z"/><path fill="{742}" d="M12.6 45 h4 v2.6 h-4z M21.4 45 h4 v2.6 h-4z"/>
      <path stroke="{898}" stroke-width="1.5" d="M7 12 L18 15.4 M31 12 L20 15.4"/>`,
    beads: [['B5200', 11, 16], ['B5200', 24, 16], ['3823', 3, 5], ['3823', 40, 22], ['3823', 2, 18], ['3823', 22, 2], ['3823', 41, 35], ['3823', 10, 1]],
  },
  {
    id: 'lighthouse', name: 'Harbor Light', note: 'A Lake Michigan evening. Blended needles in the sky.', size: [48, 64], cloth: 'white', hoop: 'square',
    svg: `<path fill="{3747}" d="M0 0H48V10H0Z"/><path fill="{3747+3689}" d="M0 8 H48 V16H0Z"/><path fill="{3689}" d="M0 15 H48 V22H0Z"/><path fill="{3689+3825}" d="M0 21 H48 V28H0Z"/><path fill="{3825}" d="M0 27 H48 V33H0Z"/><path fill="{3825+745}" d="M0 32 H48 V38H0Z"/><path fill="{745}" d="M0 37 H48 V43H0Z"/>
      <path fill="{3823}" d="M4 7 h12 v1 h3 v1.2 h-18 v-1.2 h3z M32 13 h9 v1 h4 v1.1 h-16 v-1.1 h3z M2 23 h9 v1 h3 v1.1 h-14 v-1.1z"/>
      <circle cx="10" cy="41" r="5" fill="{742}"/><circle cx="10" cy="41" r="3.4" fill="{726}"/>
      <path fill="{931}" d="M0 42H48V64H0Z"/><path fill="{932}" d="M0 42 H48 V46H0Z"/><g fill="{745}"><path d="M5 43h10v1h-10z M7 45h7v1h-7z M4 47h5v1h-5z M11 48h5v1h-5z M8 50h4v1h-4z"/></g><g fill="{3752}"><path d="M20 47h6v1h-6z M0 51h5v1h-5z M13 53h7v1h-7z M3 56h8v1h-8z M18 44h5v1h-5z"/></g><g fill="{930}"><path d="M1 49h3v1h-3z M14 50h6v1h-6z M4 54h7v1h-7z M12 57h8v1h-8z M0 59h9v1h-9z M10 61h8v1h-8z"/></g>
      <path fill="{413}" d="M16 64 C17 58 22 54 27 53 L48 52 V64Z"/><path fill="{317}" d="M19 62 C21 57 25 55 29 54 L36 55 L33 59 L27 60Z M38 55 h8 v3 h-8z"/><path fill="{414}" d="M23 57 h4 v1.4 h-4z M40 55.6 h4 v1.2 h-4z M30 55 h3 v1 h-3z"/>
      <path fill="{Blanc}" d="M29 24 H39 L41.6 53 H26.4Z"/><path fill="{415}" d="M36.4 24 H39 L41.6 53 H37.6Z"/>
      <path fill="{321}" d="M28.6 29 H39.4 L40 35.4 H28Z M27.4 41.6 H40.6 L41.2 48 H26.8Z"/><path fill="{498}" d="M36.8 29 H39.4 L40 35.4 H37Z M37.2 41.6 H40.6 L41.2 48 H37.5Z"/>
      <path fill="{3799}" d="M27 22 H41 V24H27Z M29.6 12.6 H38.4 L36 9 H32Z M33.4 7 h1.3 v2.4 h-1.3z"/><path fill="{726}" d="M30 13 H38 V22 H30Z"/><path fill="{3823}" d="M32 14.6 H36 V20.4 H32Z"/><path fill="{3799}" d="M30 13 h1 v9 h-1z M37 13 h1 v9 h-1z M27 20 h1 v3 h-1z M40 20 h1 v3 h-1z M33 38 h2 v2.4 h-2z M33 50 h3 v4 h-3z M33 31 h2 v2 h-2z"/>
      <path fill="{745}" d="M29 15 L18 12 V17 L29 18Z"/>`,
    lines: [['3799', 2, 14, 4, 12, 6, 14, 8, 12, 10, 14], ['3799', 18, 31, 20, 29, 21, 30, 22, 29, 24, 31]],
  },
  {
    id: 'mountains', name: 'Moonrise', note: 'Full coverage, seven blends. The long, lovely one.', size: [60, 60], cloth: 'white', hoop: 'square',
    svg: `<path fill="{823}" d="M0 0H60V8H0Z"/><path fill="{823+312}" d="M0 7 H60V13H0Z"/><path fill="{312}" d="M0 12 H60V18H0Z"/><path fill="{312+322}" d="M0 17 H60V22H0Z"/><path fill="{322}" d="M0 21H60V26H0Z"/><path fill="{322+3755}" d="M0 25 H60 V30H0Z"/><path fill="{3755}" d="M0 29H60V33H0Z"/><path fill="{3755+3325}" d="M0 32H60V37H0Z"/><path fill="{3325}" d="M0 36H60V42H0Z"/>
      <circle cx="41" cy="14" r="8" fill="{744+3823}"/><circle cx="41" cy="14" r="6.6" fill="{3823}"/><path fill="{744}" d="M37 11 h3 v2 h-3z M43 15 h3 v3 h-3z M39 18 h2 v1.4 h-2z M42 9 h2 v1.4 h-2z"/>
      <g fill="{3823}"><path d="M6 4h1v1h-1z M14 9h1v1h-1z M22 3h1v1h-1z M10 15h1v1h-1z M27 11h1v1h-1z M54 4h1v1h-1z M3 21h1v1h-1z M19 18h1v1h-1z M56 19h1v1h-1z M31 5h1v1h-1z"/></g>
      <path fill="{931}" d="M0 38 L9 27 L14 32 L23 20 L32 32 L38 27 L47 34 L53 29 L60 35 V46H0Z"/><path fill="{3753}" d="M23 20 L28.6 27.4 L26 28 L24 26 L22 29 L20 26.6 L18.6 27Z M9 27 L12 30 L9.6 31 L8 30 L6.4 31Z M53 29 L56 31.6 L53 32.6 L51 31.6Z M38 27 L41 29.4 L38 30.4 L36 29.4Z"/><path fill="{930}" d="M23 28 L30 40 L22 40 L20 34Z M9 32 L15 40 L8 40Z M53 33 L58 41 L52 41Z"/>
      <path fill="{501}" d="M0 42 C10 37 18 41 28 41 C38 41 46 36 60 40 V52 H0Z"/><path fill="{500}" d="M0 46 L2 40 L4 46 L6 38 L8.4 46 L11 41 L13 47 H0Z M60 45 L58 38 L55.6 45 L53 36 L50 45 L48 40 L46 47 H60Z M16 47 L18 42 L20 47Z M42 47 L44 42 L46 47Z"/>
      <path fill="{3755}" d="M0 48 C16 45 40 45 60 48 V60 H0Z"/><path fill="{322}" d="M0 52 h20 v1 h-20z M26 50 h10 v1 h-10z M4 55 h18 v1 h-18z M30 57 h22 v1 h-22z M50 52 h10 v1 h-10z M0 58 h12 v1 h-12z"/><path fill="{3823}" d="M38 49 h7 v1 h-7z M36 51 h9 v1 h-9z M39 53 h5 v1 h-5z M37 55 h8 v1 h-8z M40 57 h3 v1 h-3z"/><path fill="{501}" d="M0 47 C16 45 40 45 60 47 V48.6 C40 46.6 16 46.6 0 48.6Z"/>
      <path fill="{938}" d="M0 60 V55 C5 54 10 56 14 60Z M60 60 V54 C55 54 50 57 47 60Z"/>`,
  },

  // --- Second set. `need`: pieces finished before it opens (the first set counts up by itself). ---
  {
    id: 'ladybug', name: 'Ladybug', note: 'Small, round and quick.', size: [25, 24], cloth: 'white', need: 0,
    svg: `<ellipse cx="12.5" cy="14" rx="10.6" ry="9.4" fill="{815}"/><ellipse cx="12" cy="13.6" rx="9.6" ry="8.4" fill="{321}"/><path fill="{666}" d="M4 13 C4 8.6 7 6.6 11 6.4 V15 H4.4Z M14 6.6 C17 7 19 9 20 12 H14Z"/><path fill="{3801}" d="M5.4 10.4 h2 v-1.6 h2 v1.6 h-1 v2 h-3z"/>
      <path fill="{310}" d="M6 7.6 C7 3 18 3 19 7.6 C15 6.2 10 6.2 6 7.6Z"/><path fill="{310}" d="M12 6 h1.2 v17.6 h-1.2z"/><path fill="{3799}" d="M10 4.6 h4 v1 h-4z"/>
      <g fill="{310}"><circle cx="7.6" cy="13" r="1.9"/><circle cx="17.6" cy="13" r="1.9"/><circle cx="8.8" cy="18.6" r="1.7"/><circle cx="16.4" cy="18.6" r="1.7"/></g><path fill="{Blanc}" d="M8 5h1v1h-1z M16 5h1v1h-1z"/>`,
    lines: [['310', 10, 4, 9, 2, 7, 1], ['310', 15, 4, 16, 2, 18, 1], ['310', 2, 12, 0, 10], ['310', 2, 16, 0, 17], ['310', 4, 20, 2, 22], ['310', 23, 12, 25, 10], ['310', 23, 16, 25, 17], ['310', 21, 20, 23, 22]],
  },
  {
    id: 'cat', name: 'Window Cat', note: 'He has seen a bird.', size: [30, 38], cloth: 'antique', need: 0,
    svg: `<path fill="{3799}" d="M8 14 L7.4 3 L12 7 H18 L22.6 3 L22 14 C25 18 26 24 25.4 30 C25 35 22 37 15 37 C8 37 5 35 4.6 30 C4 24 5 18 8 14Z"/>
      <path fill="{310}" d="M20 8 L22.6 3 L22 14 C25 18 26 24 25.4 30 C25 35 22 37 17 37 C22 32 22 20 19 14Z"/><path fill="{413}" d="M9 16 C7 20 6.4 26 7 31 L9 33 C8.4 27 9 21 11 17Z"/>
      <path fill="{3799}" stroke="{310}" stroke-width="0" d="M24 34 C29 34 30 28 27 25 L28.4 24 C31.6 28 30.6 36.4 23 37Z"/><path fill="{3716}" d="M9 5.6 h1 v1 h1 v1.6 h-2z M20 5.6 h1 v2.6 h-2 v-1.6 h1z"/>
      <path fill="{471}" d="M10 10 h3 v2.6 h-3z M17 10 h3 v2.6 h-3z"/><path fill="{744}" d="M10 10 h1 v1 h-1z M17 10 h1 v1 h-1z"/><path fill="{310}" d="M11 10 h1 v2.6 h-1z M18 10 h1 v2.6 h-1z"/><path fill="{3716}" d="M14 13 h2 v1 h-2z"/>
      <path fill="{321}" d="M9 16 C12 18 18 18 21 16 V18 C18 20 12 20 9 18Z"/><path fill="{Blanc}" d="M10 35 h4 v2 h-4z M16 35 h4 v2 h-4z"/>`,
    lines: [['415', 13, 14, 7, 13], ['415', 13, 15, 7, 16], ['415', 17, 14, 23, 13], ['415', 17, 15, 23, 16], ['310', 14, 14, 13, 15], ['310', 16, 14, 17, 15]],
    beads: [['783', 15, 19]],
  },
  {
    id: 'honey', name: 'Honey Jar', note: 'Gold on gold on gold.', size: [30, 34], cloth: 'white', need: 1,
    svg: `<path fill="{783}" d="M4 11 C4 9 6 8 8 8 H22 C24 8 26 9 26 11 V30 C26 32.6 24.6 33.6 22 33.6 H8 C5.4 33.6 4 32.6 4 30Z"/><path fill="{725}" d="M5 13 H21 V32 H8 C6 32 5 31 5 29Z"/><path fill="{727}" d="M6 13 h2.4 v15 h-2.4z"/><path fill="{780}" d="M23.6 12 H26 V30 C26 32.6 24.6 33.6 22 33.6 H8 C7 33.6 6 33.2 5.4 32.6 H20 C23 32.6 23.6 31 23.6 29Z"/>
      <path fill="{762}" d="M4 10 C4 8.6 6 8 8 8 H22 C24 8 26 8.6 26 10 V12 H4Z"/><path fill="{321}" d="M5 3 H25 L27.4 7.6 H2.6Z"/><path fill="{Blanc}" d="M8 3h2v1.6h-2z M13 3h2v1.6h-2z M18 3h2v1.6h-2z M23 3h2v1.6h-2z M5 5h2v1.6h-2z M10 5h3v1.6h-3z M15 5h3v1.6h-3z M21 5h2v1.6h-2z"/><path fill="{498}" d="M2.6 7 H27.4 V8.2 H2.6Z M9 2 h12 v1.2 h-12z"/>
      <path fill="{3823}" d="M8 17 H22 V27 H8Z"/><path fill="{742}" d="M12.6 18.4 h4.8 l2.2 3.4 l-2.2 3.6 h-4.8 l-2.2 -3.6z"/><path fill="{310}" d="M13 19.4 h4 v1 h-4z M12 21.4 h6 v1 h-6z M13 23.4 h4 v1 h-4z"/>`,
    lines: [['801', 8, 17, 22, 17, 22, 27, 8, 27, 8, 17]],
  },
  {
    id: 'yarn', name: 'Yarn Basket', note: 'Three skeins past the plan, as usual.', size: [46, 38], cloth: 'oatmeal', need: 1,
    svg: `<path stroke="{436}" stroke-width="1.6" d="M37 2 L22 22 M42 6 L26 24"/><circle cx="36.6" cy="2.2" r="1.7" fill="{3687}"/><circle cx="42" cy="5.8" r="1.7" fill="{3687}"/>
      <circle cx="13" cy="15" r="9" fill="{312}"/><circle cx="12.4" cy="14.4" r="7.6" fill="{334}"/><path stroke="{3325}" stroke-width="1.05" d="M6 12 C10 7 16 7 20 11 M5.6 16 C10 10 17 10.6 21 15 M7 19 C11 14 17 14 20.6 19"/>
      <circle cx="33" cy="16" r="9" fill="{3346}"/><circle cx="32.4" cy="15.4" r="7.6" fill="{3347}"/><path stroke="{472}" stroke-width="1.05" d="M28 9 C27 14 29 20 33 23 M32 7.6 C30.6 13 33 19 37.4 21 M36 8.4 C35.4 12 37 16 40 18"/>
      <circle cx="23" cy="18" r="8.4" fill="{3685}"/><circle cx="22.4" cy="17.4" r="7" fill="{3687}"/><path stroke="{3689}" stroke-width="1.05" d="M16.4 15 C20 11 25 11 28.6 14 M16 19 C20 14 26 14 30 18 M18 22 C22 18 26 18 29 21.6"/>
      <path fill="{433}" d="M3 22 H43 L40 37 H6Z"/>${[0, 1, 2, 3, 4].map((r) => `<path fill="{435}" d="${Array.from({ length: 11 }, (_, c) => `M${4 + c * 4 - (r % 2) * 2} ${24.4 + r * 2.6}h2.4v1.5h-2.4z`).join('')}"/>`).join('')}<path fill="{801}" d="M2 21 H44 V23.4 H2Z"/><path fill="{437}" d="${Array.from({ length: 10 }, (_, c) => `M${3 + c * 4} 21h2v1.1h-2z`).join('')}"/>`,
    fix: ({ cells, w, h, at, c }) => { for (let y = 24; y < h; y++) for (let x = 0; x < w; x++) if (cells[at(x, y)] === c('435') && (x < 3 + (y - 22) * 0.2 || x > 42 - (y - 22) * 0.2)) cells[at(x, y)] = -1 },
    lines: [['3687', 40, 37, 43, 37, 44, 36, 44, 34, 46, 32]],
  },
  {
    id: 'sunflower', name: 'Sunflower', note: 'Work out from the middle.', size: [43, 43], cloth: 'sky', need: 2,
    svg: `${ring(16, (a) => `<ellipse transform="rotate(${a + 11} 21.5 21.5)" cx="21.5" cy="6.6" rx="3.3" ry="6.6" fill="{782}"/>`)}${ring(16, (a) => `<ellipse transform="rotate(${a} 21.5 21.5)" cx="21.5" cy="7" rx="2.8" ry="6.8" fill="{725}"/><ellipse transform="rotate(${a} 21.5 21.5)" cx="21" cy="5" rx="1" ry="3.6" fill="{727}"/>`)}
      <circle cx="21.5" cy="21.5" r="9.6" fill="{938}"/><circle cx="21.5" cy="21.5" r="8" fill="{433}"/><circle cx="21.5" cy="21.5" r="4.6" fill="{801}"/><circle cx="21.5" cy="21.5" r="2.2" fill="{469}"/>`,
    fix: ({ cells, at, c }) => { for (let y = 12; y < 31; y++) for (let x = 12; x < 31; x++) { const r = Math.hypot(x - 21, y - 21); if (r > 4.6 && r < 8 && (x * 2 + y) % 5 === 0) cells[at(x, y)] = c('435'); if (r > 2 && r < 4.6 && (x + y) % 3 === 0) cells[at(x, y)] = c('938') } },
  },
  {
    id: 'trillium', name: 'Trillium', note: 'The first white thing in the woods after the snow.', size: [43, 42], cloth: 'sage', need: 3,
    svg: `${ring(3, (a) => `<g transform="rotate(${a} 21.5 20)"><path fill="{895}" d="M21.5 21 C11 27 10 36 21.5 42 C33 36 32 27 21.5 21Z"/><path fill="{3346}" d="M21.5 23 C13 28 12.6 35 21.5 40 C30.4 35 30 28 21.5 23Z"/><path fill="{3347}" d="M17 27 C15 31 16 35 20 38 L20.6 25Z"/></g>`)}
      ${ring(3, (a) => `<g transform="rotate(${a} 21.5 20)"><path fill="{415}" d="M21.5 21 C12.6 15 12 6 21.5 1 C31 6 30.4 15 21.5 21Z"/><path fill="{Blanc}" d="M21.5 20 C13.8 14.6 13.4 7 21.5 2 C29.6 7 29.2 14.6 21.5 20Z"/><path stroke="{762}" stroke-width="1.1" d="M21.5 19 V6 M21.5 16 L17.6 10 M21.5 16 L25.4 10"/></g>`)}
      <circle cx="21.5" cy="20" r="3.4" fill="{726}"/><circle cx="21.5" cy="20" r="1.6" fill="{783}"/>`,
    beads: [['783', 19, 18], ['783', 23, 18], ['783', 21, 22]],
  },
  {
    id: 'hummingbird', name: 'Hummingbird', note: 'Holding still for once.', size: [52, 46], cloth: 'white', need: 4,
    svg: `<path fill="{501}" d="M27 17 C30 8 38 2 50 .6 C49 9 43 17 32 22Z"/><path fill="{502}" d="M29 17 C32 10 38 5 47 3 C45 9 40 15 32 19.6Z"/><path stroke="{500}" stroke-width="1.05" d="M31 18 L45 6 M33 19.6 L45.6 10 M30 15 L40 4.6"/>
      <path fill="{500}" d="M34 29 L49 42 L44 42.4 L42 45.4 L31 32Z"/><path fill="{502}" d="M35 31 L45 40 L42.6 41 L33 33Z"/>
      <path fill="{986}" d="M14 13 C17 9 22 10 24 14 C28 15 34 20 37 28 C37.6 31 36 33.6 33 33.6 C25 34 17 28 16 20 C14 18 13 15 14 13Z"/><path fill="{988}" d="M16 12.6 C19 10.4 22 12 23 15 C28 17 32 22 34 28 C28 24 22 21 18 16Z"/><path fill="{471}" d="M18 12.6 h3 v1.2 h1.4 v2 h-2.4 l-2 -1.6z M25 18.6 h3 l2 2.4 h-2.6z"/>
      <path fill="{498}" d="M15 17 C19 18 22 20 22.6 24 C19 25 16.4 22 15 17Z"/><path fill="{666}" d="M16 18 C19 19 21 20.6 21.4 23 C19 23 17 21 16 18Z"/><path fill="{762}" d="M22.6 23.6 C27 25 32 29 34 33.2 C27 33.8 20 29.6 18.6 24.6Z"/>
      <path fill="{310}" d="M1 17.4 L14.6 13.4 V15 L1 18.4Z"/><path fill="{310}" d="M17 14 h2 v1.6 h-2z"/>
      <path stroke="{3346}" stroke-width="1.5" d="M1.4 46 C4 38 3 30 4 24"/><path fill="{3347}" d="M3 40 C8 36 12 36 14 38 C11 42 7 43 3 42Z"/><g><path fill="{3685}" d="M0 14 L6 17 L6.6 25 L3 27 L0 25Z"/><path fill="{3687}" d="M0 15.4 L4.8 18 L5 24 L3 25.4 L0 23.6Z"/><path fill="{3689}" d="M0 17 h2 v5 h-2z"/></g><path fill="{3687}" d="M5 30 L10 31 L9 35 L5 34Z"/><path fill="{3689}" d="M6 31 h2 v2 h-2z"/>`,
    beads: [['B5200', 17, 14]],
  },
  {
    id: 'snowflake', name: 'Northern Star', note: 'Two colors, all counting.', size: [47, 47], cloth: 'navy', hoop: 'square', need: 5,
    cells: (put) =>
      kaleido((a, b) => {
        const s = a + b, d = a - b
        if (a === 23 || a === 21) return a === 23 ? 'B5200' : b % 3 === 0 ? '3325' : null
        if (a === 22) return null
        if (s <= 2) return '3325'
        if (b === 0 && a <= 19) return 'B5200'
        if (s === 5 || s === 6 && b >= 2) return 'B5200'
        if (b >= 1 && b <= 3 && (a - b === 7 || a - b === 11)) return 'B5200'
        if (b >= 1 && b <= 2 && a - b === 15) return 'B5200'
        if (b === 1 && a >= 8 && a <= 16) return '3325'
        if (d === 0 && a >= 4 && a <= 16) return 'B5200'
        if (d === 1 && a >= 10 && a <= 15) return '3325'
        if (a === 13 && b >= 8) return 'B5200'
        if (a === 16 && b >= 11 && b <= 16) return 'B5200'
        if (a === 9 && b >= 6) return '3325'
        if (Math.abs(a - 18) + Math.abs(b - 7) <= 1) return Math.abs(a - 18) + Math.abs(b - 7) === 0 ? '3325' : 'B5200'
        return null
      })(47)(put),
  },
  {
    id: 'lunamoth', name: 'Luna Moth', note: 'Pale green on black. Stitch it by a lamp.', size: [60, 56], cloth: 'black', need: 6,
    svg: (() => {
      const wing = `<path fill="{3687}" d="M30 13 C22 5 10 2 .6 4.6 L1 7 C10 5 21 8 29 16Z"/><path fill="{966}" d="M29.4 14.6 C21 7.4 10 4.6 1.6 6.6 C3 15 9 23 17 25 C22 26 27 24 30 21Z"/><path fill="{955}" d="M28 16 C21 10 12 7.4 5 8 C8 14 13 19 19 20 C23 21 27 20 29 18.6Z"/>
        <path fill="{966}" d="M29.6 20 C22 22 14 25 13 31 C12.6 36 16 38 18.6 41 C20.4 45 17 50 12 53.4 L14 56 C21 53 25 47 24.6 41 C24.4 36 28 32 30 28Z"/><path fill="{955}" d="M28 22 C22 24 16.6 27 16 31 C16 34.6 19 36 21 38 C22 34 26 31 28.6 26Z"/>
        <path stroke="{913}" stroke-width="1.05" d="M27 17 L6 9 M27 18.6 L12 20 M27 23 L17 34 M20.4 39 C22 44 20 49 15 53"/>
        <circle cx="15" cy="13.6" r="2.7" fill="{3687}"/><circle cx="15" cy="13.6" r="1.6" fill="{744}"/><circle cx="20" cy="30" r="2.5" fill="{3687}"/><circle cx="20" cy="30" r="1.4" fill="{744}"/>`
      return `${wing}<g transform="translate(60 0) scale(-1 1)">${wing}</g><path fill="{Blanc}" d="M28 13 h4 v13 l-1 3 h-2 l-1 -3z"/><path fill="{762}" d="M30.6 13 h1.4 v13 l-1 3 h-.6z"/>`
    })(),
    fix: ({ cells, at }) => { for (let y = 0; y < 56; y++) for (let x = 30; x < 60; x++) cells[at(x, y)] = cells[at(59 - x, y)] },
    lines: [['744', 29, 13, 27, 10, 25, 9, 23, 9], ['744', 31, 13, 33, 10, 35, 9, 37, 9], ['744', 27, 10, 27, 8], ['744', 33, 10, 33, 8], ['744', 25, 9, 24, 7], ['744', 35, 9, 36, 7]],
  },
  {
    id: 'balloon', name: 'Up and Away', note: 'Stripes, clouds, and nowhere to be.', size: [44, 58], cloth: 'sky', hoop: 'oval', need: 7,
    svg: `<clipPath id="ub"><path d="M22 1 C35 1 42 10 42 20 C42 30 32 38 27.4 43 H16.6 C12 38 2 30 2 20 C2 10 9 1 22 1Z"/></clipPath><g clip-path="url(#ub)"><path fill="{321}" d="M0 0H44V44H0Z"/><path fill="{742}" d="M22 0 C10 6 7 14 7 21 C7 30 14 38 18 44 H13 C6 38 0 30 0 20 V0Z"/><path fill="{321}" d="M10 0 C4 8 2 14 2 20 C2 30 10 38 14 44 H0 V0Z"/>
      <path fill="{3823}" d="M22 0 C16 8 14 14 14 21 C14 30 18 38 20 44 H24 C26 38 30 30 30 21 C30 14 28 8 22 0Z"/><path fill="{334}" d="M22 0 C19.6 8 19 14 19 21 C19 30 20.6 38 21 44 H23 C23.4 38 25 30 25 21 C25 14 24.4 8 22 0Z"/><path fill="{742}" d="M22 0 C34 6 37 14 37 21 C37 30 30 38 26 44 H31 C38 38 44 30 44 20 V0Z"/><path fill="{498}" d="M35 4 C40 10 42 14 42 20 C42 30 34 38 30 44 H44 V0Z"/><path fill="{740}" d="M31 5 C35 11 36 16 35.6 22 C35 30 30 38 27 44 H29.6 C36 36 39 29 39 20 C38.6 13 36 8 31 5Z"/></g>
      <path fill="{433}" d="M17 49 H27 V56 C27 57.4 26 58 24.6 58 H19.4 C18 58 17 57.4 17 56Z"/><path fill="{435}" d="M18 51h2v1.4h-2z M22 51h2v1.4h-2z M20 53.4h2v1.4h-2z M24 53.4h2v1.4h-2z M18 55.6h2v1.4h-2z M22 55.6h2v1.4h-2z"/><path fill="{801}" d="M16 48.4 H28 V50 H16Z"/>
      <g fill="{Blanc}"><path d="M0 47 h2 v-1.4 h3 v-1.4 h4 v1.4 h3 v1.4 h2 v2 H0z M32 52 h2 v-1.4 h3 v-1.4 h4 v1.4 h3 v3.4 H32z"/></g><path fill="{3753}" d="M1 48 h12 v1.1 h-12z M33 53 h11 v1.1 h-11z"/>`,
    lines: [['801', 17, 43, 17, 48], ['801', 27, 43, 27, 48], ['801', 20, 43, 20, 48], ['801', 24, 43, 24, 48], ['3799', 36, 47, 37, 46, 38, 47, 39, 46, 40, 47], ['3799', 4, 41, 5, 40, 6, 41, 7, 40, 8, 41]],
  },
  {
    id: 'barn', name: 'October Barn', note: 'Blended needles in the trees and the sky.', size: [66, 50], cloth: 'white', hoop: 'square', need: 8,
    svg: `<path fill="{3755}" d="M0 0H66V8H0Z"/><path fill="{3755+3325}" d="M0 7H66V13H0Z"/><path fill="{3325}" d="M0 12H66V18H0Z"/><path fill="{3325+3823}" d="M0 17H66V23H0Z"/><path fill="{3823}" d="M0 22H66V34H0Z"/><path fill="{470}" d="M0 33H66V42H0Z"/>
      <path fill="{Blanc}" d="M6 5h9v1h4v2h-17v-2h4z M44 3h8v1h5v2h-17v-2h4z"/>
      <path fill="{931}" d="M0 30 C10 24 20 27 30 25 C44 22 56 24 66 28 V36 H0Z"/>
      ${[[3, 27, 5.6], [11, 25, 6.4], [56, 25, 6.6], [63, 28, 5.4], [49, 28, 4.6]].map(([x, y, r], i) => `<path fill="{801}" d="M${x - 0.6} ${y}h1.4v11h-1.4z"/><circle cx="${x}" cy="${y}" r="${r}" fill="{${['920', '721+742', '920+721', '782', '721+742'][i]}}"/><circle cx="${x - r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.55}" fill="{${['721', '742', '742', '725', '742'][i]}}"/>`).join('')}
      <path fill="{498}" d="M20 24 L30 14 L40 24 V41 H20Z"/><path fill="{321}" d="M20 24 L30 15 L33 18 V41 H20Z"/><path fill="{815}" d="M40 27 H54 V41 H40Z"/><path fill="{413}" d="M18 25 L30 12.6 L42 25 L40.6 26.4 L30 15.6 L19.4 26.4Z"/><path fill="{317}" d="M38 22 H52 L56 28 H42Z"/><path fill="{413}" d="M42 27 H56 V28.4 H42Z"/>
      <path fill="{Blanc}" d="M25 30 H35 V41 H25Z"/><path fill="{815}" d="M26 31 H34 V41 H26Z"/><path stroke="{Blanc}" stroke-width="1.1" d="M26 31.4 L34 40.6 M34 31.4 L26 40.6"/><path fill="{Blanc}" d="M27.6 20 h5 v5 h-5z"/><path fill="{3799}" d="M28.6 21 h3 v3 h-3z"/><path fill="{Blanc}" d="M44 31 h4 v5 h-4z M50 31 h3 v5 h-3z"/><path fill="{3799}" d="M45 32 h2 v3 h-2z M51 32 h1.1 v3 h-1.1z"/>
      <path fill="{469}" d="M0 38 C16 36 30 40 66 37 V50 H0Z"/><path fill="{783}" d="M0 42 C20 40 40 45 66 41 V46 C40 50 20 44 0 46Z"/><path fill="{725}" d="M2 43h7v1h-7z M14 43h8v1h-8z M42 45h8v1h-8z M54 43h9v1h-9z"/><path fill="{935}" d="M0 47 C20 45 44 51 66 46 V50 H0Z"/>
      <path fill="{433}" d="M2 38h1.4v5h-1.4z M9 38h1.4v5h-1.4z M16 38h1.4v5h-1.4z M0 39.4h18v1h-18z"/><circle cx="37" cy="42.6" r="2" fill="{721}"/><circle cx="41" cy="43" r="1.6" fill="{721}"/><path fill="{3346}" d="M36.4 40h1.1v1h-1.1z"/>`,
    lines: [['3799', 26, 8, 27, 7, 28, 8, 29, 7, 30, 8], ['3799', 33, 5, 34, 4, 35, 5, 36, 4, 37, 5]],
  },
  {
    id: 'koi', name: 'Koi Pond', note: 'Two fish and a lily, going round and round.', size: [58, 58], cloth: 'white', hoop: 'round', need: 10,
    svg: `<circle cx="29" cy="29" r="28.8" fill="{3750}"/><circle cx="29" cy="29" r="26.4" fill="{930}"/><g stroke="{931}" stroke-width="1.1"><circle cx="29" cy="29" r="22.4"/><path d="M12 29 a17 17 0 0 1 9 -15 M46 29 a17 17 0 0 1 -9 15"/><circle cx="29" cy="29" r="5"/></g>
      ${[0, 1].map((k) => `<g transform="rotate(${k * 180} 29 29)"><path fill="{762}" d="M8 27 C2.6 22 4 17 9.6 18.4 L11 24Z M22 11 L18 5.6 L25 7.6Z M30 19 L31 25 L26 21Z"/><path fill="{762}" d="M7.4 27 C9 14 20 7 33 8.4 C41 9.4 43 14 39 17 C33 21 24 18 17 22 C13 24.4 11 28 11 32 C9 31 7.4 30 7.4 27Z"/><path fill="{Blanc}" d="M9 26 C11 16 21 10 32 10 C38.6 10.6 40 13.6 37 15.6 C31 18.6 23 16 16 20 C12.6 22 11 24 10 27.4Z"/>
        <path fill="{${k ? '310' : '720'}}" d="${k ? 'M14 17 C17 13.4 21 12 24 12 L24.6 15.6 C21 15.6 18 17 15.6 19Z M29 10 h5 v3.4 h-5z' : 'M12 20 C15 15 20 12.4 24 11.6 L25 15.6 C20 16 16 18.6 13 22Z M29 9.8 C33 9 38 10 38 12.6 L33 13.6 L29.4 13Z'}"/>${k ? '<path fill="{321}" d="M34.6 10.6 h3 v3 h-3z"/>' : '<path fill="{721}" d="M15 18.4 h3 v-2 h3 v-1.4 h2 v2 h-3 v1.4 h-4z"/>'}
        <path fill="{310}" d="M37 13.6 h1.1 v1.1 h-1.1z"/></g>`).join('')}
      <path fill="{986}" d="M37 27 a7 7 0 1 0 7.4 -2.6 L41 30Z"/><path fill="{988}" d="M36 30 a5.4 5.4 0 0 0 5 6.4 L41 31Z"/><path fill="{3687}" d="M40 26 L43 22 L46 26 L44.6 30 H41.4Z"/><path fill="{3689}" d="M42 24 h2 v4 h-2z"/><path fill="{726}" d="M42.4 27 h1.2 v1.2 h-1.2z"/>
      <path fill="{986}" d="M13 33 a5 5 0 1 0 5 -1 L16 36Z"/><path fill="{988}" d="M13 35 a3.4 3.4 0 0 0 3 4 L16 36Z"/>`,
  },
]
