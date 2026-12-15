import assert from 'node:assert/strict'

// Sample real paint. A second hard edge leaves a dark line below a strip of white.
// The same check works on fractional display scales without keeping reference images.
async function colors(page, image, points) {
  return page.evaluate(
    async ({ src, points }) => {
      const img = new Image()
      img.src = src
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      return points.map(([x, y]) =>
        [...ctx.getImageData(img.width * x, img.height * y, 1, 1).data].slice(0, 3),
      )
    },
    { src: 'data:image/png;base64,' + image.toString('base64'), points },
  )
}

// Follow the top edge across the middle of the sheet. The pencil can wander
// vertically. In each column look at its darkest blue pixel, including at 125% zoom.
async function checkPencil(menu) {
  const page = menu.page()
  const { x, y, width } = await menu.boundingBox()
  // The new paper has its crest at 4.5 ± 3.6 CSS px. A compact listbox
  // keeps the original 1.15 px inset. Sample the full stroke in either case.
  const sheet = await menu.locator(':scope > .paper-surface .note-edges').count()
  const clip = { x: x + width * 0.3, y: y - (sheet ? 0 : 3), width: width * 0.4, height: 10 }
  const points = Array.from({ length: 15 }, (_, i) =>
    Array.from({ length: 20 }, (_, j) => [(i + 0.5) / 15, (j + 0.5) / 20]),
  )
  const pixels = await colors(page, await page.screenshot({ clip }), points.flat())
  const edge = points.map((column, i) => {
    const strip = pixels.slice(i * column.length, (i + 1) * column.length)
    return Math.min(...strip.filter(([r, , b]) => b > r + 15).map(([r]) => r))
  })
  assert.ok(
    edge.every((r) => r >= 96 && r < 224),
    'Dark or missing pencil edge: ' + edge,
  )
}

// Capture the temporary drawing before it is erased. Its HTML controls must
// be inert, but the SVG still needs its local clipping path and outline.
async function checkProfileExit(page) {
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const sheet = document.querySelector('.profile-menu[data-menu-exit]')
      if (!sheet) return
      observer.disconnect()
      const corner = sheet.querySelector('.note-edges')
      const mask = corner.parentElement.querySelector('clipPath')
      const outline = corner.parentElement.querySelector('.paper-face')
      const control = sheet.querySelector('.cover-choices [data-slot="select-trigger"]')
      window.profileExit = {
        inert: sheet.inert,
        clipped: corner.getAttribute('clip-path') === 'url(#' + mask.id + ')',
        linked: mask.querySelector('use').getAttribute('href') === '#' + outline.id,
        border: getComputedStyle(control).getPropertyValue('--paper-outline').trim(),
      }
    })
    observer.observe(document.body, { childList: true })
  })
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => window.profileExit)
  assert.deepEqual(await page.evaluate(() => window.profileExit), {
    inert: true,
    clipped: true,
    linked: true,
    border: 'transparent',
  })
}

async function checkYearMenu(page) {
  const date = page.locator('.task-editor .date-box button').first()
  await date.click()
  const year = page.getByRole('combobox', { name: 'Год' })
  await year.click()
  const chosen = page.locator('.calendar-options [data-state="checked"]:focus')
  await chosen.waitFor()
  const state = await chosen.evaluate((item) => {
    const list = item.closest('[data-slot="select-viewport"]').getBoundingClientRect()
    const box = item.getBoundingClientRect()
    return { offset: box.y + box.height / 2 - list.y - list.height / 2, year: Number(item.textContent) }
  })
  assert.ok(Math.abs(state.offset) < 3, 'Years on both sides of the current selection are visible')
  await page.keyboard.press('ArrowDown')
  await page
    .getByRole('option', { name: String(state.year + 1), exact: true })
    .and(page.locator(':focus'))
    .waitFor()
  await page.keyboard.press('Escape')
  await year.and(page.locator(':focus')).waitFor()
  assert.equal(Number(await year.textContent()), state.year)
  await page.keyboard.press('Escape')
  await page.locator('.task-editor .date-box button:focus').waitFor()
}

export async function checkPalette(page) {
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.waitForFunction(() => document.querySelector('.nb-brand svg use')?.getBBox().width > 49)
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.mouse.move(1, 1)
  const week = page.getByRole('region', { name: 'Неделя' })
  await week.scrollIntoViewIfNeeded()
  const bounds = await week.boundingBox()
  const clip = {
    x: Math.floor(bounds.x + bounds.width / 2),
    y: Math.round(bounds.y + bounds.height) - 3,
    width: 4,
    height: 13,
  }
  const shadow = await colors(
    page,
    await page.screenshot({ clip }),
    Array.from({ length: 7 }, (_, i) => [0.5, (5 + i) / 13]),
  )

  const add = button('Новая задача').first()
  await add.hover()
  await page.waitForTimeout(400)
  const inside = await add.evaluate((el) => {
    const sheet = el.closest('.today').getBoundingClientRect()
    const mark = el.querySelector('.corner-stroke').getBoundingClientRect()
    return (
      mark.left > sheet.left &&
      mark.top > sheet.top &&
      mark.right < sheet.right &&
      mark.bottom < sheet.bottom &&
      getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)'
    )
  })
  assert.ok(inside, 'The plus uses only the clipped pencil strokes inside its page')
  const plus = await colors(page, await add.screenshot(), [
    [0.5, 0.39],
    [0.61, 0.5],
  ])
  const scope = button('Личное').first()
  await scope.click()
  const families = page.getByRole('dialog', { name: 'Личное и семья' })
  const current = families.getByRole('button', { name: 'Личное' })
  await current.waitFor()
  await page.waitForTimeout(360)
  await checkPencil(families)
  const [paper] = await colors(page, await current.screenshot(), [[0.68, 0.5]])
  await page.keyboard.press('Escape')

  await button('Меню пользователя').click()
  const cover = page.getByRole('combobox', { name: 'Рисунок обложки' })
  const labels = []
  for (const control of [button('Предыдущий рисунок'), button('Следующий рисунок'), cover]) {
    await control.hover()
    await page.waitForTimeout(400)
    labels.push(await control.evaluate((el) => getComputedStyle(el).color))
  }
  const chevron = await cover.evaluate((el) => getComputedStyle(el.querySelector('svg:last-child')).color)
  await cover.click()
  await page.getByRole('option', { name: 'Вдвоём' }).waitFor()
  await page.waitForTimeout(360)
  await checkPencil(page.getByRole('listbox'))
  await page.keyboard.press('Escape')
  await checkProfileExit(page)

  assert.ok(
    plus.every(([r, , b]) => b - r > 40),
    'Both strokes of the plus must finish in blue ink: ' + plus,
  )
  assert.ok(
    shadow.slice(1).every(([r], i) => r >= shadow[i][0] - 5),
    'A second ledge under the diary: ' + shadow,
  )
  assert.ok(
    paper[2] > paper[1] && paper[1] > paper[0],
    'The current scope uses the blue paper of the menu: ' + paper,
  )
  // WebKit can leave the page focused after a pointer click. Escape must
  // return to the same plus even after switching to the keyboard inside the form.
  await add.click()
  const form = page.getByRole('dialog', { name: 'Новая задача' })
  await form.waitFor()
  await checkYearMenu(page)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Escape')
  await form.waitFor({ state: 'detached' })
  await page.waitForFunction((button) => document.activeElement === button, await add.elementHandle())

  const ink = await scope.evaluate((el) => getComputedStyle(el).color)
  assert.equal(chevron, ink, 'Cover and scope use the same ink')
  assert.ok(
    labels.every((color) => color === chevron),
    'Different ink on the cover controls: ' + labels,
  )
}
