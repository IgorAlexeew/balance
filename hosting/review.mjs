// Browser checks use the built Worker and an in-memory database. No live session or server is needed.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright-core'
import {
  checkDisclosure,
  checkDrawings,
  checkJournal,
  checkPageEdges,
  checkSpread,
  checkTaskInk,
  checkTaskFilters,
} from './review-details.mjs'
import { coverFrames, pressFrames } from './review-motion.mjs'
import { checkPalette } from './review-palette.mjs'
import { checkNotifications } from './review-notifications.mjs'
import { checkClock } from './review-clock.mjs'
import { checkExpiry, checkReceipt, checkTurns } from './review-turns.mjs'
import { localDb } from './local-db.mjs'
import worker from './dist/server/index.js'

const engine = process.env.NOTEBOOK_BROWSER ?? 'chrome'
const engines = { chrome: chromium, msedge: chromium, chromium, firefox, webkit }
const type = engines[engine]
assert.ok(type, 'Set NOTEBOOK_BROWSER to chrome, msedge, chromium, firefox or webkit')
const dir = resolve(import.meta.dirname, '../dist/notebook-review', engine)
await mkdir(dir, { recursive: true })
const origin = 'https://notebook.test'
const env = { DB: localDb() }
const owner = { 'oai-authenticated-user-id': 'local-review' }
const post = async (path, data) => {
  const res = await worker.fetch(
    new Request(origin + '/api/' + path, {
      method: 'POST',
      headers: { ...owner, origin, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    }),
    env,
  )
  assert.ok(res.ok, path + ' returned ' + res.status)
  return res.json()
}

const browser = await type.launch({ channel: ['chrome', 'msedge'].includes(engine) ? engine : undefined })
const widths = [320, 390, 640, 768, 1366, 1920]
const errors = []
async function openPage() {
  const p = await browser.newPage({
    viewport: { width: 390, height: 1000 },
    locale: 'ru-RU',
    timezoneId: 'Europe/Saratov',
    colorScheme: 'dark',
  })
  p.setDefaultTimeout(10000)
  p.on('pageerror', (error) => errors.push(error.message))
  return p
}

async function serve(route) {
  const req = route.request()
  if (new URL(req.url()).origin !== origin) return route.abort()
  const response = await worker.fetch(
    new Request(req.url(), {
      method: req.method(),
      headers: { ...req.headers(), ...owner },
      body: req.postDataBuffer() ?? undefined,
    }),
    env,
  )
  if (response.status >= 400) errors.push(req.url() + ' ' + response.status)
  await route.fulfill({
    status: response.status,
    headers: Object.fromEntries(response.headers),
    body: Buffer.from(await response.arrayBuffer()),
  })
}

const click = (p, s) => p.locator(s).first().click()
async function seedFromReference(ref) {
  await ref.goto(new URL('../референсы/живой-блокнот/today.html', import.meta.url).href)
  await ref.locator('#today-title').waitFor()
  const projects = await ref.evaluate(() => seedProjects)
  for (const id of ['boxes', 'top-shelf']) {
    await click(ref, '.today-task[data-task-id=' + id + ']')
    await click(ref, id === 'boxes' ? '#finish-timer' : '#pause-timer')
    await click(ref, '.timer-screen .nav-back')
    await click(ref, '#overview-link')
  }
  await post('auth/demo', { name: 'Перенос v7' })
  for (const project of projects.reverse()) {
    const task = await post('tasks', {
      title: project.name,
      steps: project.tasks.map((step) => ({ title: step.name, minutes: step.minutes })),
    })
    if (project.id !== 'closet') continue
    const change = (action, key) =>
      post('tasks/' + task.id + '/steps', {
        action,
        id: task.steps[project.tasks.findIndex((s) => s.id === key)].id,
      })
    await change('finish', 'boxes')
    await change('start', 'top-shelf')
    await new Promise((resolve) => setTimeout(resolve, 80))
    await change('pause', 'top-shelf')
  }
}

async function capture(p, name, width, selectors = []) {
  await p.setViewportSize({ width, height: 1000 })
  await p.mouse.move(1, 1)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(380)
  const report = await p.evaluate((selectors) => {
    const boxes = selectors.map((s) => {
      const element = document.querySelector(s)
      const { x, y, width, height } = element.getBoundingClientRect()
      return [x, y, width, height, parseFloat(getComputedStyle(element).fontSize)]
    })
    const scrollAreas = [
      document.documentElement,
      ...document.querySelectorAll('.book-workspace, .dialog-sheet, .mail-book'),
    ]
    const overflow = Math.max(...scrollAreas.map((area) => area.scrollWidth - area.clientWidth))
    return { overflow, boxes }
  }, selectors)
  assert.ok(report.overflow < 2, name + ' ' + width + ' horizontal overflow ' + report.overflow)
  await checkPageEdges(p, name)
  await p.screenshot({ path: resolve(dir, name + '-' + width + '.png'), caret: 'hide' })
  return report.boxes
}

const checks = {
  today: [
    ['.characters', '.today .nb-characters'],
    ['#today-title', '.today h1'],
    ['.project-tag', '.task-cover'],
    ['.today-task', '.step-card'],
    ['.today-task:last-child', '.step-wrap:last-child .step-card'],
    ['.project-open', '.open-subtasks'],
    ['.project-group:nth-child(2)', '.nb-task:nth-child(2)'],
  ],
  list: [
    ['#tasks-title', '.task-sheet h1'],
    ['.task-row', '.step-row'],
    ['#add-task', '.add-step'],
    ['#save-tasks', '.book-return'],
  ],
  timer: [
    ['#timer-title', '.timer-heading h1'],
    ['#remaining', '.timer-reading output'],
    ['#timer-status', '.timer-status'],
    ['#pause-timer', '.timer-actions button'],
  ],
}

// The new Today page has a 44px shortcut to the week on phones. Everything
// below it keeps the demo geometry. Tablets use the extra room for two
// columns. Compare those rows against each other and keep the raw v7 deltas.
async function checkTodayLayout(page, width, delta) {
  const shortcut = page.locator('.date-jump')
  if (width > 910) {
    assert.equal(await shortcut.isVisible(), false)
  } else {
    const jump = await shortcut.boundingBox()
    const group = await page.locator('.nb-task').first().boundingBox()
    // At fractional y Firefox reports 43.9999847 for a 44px button.
    assert.ok(Number(jump.height.toFixed(3)) >= 44, 'Week shortcut too small at ' + width)
    assert.ok(group.y - jump.y - jump.height >= 8, 'Week shortcut too close to the first task at ' + width)
    if (width <= 390) {
      delta.forEach((rect, i) => {
        const [x, y, w, h, size] = rect
        const shift = i >= 2 ? jump.height : 0
        assert.ok(
          Math.max(...[x, y - shift, w, h, size].map(Math.abs)) <= 1,
          'Phone drawing moved at ' + width + ' > ' + checks.today[i][1],
        )
      })
      return
    }
  }
  const grid = await page
    .locator('.nb-task')
    .first()
    .evaluate((panel) => {
      const cards = [...panel.querySelectorAll('.step-card')].map((e) => e.getBoundingClientRect())
      const [a, b, c, d] = cards
      // The full-size group wash extends past the title on purpose. Inspect
      // the actual label and time extents, independently of the paint.
      const clipped = [
        ...panel.querySelectorAll('.cover-title strong,.step-name strong,.step-action, .step-card small'),
      ].some((label) => {
        const bounds = label.closest('.step-card,.task-cover').getBoundingClientRect()
        const text = document.createRange()
        text.selectNodeContents(label)
        const ink = text.getBoundingClientRect()
        return (
          ink.left < bounds.left ||
          ink.right > bounds.right ||
          ink.bottom > bounds.bottom ||
          ink.top < bounds.top
        )
      })
      return {
        columns:
          Math.abs(a.top - b.top) < 1 &&
          Math.abs(c.top - d.top) < 1 &&
          Math.abs(a.left - c.left) < 1 &&
          Math.abs(b.left - d.left) < 1 &&
          Math.abs(a.width - b.width) < 1,
        room: b.left - a.right >= 12 && c.top - a.bottom >= 6 && a.width > 200 && a.height >= 90,
        clipped,
      }
    })
  assert.deepEqual(
    grid,
    { columns: true, room: true, clipped: false },
    'Four steps on the wide page at ' + width,
  )
}

async function compare(ref, app, name, measurements) {
  const pairs = checks[name]
  for (const width of widths) {
    // Start both pages at the same width. When the demo's outer box stays at
    // 39rem across resizes, Firefox can reuse the previous width for cqw units.
    await Promise.all(
      [ref, app].map(async (page) => {
        await page.setViewportSize({ width: 390, height: 1000 })
        await page.evaluate(() => document.body.offsetWidth)
      }),
    )
    const original = await capture(
      ref,
      'v7-' + name,
      width,
      pairs.map(([demo]) => demo),
    )
    const result = await capture(
      app,
      name,
      width,
      pairs.map(([, react]) => react),
    )
    const delta = result.map((rect, i) => rect.map((n, j) => +(n - original[i][j]).toFixed(2)))
    const max = Math.max(...delta.flat().map(Math.abs))
    measurements.push({ name, width, pairs, original, result, delta, max })
    console.log(name, width, 'max delta', max)
    if (name === 'today') await checkTodayLayout(app, width, delta)
    else if (width <= 768 && max > 1) errors.push(name + ' ' + width + ' changed by ' + max + 'px')
  }
}

async function checkTaskRetry(page, link) {
  // A direct link has no task cache. Use a recoverable outage for this request only.
  const path = /\/api\/tasks(?:\?.*)?$/
  const unavailable = (route) => route.fulfill({ status: 503, json: { message: 'Повторите запрос' } })
  await page.route(path, unavailable)
  await page.goto(link)
  const notice = page.locator('.task-notice')
  await notice.locator('.loading-tasks').waitFor()
  await capture(page, 'opening', 390)
  await notice.locator('.unavailable-task').waitFor()
  await capture(page, 'retry', 320)
  await page.unroute(path, unavailable)
  await notice.getByRole('button', { name: 'Повторить' }).click()
  await page.locator('.timer-sheet[data-state=done]').waitFor()
  assert.equal(await page.locator('.timer-reading output').innerText(), '90:00')
  await page.keyboard.press('Escape')
  await page.waitForURL(origin + '/')
  await page.locator('main :focus').waitFor()
}

async function checkWriteFailure(page, name, path, trigger, selector) {
  const button = page.locator(selector).first()
  const gate = Promise.withResolvers()
  let calls = 0
  const fail = async (route) => {
    calls++
    await gate.promise
    await route.fulfill({ status: 503, json: { error: 'Не удалось сохранить. Попробуйте ещё раз.' } })
  }
  await page.route(path, fail)
  try {
    await page.locator(trigger).first().press('Enter')
    await page
      .locator(selector + '[aria-busy=true]:focus')
      .first()
      .waitFor()
    await page.keyboard.press('Enter')
    await capture(page, name + '-saving', 390)
  } finally {
    gate.resolve()
  }
  const inForm = name === 'task'
  const alert = page.locator(inForm ? '.dialog-notice' : '[data-sonner-toast][data-type=error]').first()
  await alert.waitFor()
  await capture(page, name + '-error', 390)
  assert.equal(calls, 1)
  assert.ok(await button.isEnabled())
  assert.ok(await button.evaluate((element) => element === document.activeElement))
  if (inForm) {
    await page.setViewportSize({ width: 320, height: 568 })
    const note = await alert.boundingBox()
    const retry = await button.boundingBox()
    assert.ok(note.y > 0 && note.y + note.height <= retry.y)
    assert.ok(retry.y + retry.height <= 568)
    await page.screenshot({ path: resolve(dir, 'task-error-320.png') })
  }
  await alert.locator(inForm ? 'button' : '[data-close-button]').click()
  await alert.waitFor({ state: 'detached' })
  assert.ok(await button.isVisible(), 'Closing the notification dismissed the page')
  await page.unroute(path, fail)
}

async function checkClosingEditor(page) {
  // A retry can fail after Escape but before the last closing frame.
  const path = '**/api/tasks'
  const gate = Promise.withResolvers()
  const fail = async (route) => {
    await gate.promise
    await route.fulfill({ status: 503, json: { error: 'Задача не сохранилась' } })
  }
  await page.route(path, fail)
  try {
    await page.locator('.task-editor button[type=submit]').press('Enter')
    await page.locator('.task-editor button[type=submit][aria-busy=true]').waitFor()
    await page.keyboard.press('Escape')
  } finally {
    gate.resolve()
  }
  const alert = page.locator('[data-sonner-toast][data-type=error]')
  await alert.getByText('Задача не сохранилась').waitFor()
  await page.locator('.dialog-sheet').waitFor({ state: 'detached' })
  await alert.locator('[data-close-button]').click()
  await page.unroute(path, fail)
}

async function checkPalettes(page) {
  // Previous saved presets coloured the whole completed step, even with a light system theme.
  await page.setViewportSize({ width: 390, height: 900 })
  const tabs = new Set()
  for (const ink of ['pastel', 'bright', 'paper']) {
    await click(page, '.pocket-trigger')
    await click(page, '[data-page=profile]')
    await click(page, '.palette-choices label[data-ink=' + ink + ']')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await page.locator('.section-index').waitFor({ state: 'detached' })
    await capture(page, 'palette-' + ink, 390)
    const shades = await page.locator('.step-card').evaluateAll((cards) =>
      cards.map((card) => ({
        paper: getComputedStyle(card.querySelector('.paper-face')).fill,
        tab: getComputedStyle(card.querySelector('.paper-tab')).fill,
      })),
    )
    assert.ok(shades.length > 0 && shades.every(({ paper }) => paper === 'rgb(255, 255, 255)'))
    tabs.add(shades[0].tab)
  }
  assert.equal(tabs.size, 3)
}

async function checkNotebook() {
  const ref = await openPage()
  const app = await openPage()
  await app.route('**/*', serve)
  await seedFromReference(ref)
  await app.goto(origin)
  await app.locator('.step-card').first().waitFor()
  const metrics = []
  await compare(ref, app, 'today', metrics)
  await click(ref, '.project-open')
  await click(app, '.open-subtasks')
  await compare(ref, app, 'list', metrics)
  await checkSpread(app, dir)
  // Even the default timer preview must return focus to its row on the facing page.
  await app.locator('.timer-sheet .book-icon:last-child').press('Enter')
  await app.getByRole('menuitem', { name: 'К подзадачам' }).click()
  await app.locator('.step-row[aria-current=step] .step-open:focus').waitFor()
  await click(ref, '.task-open')
  await click(app, '.step-open')
  await app.locator('.timer-sheet[data-state=done]').waitFor()
  assert.equal(await ref.locator('#remaining').innerText(), '90:00')
  assert.equal(await app.locator('.timer-reading output').innerText(), '90:00')
  await compare(ref, app, 'timer', metrics)
  const taskLink = app.url()
  await writeFile(resolve(dir, 'comparison.json'), JSON.stringify(metrics, null, 2))
  await ref.close()
  await click(app, '.task-sheet .book-icon:last-child')
  await app.locator('[role=menu]').waitFor()
  await app.setViewportSize({ width: 390, height: 900 })
  await app.locator('[role=menu]').waitFor({ state: 'detached' })
  await app.locator('.timer-sheet').waitFor()
  if (type === chromium) {
    await pressFrames(app, dir)
    const movement = await openPage()
    await movement.route('**/*', serve)
    await movement.goto(origin)
    await coverFrames(movement, dir)
    await movement.close()
  }
  const timer = '.timer-actions button:first-child'
  await checkWriteFailure(app, 'timer', '**/api/tasks/*/steps', timer, timer)
  await app.keyboard.press('Escape')
  await app.locator('.book-workspace').waitFor({ state: 'detached' })
  await app.setViewportSize({ width: 390, height: 844 })
  await click(app, '.quick-task')
  await click(app, '.task-editor button[type=submit]')
  await app.locator('#task-title[aria-invalid=true]').waitFor()
  await capture(app, 'validation', 390)
  await app.locator('#task-title').fill('Отвезти коробки')
  await checkDisclosure(app, dir)
  await checkWriteFailure(app, 'task', '**/api/tasks', '#task-title', '.task-editor button[type=submit]')
  assert.equal(await app.locator('#task-title').inputValue(), 'Отвезти коробки')
  await checkClosingEditor(app)
  await checkTaskRetry(app, taskLink)
  await checkPalettes(app)
  await checkDrawings(app, dir)
  await checkPalette(app)
  // Delay the first download of the task section while it is still cold.
  // WebKit can reuse the module in memory after a full visit to /tasks.
  await checkTurns(app, origin)
  await app.setViewportSize({ width: 1366, height: 900 })
  await app.goto(origin + '/tasks')
  await checkTaskFilters(app, dir)

  await checkReceipt(app, origin)
  await post('auth/logout', {})
  await app.goto(origin + '/tasks?filter=todo')
  await app.waitForSelector('#demo-name')
  for (const w of widths) await capture(app, 'login', w)
  await click(app, '.demo-login button[type=submit]')
  await app.waitForURL(origin + '/tasks?filter=todo')
  await app.locator('.task-index').waitFor()
  for (const path of ['tasks', 'budget', 'calendar', 'family', 'mail', '404']) {
    await app.goto(origin + '/' + path)
    await app.locator('main h1').first().waitFor()
    await app.locator('[data-slot=skeleton]').first().waitFor({ state: 'hidden' })
    if (path === 'mail') {
      await app.getByRole('heading', { name: 'Почта', exact: true }).waitFor()
      await app.getByText(/В демо-аккаунте/).waitFor()
    }
    for (const w of widths) {
      await capture(app, path, w)
      if (path === 'mail') {
        const nav = app.getByRole('navigation', { name: 'Основная навигация' })
        assert.equal(await nav.getByRole('link', { name: 'Почта' }).getAttribute('aria-current'), 'page')
        const labels = await nav.getByRole('link').evaluateAll((links) =>
          links.map((link) => {
            const range = document.createRange()
            range.selectNodeContents(document.createTreeWalker(link, NodeFilter.SHOW_TEXT).nextNode())
            const rect = range.getBoundingClientRect()
            return [rect.left, rect.right]
          }),
        )
        assert.ok(
          labels.every(([x], i) => !i || x >= labels[i - 1][1] - 1),
          'Пункты меню перекрываются при ширине ' + w,
        )
      }
    }
  }
  await app.goto(origin + '/mail')
  await app.getByRole('button', { name: 'Посмотреть пример' }).click()
  await app.getByRole('tab', { name: /Важное/ }).waitFor()
  for (const w of [1366, 390, 320]) await capture(app, 'mail-example', w)
  await app.getByText('Изменилось время мастер-класса').click()
  const letter = app.getByRole('dialog')
  await letter.getByText('Текст письма').waitFor()
  await capture(app, 'mail-reader', 390)
  await app.getByRole('button', { name: /В календарь/ }).click()
  await app.locator('#event-title').waitFor()
  assert.equal(await app.locator('#event-title').inputValue(), 'Мастер-класс по керамике')
  assert.ok(await app.getByRole('button', { name: 'Только просмотр' }).isDisabled())
  await app.keyboard.press('Escape')
  await app.locator('#event-title').waitFor({ state: 'hidden' })
  await app.getByRole('button', { name: /Создать задачу/ }).click()
  await app.locator('#task-title').waitFor()
  assert.equal(await app.locator('#task-title').inputValue(), 'Подтвердить новое время мастер-класса')
  await app.keyboard.press('Escape')
  await app.locator('#task-title').waitFor({ state: 'hidden' })
  await app.keyboard.press('Escape')
  await letter.waitFor({ state: 'hidden' })
  await app.getByText('Чек за завтрак').click()
  await app.getByRole('button', { name: /Добавить расход/ }).click()
  await app.locator('#tx-amount').waitFor()
  assert.equal(await app.locator('#tx-amount').inputValue(), '680')
  assert.ok(await app.getByRole('button', { name: 'Только просмотр' }).isDisabled())
  await app.keyboard.press('Escape')
  await app.locator('#tx-amount').waitFor({ state: 'hidden' })
  await app.keyboard.press('Escape')
  await letter.waitFor({ state: 'hidden' })
  await app.getByRole('button', { name: 'Закрыть пример' }).click()
  await app.getByRole('button', { name: 'Посмотреть пример' }).waitFor()
  await checkClock(app, origin, dir)
  await checkExpiry(app, origin, post)
  await checkJournal(app, origin, post)
  await checkTaskInk(app, origin, post)
  await checkNotifications(app, origin, post)
  await app.close()
  assert.deepEqual(errors, [])
  console.log('Verified', engine, dir)
}
try {
  await checkNotebook()
} finally {
  await browser.close()
}
