// Small helpers every screen uses.
export const $ = (id) => document.getElementById(id)

export function el(tag, props = {}, ...kids) {
  const { role, label, checked, pressed, data, ...rest } = props
  const node = Object.assign(document.createElement(tag), rest)
  if (role) node.setAttribute('role', role)
  if (label) node.setAttribute('aria-label', label)
  if (checked !== undefined) node.setAttribute('aria-checked', String(checked))
  if (pressed !== undefined) node.setAttribute('aria-pressed', String(pressed))
  if (data) Object.assign(node.dataset, data)
  node.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false))
  return node
}
export const button = (className, text, onclick, props = {}) => el('button', { type: 'button', className, onclick, ...props }, ...[].concat(text))

let timer = 0
export function toast(text, ms = 2400) {
  const t = $('toast')
  t.textContent = text
  t.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => t.classList.remove('show'), ms)
}

// One sheet at a time, sliding over the page. onClose runs however it closes.
let closing = null
export function sheet(title, body, { onClose, fixed = false } = {}) {
  closeSheet()
  const host = $('sheet'), card = host.firstElementChild
  const x = button('close', '✕', () => closeSheet(), { label: 'Close' })
  card.replaceChildren(el('header', { className: 'sheet-head' }, el('h2', { textContent: title }), x), ...[].concat(body).filter(Boolean))
  card.scrollTop = 0
  card.setAttribute('aria-label', title)
  host.hidden = false
  host.onclick = (e) => e.target === host && !fixed && closeSheet()
  closing = onClose || null
  return card
}
export function closeSheet() {
  if ($('sheet').hidden) return
  $('sheet').hidden = true
  $('sheet').firstElementChild.replaceChildren()
  const f = closing
  closing = null
  f?.()
}
export const sheetOpen = () => !$('sheet').hidden

// A button that asks for a second tap, for things that can't be taken back.
export function sure(className, text, again, onYes) {
  let armed = 0
  const b = button(className, text, () => {
    if (Date.now() - armed < 4000) return onYes()
    armed = Date.now()
    b.textContent = again
    setTimeout(() => (b.textContent = text), 4000)
  })
  return b
}

export function radios(label, options, value, onPick, className = 'picks') {
  const group = el('div', { className, role: 'radiogroup', label })
  const all = options.map((o) => {
    const b = button(className === 'choices' ? 'choice' : 'pick', o.body || o.name, () => {
      for (const c of all) c.setAttribute('aria-checked', String(c === b))
      onPick(o.id)
    }, { role: 'radio', checked: o.id === value, disabled: !!o.off })
    return b
  })
  group.append(...all)
  return group
}

const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
export const ICONS = {
  needle: I('<path d="M4 20 17 7"/><ellipse cx="18.6" cy="5.4" rx="1.6" ry="3" transform="rotate(45 18.6 5.4)"/><path d="M19 5c3 5-3 8 0 13"/>'),
  unpick: I('<path d="M12 3v10"/><path d="M12 13c-3 1-4 4-3 7M12 13c4 0 5 2 5 5"/><circle cx="17" cy="19.4" r="1"/><path d="M10 3h4"/>'),
  pen: I('<path d="m5 19 1-4L16.5 4.5l3 3L9 18z"/><path d="m14 7 3 3"/>'),
  chart: I('<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>'),
  find: I('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>'),
  back: I('<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>'),
  look: I('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  color: I('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2-1 1.6-2.2-.5-1.4.3-2.6 1.9-2.6h2.2c1.7 0 2.8-1.2 2.8-3.2 0-5-3.8-9-8.5-9z"/><circle cx="8" cy="10" r=".8"/><circle cx="12" cy="7.6" r=".8"/><circle cx="16" cy="10" r=".8"/>'),
  fit: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  minus: I('<path d="M5 12h14"/>'),
}
export const icon = (name) => {
  const s = document.createElement('span')
  s.style.display = 'grid'
  s.innerHTML = ICONS[name]
  return s
}

export const clock = (s) => {
  const m = Math.round(s / 60)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`
}
export const plural = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`
