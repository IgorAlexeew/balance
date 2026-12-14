import assert from 'node:assert/strict'
import { resolve } from 'node:path'

// A phone screen has no frame. A separate sheet has its own edge, including the paint.
async function checkSheets(page, name) {
  const sheets = await page
    .locator('.paper,.page-paper,.book-page,.book-cover,.entry-leaf,.error-leaf')
    .evaluateAll((nodes) =>
      nodes
        .filter((node) => node.getClientRects().length)
        .map((node) => {
          const radius = getComputedStyle(node)
          const paint = node.querySelector(':scope > :is(.paper-corners,.chapter-wash)')
          const edge = paint && getComputedStyle(paint)
          const fullscreen =
            (node.matches('.today') && innerWidth <= 910) ||
            (node.matches('.book-page') && innerWidth < 880) ||
            (node.matches('.book-cover,.entry-leaf,.error-leaf') && innerWidth <= 860)
          return {
            kind: node.className,
            fullscreen,
            rounded: radius.borderRadius !== '0px',
            aligned:
              !edge ||
              (edge.borderTopLeftRadius === radius.borderTopLeftRadius &&
                edge.borderTopRightRadius === radius.borderTopRightRadius),
          }
        }),
    )
  for (const sheet of sheets) {
    assert.equal(sheet.rounded, !sheet.fullscreen, name + ' > ' + sheet.kind + ' paper shape')
    assert.ok(sheet.aligned, name + ' > ' + sheet.kind + ' paint corners')
  }
}

export async function checkPageEdges(page, name) {
  await checkSheets(page, name)
  if (page.viewportSize().width > 768) return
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

async function checkInkLinks(page) {
  // At 911 px all five drawings must still fit. The full wordmark returns at 1010 px.
  for (const width of [911, 1009, 1010, 1366]) {
    await page.setViewportSize({ width, height: 900 })
    const nav = page.locator('.topline nav')
    await nav.waitFor()
    const fits = await nav.evaluate((row) => {
      const header = row.closest('header')
      const box = row.getBoundingClientRect()
      const left = header.querySelector('a').getBoundingClientRect().right
      const right = header.querySelector('.scope-button').getBoundingClientRect().left
      const drawings = [...row.querySelectorAll('a > svg')]
      return box.left >= left && box.right <= right && drawings.filter((d) => d.clientWidth > 0).length === 5
    })
    assert.ok(fits, 'Menu drawings overlap or are missing at ' + width)
  }

  for (const [link, drawing] of [
    ['.topline nav a[href="/family"]', '.pen-icon'],
    ['.diary-heading', '.datebook'],
    ['.wallet-balance', '.pocket-art'],
  ]) {
    const target = page.locator(link)
    await target.scrollIntoViewIfNeeded()
    const before = await target.boundingBox()
    const strokes = link + ' ' + drawing + ' [stroke-dashoffset="2"]'
    const finished = (dash) =>
      page.waitForFunction(
        ([selector, value]) => {
          const paths = [...document.querySelectorAll(selector)]
          return paths.length && paths.every((p) => p.getAttribute('stroke-dasharray') === value)
        },
        [strokes, dash],
      )
    await target.hover()
    await finished('1 1 1 3')
    assert.deepEqual(await target.boundingBox(), before)
    await page.mouse.move(1, 1)
    await finished('1 3')
  }
  await page.evaluate(() => window.scrollTo(0, 0))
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
  await checkInkLinks(page)
  await profile.hover()
  const nib = '.portrait-ring mask path'
  await page.locator(nib + '[stroke-dasharray="1 1 1 3"]').waitFor({ state: 'attached' })
  await page.mouse.move(1, 1)
  await page.locator(nib + '[stroke-dasharray="1 3"]').waitFor({ state: 'attached' })
  await profile.click()
  await page.locator('#cover-choice').click()
  assert.equal(await page.getByRole('option').count(), 14)
  const choices = page.getByRole('listbox', { name: 'Рисунки обложки' })
  await choices.waitFor()
  await page.keyboard.press('End')
  await page.locator('[role=listbox][data-more-above]:not([data-more-below])').waitFor()
  const atEnd = await choices.boundingBox()
  await page.keyboard.press('Home')
  await page.locator('[role=option]:first-child:focus').waitFor()
  await page.locator('[role=listbox][data-more-below]:not([data-more-above])').waitFor()
  const atStart = await choices.boundingBox()
  assert.ok(Math.abs(atEnd.y - atStart.y) < 1 && Math.abs(atEnd.height - atStart.height) < 1, 'Menu moved')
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

  // Paint may cross a task during a reversal. Text from the outgoing list
  // must never remain legible through the newly selected task.
  for (const index of [1, 0, 1]) {
    await tab.nth(index).focus()
    await pane.locator('.cover-title').first().waitFor()
    const old = page.locator('[role=tabpanel][inert]:not([hidden]) .cover-title')
    assert.ok(
      await old.evaluateAll((nodes) => nodes.every((node) => getComputedStyle(node).visibility === 'hidden')),
    )
  }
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
  // A fast Tab can arrive before the queued toggle event. Check at
  // the microtask boundary after both the native open and close actions.
  const focusable = await toggle.evaluate(async (summary) => {
    const group = summary.nextElementSibling
    summary.click()
    await Promise.resolve()
    const open = !group.inert
    summary.click()
    await Promise.resolve()
    return [open, !group.inert]
  })
  assert.deepEqual(focusable, [true, false])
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

// A long list uses measured heights even for offscreen entries. Resizing
// must reflow the notes without triggering another ResizeObserver delivery.
export async function checkJournal(page, origin, post) {
  const month = '2024-02'
  for (let day = 1; day <= 29; day++) {
    await post('transactions', {
      groupId: null,
      type: 'expense',
      category: 'Продукты',
      amount: 10000 + day,
      date: month + '-' + String(day).padStart(2, '0'),
      description: 'Покупки на выходные для всей семьи',
    })
  }
  await page.clock.setFixedTime(new Date(month + '-29T12:00:00+04:00'))
  await page.goto(origin + '/budget')
  await page.locator('.journal-line').nth(28).waitFor({ state: 'attached' })
  await page.evaluate(async () => {
    await document.fonts.ready
    window.resizeErrors = []
    window.addEventListener('error', (event) => {
      if (event.message.startsWith('ResizeObserver')) window.resizeErrors.push(event.message)
    })
  })
  const chart = page.locator('.paint-bars')
  assert.equal(await chart.locator('span > i').count(), 29)
  const heights = []
  for (const width of [320, 640, 1366, 320]) {
    await page.setViewportSize({ width, height: 680 })
    // At the column breakpoint, every day changes its vertical padding.
    await page
      .locator('.entry-fold:has(.journal-line)')
      .first()
      .evaluate(async (entry) => {
        await new Promise(requestAnimationFrame)
        await Promise.all(entry.getAnimations().map((effect) => effect.finished))
        await new Promise(requestAnimationFrame)
      })
    const sheet = await page.locator('.entries').boundingBox()
    heights.push(sheet.height)
    assert.deepEqual(await chart.locator('.chart-hatch').boundingBox(), await chart.boundingBox())
  }
  assert.ok(heights[0] > heights[2])
  assert.equal(heights[0], heights[3])
  assert.deepEqual(await page.evaluate(() => window.resizeErrors), [])
  assert.equal(await page.locator('.today-leaf text').textContent(), '29')
  await checkLeafTap(page)
}

async function checkLeafTap(page) {
  await page.mouse.move(1, 1)
  const button = page.locator('.flip-today')
  const empty = button.locator('.today-leaf [stroke-dasharray="1 3"]')
  await empty.waitFor()
  const box = await button.boundingBox()
  const touch = { pointerType: 'touch', isPrimary: true, clientY: box.y + box.height / 2 }
  // With implicit pointer capture a finger can leave the button before release.
  await button.dispatchEvent('pointerup', { ...touch, clientX: box.x - 12 })
  await page.evaluate(() => new Promise(requestAnimationFrame))
  assert.equal(await empty.count(), 1)
  await button.dispatchEvent('pointerup', { ...touch, clientX: box.x + box.width / 2 })
  await empty.waitFor({ state: 'detached', timeout: 2000 })
  await empty.waitFor({ timeout: 2000 })
}

// A closed list has no need for the inner texture. Drop that request when
// the first task opens. The writing must still have a dark surface to sit on.
export async function checkTaskInk(page, origin, post) {
  await post('auth/demo', { name: 'Проверка отметки' })
  await post('tasks', { title: 'Собрать вещи' })
  await page.setViewportSize({ width: 1366, height: 850 })
  let images = 0
  const stop = async (route) => {
    images++
    await route.abort()
  }
  const paint = /\/(paint\.webp|today-blue-paint\.png)$/
  await page.route(paint, stop)
  await page.goto(origin + '/tasks')
  const cover = page.locator('.task-cover').first()
  await cover.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const ground = page.locator('.group-paint').first()
  assert.equal(
    await ground.evaluate((el) => getComputedStyle(el).getPropertyValue('--texture').trim()),
    'none',
  )
  assert.equal(images, 0)
  await cover.press('Enter')
  const tick = page.getByRole('checkbox')
  await tick.waitFor()
  await page.waitForTimeout(360)
  assert.ok(images > 0)
  assert.equal(await ground.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(13, 83, 126)')
  await page.unroute(paint, stop)
  const start = await tick.boundingBox()
  await tick.press('Space')
  const ink = page.locator('.completion-ink')
  await ink.waitFor({ state: 'attached' })
  assert.equal(await page.locator('.completion-ink :is(input, [id], [role=checkbox])').count(), 0)
  await page.keyboard.press('Tab')
  await page.locator('.unfold .open-subtasks:focus').waitFor()
  await ink.waitFor({ state: 'detached' })
  assert.deepEqual(await tick.boundingBox(), start)
  await tick.press('Space')
  await page.locator('[role=checkbox][data-state=unchecked][aria-busy=false]').waitFor()
  await ink.waitFor({ state: 'detached' })
  assert.deepEqual(await tick.boundingBox(), start)

  // A failed mark stays beside its control. A late reply after folding
  // the task must still reach the user, and retrying clears the message.
  const endpoint = '**/api/tasks/*'
  const gate = Promise.withResolvers()
  const entered = Promise.withResolvers()
  let hold = false
  const unavailable = async (route) => {
    if (route.request().method() !== 'PATCH') return route.fallback()
    if (hold) {
      entered.resolve()
      await gate.promise
    }
    await route.fulfill({ status: 503, json: { error: 'Ошибка сервера' } })
  }
  const warning = page.locator('.mark-notice')
  const toast = page.locator('[data-sonner-toast][data-type=error]')
  await page.route(endpoint, unavailable)
  try {
    await tick.press('Space')
    await warning.waitFor()
    assert.equal(await tick.getAttribute('aria-describedby'), await warning.getAttribute('id'))
    assert.equal(await toast.count(), 0)
    assert.ok(
      await tick.evaluate(
        (el) => el.matches(':focus-visible') && parseFloat(getComputedStyle(el).outlineOffset) >= 0,
      ),
    )
    hold = true
    await tick.press('Space')
    await entered.promise
    await warning.waitFor({ state: 'detached' })
    await cover.press('Enter')
    gate.resolve()
    await toast.waitFor()
  } finally {
    gate.resolve()
    await page.unroute(endpoint, unavailable)
  }
  await cover.press('Enter')
  await tick.waitFor()
  await page.waitForTimeout(330)
  await tick.press('Space')
  await page.locator('[role=checkbox][data-state=checked][aria-busy=false]').waitFor()
  await toast.waitFor({ state: 'detached', timeout: 1700 })
  assert.equal(await warning.count(), 0)
  await tick.press('Space')
  await page.locator('[role=checkbox][data-state=unchecked][aria-busy=false]').waitFor()

  // A Space press can sort the checked task well below the fold.
  for (let i = 1; i <= 9; i++) await post('tasks', { title: 'Положить в рюкзак · ' + i })
  await page.setViewportSize({ width: 390, height: 620 })
  await page.reload()
  await cover.press('Enter')
  await tick.waitFor()
  await page.waitForTimeout(330)
  await tick.press('Space')
  await page.locator('[role=checkbox][data-state=checked]').waitFor()
  await page.locator('.task-cover:focus').first().waitFor()
  assert.ok(
    await cover.evaluate(
      (node) => node === document.activeElement && node.getBoundingClientRect().bottom <= innerHeight,
    ),
  )
}
