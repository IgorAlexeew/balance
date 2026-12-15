import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const paper = '.clock-picker:not([data-menu-exit])'

async function verifyClock(page, trigger, file) {
  await trigger.click()
  const picker = page.locator(paper)
  await picker.waitFor()
  await page.waitForTimeout(330)
  const { width, height } = page.viewportSize()
  const box = await picker.boundingBox()
  assert.ok(
    box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1,
    'The time picker should fit in ' + width + '×' + height,
  )
  assert.equal(await picker.locator('input[role=spinbutton]').count(), 2)
  assert.equal(await page.locator('input[type=time]').count(), 0)
  if (file) await page.screenshot({ path: file, caret: 'hide' })
  return picker
}

async function checkTaskClock(page, dir) {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.locator('.quick-task').click()
  const deadline = page.getByRole('button', { name: /^Время срока/ })
  assert.equal(await deadline.getAttribute('aria-label'), 'Время срока 23:59')
  assert.equal(await deadline.innerText(), '23:59')
  const picker = await verifyClock(page, deadline, resolve(dir, 'clock-deadline.png'))
  const hours = picker.getByRole('spinbutton', { name: 'Часы' })
  const minutes = picker.getByRole('spinbutton', { name: 'Минуты' })
  await hours.press('ArrowUp')
  await minutes.press('ArrowUp')
  assert.equal(await hours.inputValue(), '00')
  assert.equal(await minutes.inputValue(), '00')
  await minutes.press('Enter')
  await page.locator('.clock-trigger:focus').waitFor()
  assert.equal(await deadline.innerText(), '00:00')
  assert.equal(await deadline.getAttribute('aria-label'), 'Время срока 00:00')
  await deadline.press('1')
  await hours.and(page.locator(':focus')).waitFor()
  await page.keyboard.type('643')
  assert.equal(await minutes.inputValue(), '43')
  await page.keyboard.press('Escape')
  await page.locator('.clock-trigger:focus').waitFor()
  assert.equal(await deadline.innerText(), '00:00')
  await deadline.click()
  await hours.and(page.locator(':focus')).waitFor()
  await page.waitForTimeout(330)
  await hours.press('End')
  await hours.press('ArrowDown')
  await page.keyboard.type('0906')
  assert.equal(await hours.inputValue(), '09')
  assert.equal(await minutes.inputValue(), '06')
  const top = (await picker.boundingBox()).y
  await hours.fill('24')
  await hours.press('Enter')
  await picker.locator('[aria-invalid=true]:focus').waitFor()
  assert.ok(Math.abs((await picker.boundingBox()).y - top) < 1, 'A clock error must not move the controls')
  await hours.fill('23')
  await minutes.fill('60')
  await picker.getByRole('button', { name: 'Готово' }).click()
  await picker.locator('[aria-invalid=true]:focus').waitFor()
  await picker.getByRole('button', { name: '45 минут' }).click()
  const done = picker.getByRole('button', { name: 'Готово' })
  await done.hover()
  await page.mouse.down()
  const inside = await done.evaluate((button) => {
    const box = button.getBoundingClientRect()
    const rays = [...button.querySelectorAll('.ink-rays:not([data-fading]) > svg')]
    return (
      rays.length === 2 &&
      rays.every((ray) => {
        const ink = ray.getBoundingClientRect()
        return ink.width > 0 && ink.left > box.left && ink.right < box.right
      })
    )
  })
  await page.mouse.up()
  assert.ok(inside, 'The stroke must stay inside the confirm button')
  assert.equal(await deadline.innerText(), '23:45')
  await page.locator('.clear-date').click()
  assert.ok(await page.locator('.clock-trigger').isDisabled())
  await page.setViewportSize({ width: 390, height: 720 })
  await page.locator('.more-task-options summary').click()
  const repeat = page.locator('#task-reminder')
  await repeat.click()
  await page.getByRole('option', { name: /Каждый день/ }).click()
  const daily = page.locator('#task-reminder-time')
  await verifyClock(page, daily)
  await hours.fill('07')
  await minutes.fill('08')
  await minutes.press('Enter')
  assert.equal(await daily.innerText(), '07:08')
  await repeat.click()
  await page.getByRole('option', { name: 'Один раз' }).click()
  await page.locator('#task-reminder-fire-at').click()
  await page.locator('.pick-today').click()
  const once = page.getByRole('button', { name: 'Время напоминания' })
  await verifyClock(page, once)
  await picker.getByRole('button', { name: 'На минуту меньше' }).click()
  await picker.getByRole('button', { name: 'Отмена' }).click()
  assert.equal(await once.innerText(), '09:00')
  await page.locator('.task-editor [data-slot=dialog-close]').click()
  await page.locator('.task-editor').waitFor({ state: 'detached' })
}

async function checkEventClock(page, dir) {
  await page.setViewportSize({ width: 667, height: 320 })
  await page.getByRole('button', { name: 'Добавить событие' }).first().click()
  const start = page.getByRole('button', { name: 'Время начала' })
  const end = page.getByRole('button', { name: 'Время окончания' })
  const picker = await verifyClock(page, start, resolve(dir, 'clock-landscape.png'))
  await picker.getByRole('button', { name: 'На час меньше' }).click()
  await picker.getByRole('button', { name: 'Готово' }).click()
  assert.equal(await start.innerText(), '17:00')
  await verifyClock(page, end)
  await picker.getByRole('button', { name: '15 минут' }).click()
  await picker.getByRole('button', { name: 'Готово' }).click()
  await page.locator('#event-all-day').click()
  assert.equal(await page.locator('.event-hours [inert] .clock-trigger:disabled').count(), 2)
  await page.locator('#event-all-day').click()
  assert.equal(await end.innerText(), '19:15')
  await page.locator('.event-editor [data-slot=dialog-close]').click()
}

export async function checkClock(page, origin, dir) {
  await page.goto(origin)
  await checkTaskClock(page, dir)
  await page.goto(origin + '/calendar')
  await checkEventClock(page, dir)
}
