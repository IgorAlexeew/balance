import assert from 'node:assert/strict'
import { resolve } from 'node:path'

// The rounded silhouette of the reference phone belongs to the device.
export async function checkPageEdges(page, name) {
  const selector = { today: '.today', list: '.task-sheet', timer: '.timer-sheet', login: '.cover-spread' }[
    name
  ]
  if (!selector) return
  const edges = await page.locator(selector).evaluate((sheet) => {
    const paint = sheet.querySelector('.paper-corners')
    const box = paint.getBoundingClientRect()
    const area = sheet.closest('.book-workspace') ?? document.documentElement
    return {
      top: Math.round(box.top + area.scrollTop),
      left: Math.round(box.left),
      right: Math.round(area.clientWidth - box.right),
      radius: getComputedStyle(paint).borderRadius,
      sheetRadius: getComputedStyle(sheet).borderRadius,
    }
  })
  assert.deepEqual(edges, { top: 0, left: 0, right: 0, radius: '0px', sheetRadius: '0px' }, name)
}

// The fixed four-step demo should fit across both pages on a laptop.
export async function checkSpread(page, dir) {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.mouse.move(1, 1)
  await page.waitForTimeout(380)
  const spread = await page.locator('.book-spread').evaluate((book) => {
    const bottom = (selector) => book.querySelector(selector).getBoundingClientRect().bottom
    return {
      save: bottom('.save-label'),
      actions: bottom('.timer-actions'),
      left: bottom('.task-sheet'),
      right: bottom('.timer-sheet'),
      height: innerHeight,
    }
  })
  assert.ok(spread.save < spread.height && spread.actions < spread.height, 'Footer outside viewport')
  assert.ok(spread.left <= spread.height && Math.abs(spread.left - spread.right) < 1, 'Uneven pages')
  await page.screenshot({ path: resolve(dir, 'spread-1366-768.png') })
}

// Intersect the actual silhouette with both corner paths plus a margin in CSS pixels.
// The transparent rectangle around the hair extends further than the visible drawing.
async function checkCoverMargin(cover) {
  const overlap = await cover.evaluate(async (image) => {
    await image.decode()
    const { x, y, width, height } = image.getBoundingClientRect()
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(width)
    canvas.height = Math.ceil(height)
    const ctx = canvas.getContext('2d')
    const corners = image.closest('.today').querySelectorAll('.paper-corners svg:first-child path')
    if (corners.length !== 2) throw new Error('Expected two painted corners')
    const margin = 8
    ctx.lineWidth = 2 * margin
    for (const corner of corners) {
      const path = new Path2D()
      const matrix = new DOMMatrix().translate(-x, -y).multiply(corner.getScreenCTM())
      path.addPath(new Path2D(corner.getAttribute('d')), matrix)
      ctx.fill(path)
      ctx.stroke(path)
    }
    ctx.globalCompositeOperation = 'source-in'
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight)
    const w = image.naturalWidth * scale
    const h = image.naturalHeight * scale
    ctx.drawImage(image, (width - w) / 2, height - h, w, h)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    return pixels.some((channel, i) => i % 4 === 3 && channel > 60)
  })
  assert.equal(overlap, false, 'Portrait too close to the corner wash')
}

export async function checkDrawings(page, dir) {
  const cover = page.locator('.today .nb-characters')
  const profile = page.locator('.profile-button')
  const checkChoice = async (choice) => {
    const src = '/notebook/portraits/' + choice + '.webp'
    await page.waitForFunction((path) => {
      const images = document.querySelectorAll('img.nb-characters')
      return (
        images.length > 0 &&
        [...images].every(
          (image) =>
            image.getAttribute('src') === path &&
            image.currentSrc.endsWith(path.slice(path.lastIndexOf('/'))) &&
            image.complete &&
            image.naturalWidth > 0,
        )
      )
    }, src)
    // The test browser itself may select only one image density.
    const decoded = await cover.evaluate(async (el) => {
      const widths = []
      for (const entry of el.srcset.split(',')) {
        const image = new Image()
        image.src = entry.trim().split(' ')[0]
        await image.decode()
        widths.push(image.naturalWidth)
      }
      return widths
    })
    assert.deepEqual(decoded, [304, 528, 1008])
  }

  await page.setViewportSize({ width: 1366, height: 900 })
  await checkChoice('couple')
  await profile.hover()
  const nib = '.portrait-ring mask path'
  await page.locator(nib + '[stroke-dasharray="0 0 1 2"]').waitFor({ state: 'attached' })
  await page.mouse.move(1, 1)
  await page.locator(nib + '[stroke-dasharray="0 2"]').waitFor({ state: 'attached' })
  await profile.click()
  await page.locator('#cover-choice').click()
  assert.equal(await page.getByRole('option').count(), 14)
  await page.keyboard.press('Home')
  await page.locator('[role=option]:first-child:focus').waitFor()
  await page.keyboard.press('Enter')
  await checkChoice('boy')
  for (const id of ['girl', 'couple', ...Array.from({ length: 11 }, (_, i) => 'family-' + (i + 1))]) {
    await page.getByRole('button', { name: 'Следующий рисунок' }).click()
    await checkChoice(id)
  }
  await page.keyboard.press('Escape')
  await page.reload()
  await checkChoice('family-11')

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 })
    await checkCoverMargin(cover)
  }
  const portrait = await cover.boundingBox()
  const add = await page.locator('.quick-task').boundingBox()
  const menu = await page.locator('.pocket-trigger').boundingBox()
  assert.ok(portrait.x - (add.x + add.width) >= 7, 'Cover crowds the add button')
  assert.ok(menu.x - (portrait.x + portrait.width) >= 7, 'Cover crowds the menu button')
  await page.locator('.pocket-trigger').click()
  await profile.click()
  const panel = page.locator('.profile-menu .popover-scroll')
  await panel.waitFor()
  assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await page.waitForTimeout(380)
  assert.equal(await cover.evaluate((el) => getComputedStyle(el).opacity), '0')
  await page.screenshot({ path: resolve(dir, 'profile-320.png') })
  await page.locator('#cover-choice').click()
  await page.getByRole('option', { name: 'Вдвоём' }).click()
  await checkChoice('couple')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('.section-index').waitFor({ state: 'detached' })
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('.today .nb-characters')).opacity === '1',
  )
}

export async function checkTaskFilters(page, dir) {
  const tab = page.getByRole('tab')
  await tab.first().waitFor()
  assert.equal(await tab.count(), 4)
  const pane = page.locator('[role=tabpanel][data-state=active]')
  await tab.first().focus()
  await page.keyboard.press('End')
  await page.locator('[role=tab]:focus[aria-selected=true]').last().waitFor()
  await pane.getByText('Всё в срок', { exact: true }).waitFor()
  assert.equal(new URL(page.url()).searchParams.get('filter'), 'overdue')
  assert.equal(await page.locator('[role=tablist] .paper-surface').count(), 0)
  await page.waitForTimeout(650)
  await page.screenshot({ path: resolve(dir, 'overdue-1366.png') })
  for (const i of [1, 3, 2, 0, 1, 2]) await tab.nth(i).click()
  await pane.getByText('Готовых задач пока нет', { exact: true }).waitFor()
  // Several exits may overlap. Wait until Radix has removed every outgoing list,
  // including panels whose CSS animation has already hidden their contents.
  await page
    .locator('[role=tabpanel][inert]:not([hidden])')
    .first()
    .waitFor({ state: 'detached', timeout: 1500 })
  assert.equal(await page.locator('[role=tabpanel]:not([hidden])').count(), 1)
  assert.equal(await pane.getAttribute('aria-labelledby'), await tab.nth(2).getAttribute('id'))
  assert.equal(await page.locator('[role=tablist] .ink-rays').count(), 0)

  // Keep selection synchronous even when several key presses share one URL write.
  const burst = await tab.evaluateAll((tabs) => {
    let writes = 0
    for (const index of [1, 0, 3, 0, 1, 3, 0, 2]) {
      const before = location.search
      tabs[index].focus()
      if (tabs[index].getAttribute('aria-selected') !== 'true') throw new Error('Focus left the active tab')
      if (location.search !== before) writes++
    }
    return writes
  })
  assert.ok(burst < 8, 'Key repeats must not write a separate history entry every time')
  await page.waitForURL('**/tasks?filter=done')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await tab.first().click()
  await pane.locator('.task-cover').first().waitFor()
  const results = page.locator('.task-results')
  // Radix receives the final put-away event on the next paint. A hidden panel
  // must not bleed through the newly selected list, or hang around afterwards.
  const leaving = results.locator('[inert]:not([hidden])[role=tabpanel]')
  const visible = await leaving.evaluateAll((panels) =>
    panels.some((el) => getComputedStyle(el).visibility === 'visible'),
  )
  assert.equal(visible, false)
  await leaving.first().waitFor({ state: 'detached', timeout: 1500 })
  assert.equal(await results.evaluate((el) => el.getAnimations({ subtree: true }).length), 0)
  assert.equal(await results.evaluate((el) => el.style.height), '')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
}

export async function checkDisclosure(page, dir) {
  const panel = page.locator('.more-task-options')
  const toggle = panel.locator('summary')
  const description = panel.locator('#task-description')
  const closed = panel.locator('[data-slot=field-group][inert]')
  const note = 'Коробки в прихожей'
  await toggle.focus()
  await page.waitForTimeout(340)
  const anchor = (await toggle.boundingBox()).y
  await page.keyboard.press('Enter')
  await page.waitForTimeout(410)
  assert.ok(Math.abs((await toggle.boundingBox()).y - anchor) < 1, 'Summary moved on open')
  await page.keyboard.press('Tab')
  assert.ok(await description.evaluate((field) => field === document.activeElement))
  await description.fill(note)
  await page.screenshot({ path: resolve(dir, 'description-390.png'), caret: 'hide' })
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Space')
  await closed.waitFor({ state: 'attached' })
  await page.keyboard.press('Tab')
  await page.locator('.task-editor [data-slot=dialog-footer] button:focus').waitFor()
  await toggle.press('Enter')
  await toggle.press('Enter')
  await toggle.press('Enter')
  await panel.locator('[data-slot=field-group]:not([inert])').waitFor()
  assert.equal(await description.inputValue(), note)
  await toggle.press('Enter')
  await closed.waitFor({ state: 'attached' })
}
