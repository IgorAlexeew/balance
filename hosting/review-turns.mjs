import assert from 'node:assert/strict'

// Sample real frames. The native page pair and the live-page fallback share
// one moving edge. The user must be able to interrupt either version.
async function startTrace(page) {
  await page.evaluate(() => {
    const samples = []
    let frame
    const sample = () => {
      for (const animation of document.getAnimations()) {
        if (!animation.animationName?.startsWith('brush-across')) continue
        samples.push(animation.effect.getComputedTiming().progress)
      }
      frame = requestAnimationFrame(sample)
    }
    sample()
    window.readTurn = () => {
      cancelAnimationFrame(frame)
      return samples
    }
  })
}

async function endTrace(page) {
  await page.waitForFunction(
    () =>
      !document.activeViewTransition &&
      !document.getAnimations().some((a) => a.animationName?.startsWith('brush-across')),
  )
  return page.evaluate(() => window.readTurn())
}

// Hold just the first lazy section. A slow connection keeps the existing
// page usable and identifies the destination, including for a screen reader.
async function openSlowSection(page, link) {
  const gate = Promise.withResolvers()
  const hold = async (route) => {
    await gate.promise
    return route.fallback()
  }
  await page.route('**/*.js', hold)
  const notice = page.locator('.section-opening')
  try {
    await link.press('Enter')
    await notice.filter({ hasText: 'Задачи' }).waitFor({ state: 'attached' })
    assert.ok(await page.locator('.today').isVisible())
    const ink = await link.evaluate((a) => getComputedStyle(a, '::before').animationName)
    assert.equal(ink, 'writing-dots')
  } finally {
    gate.resolve()
    await page.unroute('**/*.js', hold)
  }
  await page.locator('.task-index').waitFor()
  assert.equal(await notice.textContent(), '')
}

export async function checkTurns(page, origin) {
  await page.setViewportSize({ width: 1366, height: 850 })
  await page.goto(origin)
  const first = page.locator('.open-subtasks').first()
  await first.waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(410)
  const section = (path) => page.locator('nav [href="' + path + '"]')
  await startTrace(page)
  await openSlowSection(page, section('/tasks'))
  await page.waitForTimeout(415)
  const samples = await endTrace(page)
  assert.ok(
    samples.some((x) => x > 0 && x < 1),
    'Missing intermediate page turn',
  )

  const ink = page.locator('.live-turn')
  if (await ink.count()) {
    // Changing only the filter during Back must not flip the moving edge.
    await section('/family').click()
    await page.locator('.family-book').waitFor()
    await page.goBack()
    await page.locator('.task-index').waitFor()
    await page.getByRole('tab').nth(1).press('Enter')
    await page.waitForURL(/\?filter=/)
    assert.equal(await ink.getAttribute('data-return'), '')
  }

  // Change the setting while paint is still moving, then follow a second link.
  await section('/calendar').click()
  await page.waitForFunction(() =>
    document.getAnimations().some((a) => a.animationName?.startsWith('brush-across')),
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(
    () => !document.getAnimations().some((a) => a.animationName?.startsWith('brush-across')),
  )
  await startTrace(page)
  await section('/').click()
  await first.waitFor()
  await page.waitForTimeout(160)
  assert.deepEqual(await endTrace(page), [])
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  // During a switch between desktop and phone, never keep the old snapshot
  // or lose the task behind the timer.
  await first.click()
  for (const width of [390, 320]) await page.setViewportSize({ width, height: 844 })
  await page.locator('.task-sheet').waitFor()
  await page.waitForFunction(() => !document.activeViewTransition, undefined, { timeout: 2000 })
  assert.equal(await page.locator('.timer-sheet').count(), 0)
  // The dialog wraps Tab with preventScroll. The focus ring has to stay
  // inside the visible page at both ends of a long list.
  await page.setViewportSize({ width: 320, height: 480 })
  const bottom = page.locator('.book-return')
  const top = page.locator('.task-sheet .book-icon').first()
  await bottom.scrollIntoViewIfNeeded()
  await bottom.press('Tab')
  await top.and(page.locator(':focus')).waitFor()
  assert.ok((await top.boundingBox()).y >= 0)
  await page.keyboard.press('Shift+Tab')
  await bottom.and(page.locator(':focus')).waitFor()
  const back = await bottom.boundingBox()
  assert.ok(back.y + back.height <= 480)
  await page.setViewportSize({ width: 320, height: 844 })
  await page.locator('.step-open').first().click()
  await page.locator('.timer-sheet').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.open-subtasks:focus').waitFor()
  await page.waitForFunction(() => !document.activeViewTransition)

  // A chapter link and the scroll-up bar occupy the same space on a
  // phone. The previous index must not fade out across the new portrait.
  await page.goto(origin + '/tasks')
  const home = page.locator('.topline > nav a[href="/"]')
  await home.waitFor()
  const items = await page.locator('.topline nav a').evaluateAll((links) =>
    links.map((link) => {
      const { x, right, width, height } = link.getBoundingClientRect()
      const label = link.querySelector('.pencil-hover').getBoundingClientRect()
      const menu = document.querySelector('.topline .pocket-trigger').getBoundingClientRect()
      return (
        width >= 44 && height >= 44 && label.left >= x - 1 && label.right <= right + 1 && right <= menu.left
      )
    }),
  )
  assert.deepEqual(items, [true, true, true, true, true, true], 'Six readable touch targets at 320px')
  await page.evaluate(() => {
    window.indexOverlap = false
    const watch = () => {
      const portrait = document.querySelector('.today-head .nb-characters')
      const link = document.querySelector('.topline > nav')
      if (portrait && link && getComputedStyle(link).visibility === 'visible') window.indexOverlap = true
      window.indexFrame = requestAnimationFrame(watch)
    }
    watch()
  })
  await startTrace(page)
  await home.click()
  await page.locator('.today-head h1').waitFor()
  const welcome = await endTrace(page)
  assert.ok(
    welcome.some((x) => x > 0 && x < 1),
    'Missing return to cover',
  )
  assert.equal(
    await page.evaluate(() => {
      cancelAnimationFrame(window.indexFrame)
      return window.indexOverlap
    }),
    false,
    'Chapter index over cover',
  )

  // The same space belongs to the add button at the top of the cover.
  // Keep the strip opaque until it has cleared the drawing.
  await page.evaluate(() => window.scrollTo(0, 315))
  await page.locator('.topline[data-tucked]').waitFor({ state: 'attached' })
  await page.evaluate(() => window.scrollTo(0, 110))
  await page.waitForFunction(() => {
    const link = document.querySelector('.topline[data-raised]:not([data-tucked]) > nav')
    return link && getComputedStyle(link).visibility === 'visible' && link.getBoundingClientRect().top >= 0
  })
  // Following the focused sticky link used to move the viewport to the top
  // in Chrome, then leave a focusable link outside the viewport for 178 ms.
  await home.focus()
  await page.evaluate(() => new Promise(requestAnimationFrame))
  assert.equal(await page.evaluate(() => window.scrollY), 110)
  await home.press('Enter')
  await page.locator('.topline[data-raised]').waitFor({ state: 'detached' })
  await page.locator('.pocket-trigger:focus').waitFor()
  await page.waitForFunction(() => {
    const link = document.querySelector('.topline > nav')
    const style = getComputedStyle(link)
    if (!link.inert) throw new Error('Retiring index can receive focus')
    if (style.visibility === 'hidden') return true
    if (style.opacity !== '1') throw new Error('Index fading across add button')
    return false
  })
  await page.waitForFunction(() => window.scrollY === 0)
  await page.locator('.quick-task').click({ trial: true })
  await page.locator('.skip').press('Enter')
  await page.locator('#content:focus').waitFor()
  await page.keyboard.press('Tab')
  await page.locator('.quick-task:focus').waitFor()
  await checkWeekShortcut(page, origin)
}

// A quick trip past a page should not leave it half drawn. The date leads
// straight to the week, with a working focus target even without motion.
async function checkWeekShortcut(page, origin) {
  await page.setViewportSize({ width: 390, height: 568 })
  await page.goto(origin)
  const date = page.locator('.date-jump')
  const edge = page.locator('.money .page-edge')
  await date.waitFor()
  await edge.waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await edge.evaluate((el) => el.hasAttribute('data-awaiting-ink')), 'Drew below the fold')
  const washes = edge.locator('.edge-wash path')
  const layers = await washes.evaluateAll((paths) =>
    paths.map((path) => {
      const style = getComputedStyle(path)
      return [parseFloat(style.animationDelay), style.animationPlayState]
    }),
  )
  assert.equal(layers.length, 4)
  assert.ok(
    layers.every(([delay, state], i) => state === 'paused' && (!i || delay > layers[i - 1][0])),
    'Paint the two corners in separate passes',
  )
  await date.press('Enter')
  await page.locator('.diary-heading:focus').waitFor()
  await page.waitForFunction(() => {
    const week = document.querySelector('.diary')
    return week.getBoundingClientRect().top < 95 && !week.hasAttribute('data-awaiting-ink')
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('[data-awaiting-ink]').first().waitFor({ state: 'detached' })
  await edge.scrollIntoViewIfNeeded()
  assert.ok(
    await washes.evaluateAll((paths) => paths.every((path) => getComputedStyle(path).clipPath === 'none')),
  )
  await page.emulateMedia({ reducedMotion: 'no-preference' })
}

// Bypass the minute-long wait, preserving the saved start timestamp and the
// normal visibility-change event that wakes a timer after backgrounding.
export async function checkExpiry(page, origin, post) {
  const task = await post('tasks', {
    title: 'Собрать рюкзак',
    steps: [{ title: 'Положить тетрадь', minutes: 1 }],
  })
  await page.goto(origin + '/?task=' + task.id + '&step=' + task.steps[0].id)
  const state = (name) => page.locator('.timer-sheet[data-state="' + name + '"]').waitFor()
  const toggle = page.locator('.timer-actions > button').first()
  const time = page.locator('.timer-reading output')
  await state('ready')
  await toggle.press('Enter')
  await state('running')
  const orb = page.locator('.time-field img')
  await orb.evaluate((el) => el.decode())
  await page.evaluate(() => document.fonts.ready)
  const bounds = await orb.boundingBox()
  const scale = page.locator('.time-left')
  const start = Date.now()
  await page.clock.setFixedTime(new Date(start + 30000))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForFunction(
    () => Number(document.querySelector('.time-left').getAttribute('stroke-dashoffset')) >= 0.5,
  )
  const seconds = Number((await time.innerText()).split(':')[1])
  assert.ok(seconds > 25 && seconds <= 30)
  assert.equal(Number(await scale.getAttribute('stroke-dashoffset')), 1 - seconds / 60)
  await page.clock.setFixedTime(new Date(start + 62000))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await state('expired')
  assert.equal(await time.innerText(), '00:00')
  assert.equal(await scale.getAttribute('stroke-dashoffset'), '1')
  assert.equal(await page.locator('.timer-status').innerText(), 'Время вышло')
  assert.deepEqual(await orb.boundingBox(), bounds)
  await toggle.press('Enter')
  await state('ready')
  assert.equal(await time.innerText(), '01:00')
  assert.equal(await scale.getAttribute('stroke-dashoffset'), '0')
}

// A saved task gets the title line on a phone and the gutter on a desk.
// The receipt must not intercept the next tap or displace the next row.
export async function checkReceipt(page, origin) {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto(origin)
  await page.locator('.task-cover').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  const title = page.locator('.today-head h1')
  const before = await title.boundingBox()
  await page.locator('.quick-task').click()
  await page.locator('#task-title').fill('Отправить открытку')
  await page.locator('.task-editor [type=submit]').click()
  const slip = page.locator('[data-sonner-toast][data-type=success]')
  await slip.waitFor()
  await page.locator('.dialog-sheet').waitFor({ state: 'detached' })
  for (const width of [320, 390, 911, 1366]) {
    await page.setViewportSize({ width, height: 760 })
    await page.waitForTimeout(240)
    const covered = await slip.evaluate((node) => {
      const r = node.getBoundingClientRect()
      const targets = document.querySelectorAll('.topline nav a,.topline button,.quick-task,.diary-heading')
      return [...targets].some((button) => {
        const b = button.getBoundingClientRect()
        return (
          b.width && b.height && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top
        )
      })
    })
    assert.equal(covered, false, 'Receipt intercepts controls at ' + width)
    if (width <= 390 && (await page.evaluate(() => CSS.supports('top:anchor(--title center)')))) {
      const label = await title.boundingBox()
      const box = await slip.boundingBox()
      assert.ok(Math.abs(label.y + label.height / 2 - box.y - box.height / 2) < 1)
      if (width === 320) assert.equal(label.height, before.height)
    }
  }
  await slip.locator('[data-close-button]').click()
  await slip.waitFor({ state: 'detached' })
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.today-head h1')).opacity === '1')

  // The format must adapt while a note is visible. A stale container width
  // once sent the last letter to a third line after rotation in Firefox.
  await page.goto(origin + '/tasks')
  const add = page.locator('.page-actions button').first()
  await add.click()
  await page.locator('#task-title').fill('Отдать книгу')
  await page.locator('.task-editor [type=submit]').click()
  await slip.waitFor()
  await page.locator('.dialog-sheet').waitFor({ state: 'detached' })
  if (await page.evaluate(() => CSS.supports('width: anchor-size(--title width)'))) {
    for (const width of [1366, 350, 390, 320]) {
      await page.setViewportSize({ width, height: 760 })
      await page.waitForTimeout(185)
      const measure = await slip.evaluate((note) => {
        const caption = document.querySelector('.page-heading > div')
        const box = note.getBoundingClientRect()
        const slot = caption.getBoundingClientRect()
        const text = note.querySelector('[data-title]')
        const lines = text.getBoundingClientRect().height / parseFloat(getComputedStyle(text).lineHeight)
        return {
          inside: box.left >= slot.left - 1 && box.right <= slot.right + 1 && box.height <= slot.height + 1,
          readable: lines < 2.6 && getComputedStyle(caption).opacity === '0',
        }
      })
      assert.deepEqual(measure, { inside: true, readable: true }, 'Title acknowledgement at ' + width)
    }
  }
  await add.click()
  await page.locator('#task-title').waitFor()
  await slip.waitFor({ state: 'detached' })
  await page.keyboard.press('Escape')
  await page.locator('.dialog-sheet').waitFor({ state: 'detached' })
}
