// The game on a phone-sized screen, played with taps.
import { expect, test } from '@playwright/test'

async function start(page) {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('./')
  await page.getByText('Tap to Start').click()
  await expect(page.locator('.hub-start')).toHaveCount(0)
  return errors
}
async function open(page, id, way) {
  await page.locator('#toPatterns').click()
  await page.locator(`[data-id=${id}]`).click()
  await page.getByRole('radio', { name: new RegExp(`^${way}`) }).click()
  await page.locator('#setup .go').click()
  if (await page.getByText('Got it').isVisible()) await page.getByText('Got it').click()
  await page.waitForTimeout(250)
}
const place = (page, x, y) => page.evaluate(([x, y]) => {
  const s = window.stitchByStitch.stage, r = s.el.getBoundingClientRect(), p = s.toScreen(x, y)
  return [p[0] + r.left, p[1] + r.top]
}, [x, y])
const state = (page) => page.evaluate(() => { const w = window.stitchByStitch.work; return { done: w.done, legs: w.legs.length, up: w.needles[window.stitchByStitch.stage.sel]?.up } })
const nextSquare = (page) => page.evaluate(() => {
  const { work: w, stage } = window.stitchByStitch
  for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) if (w.want(x, y) === stage.sel && !w.isCross(w.at.get(y * w.W + x))) { stage.look(x + 0.5, y + 2, 38); return [x, y] }
})
// Finishes the open piece except for the last stitch or so, without the waiting.
const sewRest = (page) => page.evaluate(() => {
  const { work: w, stage } = window.stitchByStitch
  for (let t = 0; t < w.pal.length; t++) if (w.pal[t].kind === 'x') for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) if (w.want(x, y) === t && !w.isCross(w.at.get(y * w.W + x))) w.quick(t, x, y, 18)
  stage.rebuild()
})

test('starts, sits in the frame, and nothing is wider than the phone', async ({ page }) => {
  const errors = await start(page)
  await expect(page.getByRole('button', { name: 'Exit to GameHub' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Settings' })).toBeVisible()
  await expect(page.locator('.hub-records-link')).toBeVisible()
  for (const name of ['showPatterns', 'showGallery', 'showBox', 'showMake', 'showHome']) {
    await page.evaluate((n) => window.stitchByStitch.show[n](), name)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name).toBe(true)
    expect(await page.evaluate(() => document.body.innerText.includes('null') || document.body.innerText.includes('undefined')), name).toBe(false)
  }
  expect(errors).toEqual([])
})

test('printed: a tap sews a square, and it is still there after closing the game', async ({ page }) => {
  const errors = await start(page)
  await open(page, 'heart', 'Printed')
  const [x, y] = await nextSquare(page)
  await page.waitForTimeout(150)
  await page.mouse.click(...(await place(page, x + 0.5, y + 0.5)))
  expect((await state(page)).done).toBe(1)
  await page.locator('[data-tool=unpick]').click()
  await page.waitForTimeout(500)
  await page.mouse.click(...(await place(page, x + 0.5, y + 0.5)))
  expect((await state(page)).done).toBe(0)
  await page.locator('[data-tool=needle]').click()
  await page.mouse.click(...(await place(page, x + 0.5, y + 0.5)))
  await page.getByRole('button', { name: /home/i }).click()
  await page.reload()
  await page.getByText('Tap to Start').click()
  await page.locator('#play').click()
  expect((await state(page)).done).toBe(1)
  expect(errors).toEqual([])
})

test('counted: thread the needle, then two legs make a cross', async ({ page }) => {
  const errors = await start(page)
  await open(page, 'heart', 'Counted')
  await page.locator('#threadAction').click()
  await page.getByRole('button', { name: 'Cut', exact: true }).click()
  await page.getByRole('button', { name: 'Use a needle threader' }).click()
  await expect(page.locator('#sheet')).toBeHidden({ timeout: 6000 })
  const [x, y] = await page.evaluate(() => { const w = window.stitchByStitch.work; window.stitchByStitch.stage.look(w.m + 8, w.m + 7, 38); return [w.m + 8, w.m + 7] })
  await page.waitForTimeout(150)
  for (const h of [[x, y + 1], [x + 1, y], [x + 1, y + 1], [x, y]]) {
    await page.mouse.click(...(await place(page, ...h)))
    await page.waitForTimeout(60)
  }
  expect(await state(page)).toMatchObject({ done: 1, legs: 2, up: null })
  await page.locator('#threadAction').click()
  await expect(page.locator('#threadLeft')).toHaveText('Not threaded yet')
  await page.locator('[data-tool=look]').click()
  await expect(page.getByText('Still to sew: 168 crosses')).toBeVisible()
  expect(errors).toEqual([])
})

test('finishing hangs the piece, counts it, and opens the next pattern', async ({ page }) => {
  const errors = await start(page)
  await open(page, 'heart', 'Printed')
  await sewRest(page)
  await page.locator('[data-tool=look]').click()
  await expect(page.getByText('Rinse it')).toBeVisible()
  for (let i = 0; i < 2; i++) await page.getByText('Skip this step').click()
  await page.locator('#finishing > .go').click()
  await expect(page.locator('.hang button')).toHaveCount(1)
  await page.locator('.hang button').click()
  await page.getByText('See the back').click()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  expect(await page.evaluate(() => window.stitchByStitch.records.total('finished'))).toBe(1)
  await page.evaluate(() => window.stitchByStitch.show.showPatterns())
  await expect(page.locator('[data-id=hen]')).not.toHaveClass(/locked/)
  await expect(page.locator('[data-id=teacup]')).toHaveClass(/locked/)
  expect(errors).toEqual([])
})

test('blank cloth takes any color, and a photo becomes a pattern', async ({ page }) => {
  const errors = await start(page)
  await page.getByText('Make your own').click()
  const photo = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 200; c.height = 150; const g = c.getContext('2d'); g.fillStyle = '#c72b3b'; g.fillRect(0, 0, 100, 150); g.fillStyle = '#406a3a'; g.fillRect(100, 0, 100, 150); return c.toDataURL('image/png').split(',')[1] })
  await page.setInputFiles('#makePage input[type=file]', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(photo, 'base64') })
  await expect(page.getByText('Keep this pattern')).toBeEnabled()
  await page.getByText('Keep this pattern').click()
  await expect(page.getByRole('heading', { name: 'My photo' })).toBeVisible()
  const pal = await page.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.includes(':mine:')); return JSON.parse(localStorage[k]).pal })
  expect(pal).toEqual(expect.arrayContaining(['321', '3346']))
  await page.evaluate(() => window.stitchByStitch.show.showMake())
  await page.getByText('Start with blank cloth').click()
  if (await page.getByText('Got it').isVisible()) await page.getByText('Got it').click()
  await page.evaluate(() => window.stitchByStitch.stage.look(20, 20, 38))
  await page.waitForTimeout(200)
  await page.mouse.click(...(await place(page, 20.5, 20.5)))
  expect((await state(page)).done).toBe(1)
  await page.evaluate(() => window.stitchByStitch.show.showHome())
  await page.locator('#play').click()
  expect((await state(page)).done).toBe(1)
  expect(errors).toEqual([])
})

test('settings: night turns the frame warm; saves stay under the game’s name', async ({ page }) => {
  const errors = await start(page)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Night', exact: true }).click()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('night')
  const cold = await page.evaluate(() => ['--hub-bg', '--hub-ink', '--hub-soft', '--hub-panel', '--hub-accent', '--hub-accent-ink', '--table', '--mark'].filter((k) => { const h = getComputedStyle(document.documentElement).getPropertyValue(k).trim(); return parseInt(h.slice(1, 3), 16) < parseInt(h.slice(5, 7), 16) }))
  expect(cold).toEqual([])
  expect(await page.evaluate(() => Object.keys(localStorage).every((k) => k.startsWith('stitch-by-stitch:') || k.startsWith('hub:')))).toBe(true)
  expect(errors).toEqual([])
})

test('home shows the piece in progress, where it was left, and only looking at another keeps it there', async ({ page }) => {
  const errors = await start(page)
  await expect(page.locator('.wip')).toContainText('Your hoop is empty')
  await open(page, 'strawberry', 'Printed')
  await page.evaluate(() => { const s = window.stitchByStitch, w = s.work; let n = 0; for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) if (w.want(x, y) >= 0 && n++ < 180) w.quick(w.want(x, y), x, y, 18); s.stage.rebuild() })
  await page.getByRole('button', { name: /home/i }).click()
  await expect(page.locator('.wip')).toContainText('Wild Strawberry')
  await expect(page.locator('.wip')).toContainText('48%')
  await open(page, 'heart', 'Counted')
  await page.getByRole('button', { name: /home/i }).click()
  await expect(page.locator('.wip')).toContainText('Wild Strawberry')
  await page.reload()
  await page.getByText('Tap to Start').click()
  await page.locator('.wip').click()
  expect((await state(page)).done).toBe(180)
  expect(errors).toEqual([])
})

test('a held finger sews on and never reaches the phone’s own menus', async ({ page }) => {
  const errors = await start(page)
  await open(page, 'heart', 'Printed')
  const [x, y] = await nextSquare(page)
  await page.waitForTimeout(150)
  const [px, py] = await place(page, x + 0.5, y + 0.5)
  await page.evaluate(() => { window.left = 0; for (const t of ['touchstart', 'contextmenu', 'selectstart']) addEventListener(t, (e) => { if (!e.defaultPrevented) window.left++ }, { passive: true }) })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: px, y: py }] })
  await page.waitForTimeout(1500)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  expect((await state(page)).done).toBeGreaterThan(4)
  expect(await page.evaluate(() => [window.left, String(getSelection())])).toEqual([0, ''])
  expect(errors).toEqual([])
})

test('washing and ironing: only cloth not touched before fills the bar, and all of it must be done', async ({ page }) => {
  const errors = await start(page)
  await open(page, 'heart', 'Printed')
  await sewRest(page)
  await page.locator('[data-tool=look]').click()
  const c = await page.locator('#finishing > canvas').boundingBox()
  const move = (x, y) => page.mouse.move(c.x + c.width * x, c.y + c.height * y, { steps: 4 })
  const percent = async () => parseInt(await page.locator('.cover .soft').textContent())
  for (const name of ['All clean', 'All smooth']) {
    const go = page.locator('#finishing > .go')
    await expect(go).toBeHidden()
    await move(0.15, 0.3)
    await page.mouse.down()
    await move(0.85, 0.3)
    const once = await percent()
    expect(once).toBeGreaterThan(5)
    for (let i = 0; i < 6; i++) await move(i % 2 ? 0.85 : 0.15, 0.3)
    expect(await percent()).toBe(once)
    for (let i = 0; i <= 10; i++) { await move(i % 2 ? 0.99 : 0.01, i / 10); await move(i % 2 ? 0.01 : 0.99, i / 10) }
    await page.mouse.up()
    expect(await percent()).toBe(100)
    await expect(go).toHaveText(name)
    await go.click()
  }
  await expect(page.getByText('Hoop it')).toBeVisible()
  expect(errors).toEqual([])
})

test('counted: a flawed piece can be finished, and its scorecard says why and where', async ({ page }) => {
  const errors = await start(page)
  await open(page, 'heart', 'Counted')
  await sewRest(page)
  await page.evaluate(() => { const { work: w, stage } = window.stitchByStitch; w.remove(w.legs.slice(20, 24)); stage.rebuild() })
  await page.locator('[data-tool=look]').click()
  await expect(page.getByText('2 crosses missed')).toBeVisible()
  await page.getByText('Finish it as it is').click()
  for (let i = 0; i < 2; i++) await page.getByText('Skip this step').click()
  await page.locator('#finishing > .go').click()
  await expect(page.getByText(/out of 100/)).toBeVisible()
  await expect(page.locator('.scorecard .reason').first()).toContainText('−')
  await page.locator('.scorecard .quiet').first().click()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(page.locator('.hang button')).toContainText('Score')
  expect(errors).toEqual([])
})

test('the lesson is optional, and can be gone through from start to end', async ({ page }) => {
  const errors = await start(page)
  await page.locator('#toPatterns').click()
  await page.locator('[data-id=heart]').click()
  await expect(page.getByText('a short lesson')).toBeHidden()
  await page.getByRole('radio', { name: /^Counted/ }).click()
  await page.getByText('a short lesson').click()
  for (let i = 1; i < 8; i++) {
    await expect(page.getByText(`${i} of 8`)).toBeVisible()
    await page.waitForTimeout(120)
    const skip = page.getByText('Skip this one')
    ;(await skip.isVisible()) ? await skip.click() : await page.getByRole('button', { name: 'Next' }).click()
  }
  await page.getByText('I’m ready').click()
  await expect(page.locator('#sheet')).toBeHidden()
  expect(errors).toEqual([])
})
