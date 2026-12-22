import assert from 'node:assert/strict'

// Задачи создаёт локальный API. Доставку напоминаний и ошибки сервера воспроизводим на границе сети.
export async function checkNotifications(page, origin, post) {
  await post('auth/demo', { name: 'Проверка уведомлений' })
  const family = await post('family', { name: 'Наша дача' })
  const task = await post('tasks', {
    groupId: family.id,
    title: 'Заказать доставку',
    description: 'Позвонить в питомник',
  })
  for (let i = 1; i <= 10; i++) await post('tasks', { groupId: family.id, title: 'Дело ' + i })
  const note = (id, taskId, body, read = false) => ({
    id,
    taskId,
    body,
    read,
    type: taskId ? 'reminder' : 'info',
    title: taskId ? 'Напоминание' : 'Сообщение',
    createdAt: new Date().toISOString(),
  })
  const notes = [
    note('delivery', task.id, 'Заказать растения'),
    note('removed', task.id, 'Старое напоминание', true),
    note('info', null, 'Семья создана'),
  ]
  const notifications = '**/api/notifications**'
  await page.route(notifications, (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: notes })
    const { ids, all } = route.request().postDataJSON()
    for (const n of notes) if (all || ids.includes(n.id)) n.read = true
    return route.fulfill({ json: { ok: true } })
  })
  const button = (name) => page.getByRole('button', { name })
  const menu = page.getByRole('dialog', { name: 'Уведомления' })
  const reminder = menu.getByText('Заказать растения')
  const details = page.getByText('Позвонить в питомник')
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto(origin)
  await page.getByText('Свободный день').waitFor()
  await button(/Уведомления, непрочитанных 2/).click()
  await reminder.click()
  await details.waitFor()
  await menu.waitFor({ state: 'hidden' })
  await button(/Наша дача/).waitFor()
  await page.getByRole('checkbox', { name: 'Готово — Заказать доставку' }).waitFor()
  await button(/Уведомления, непрочитанных 1/).waitFor()
  assert.deepEqual(
    notes.map((n) => n.read),
    [true, true, false],
  )
  const cover = button(/^Заказать доставку/)
  const box = await cover.boundingBox()
  assert.ok(box.y > 0 && box.y + box.height < 768, 'Карточка должна попасть в видимую часть списка')

  const search = page.getByRole('searchbox')
  await search.fill('другая задача')
  await page.getByText('Совпадений нет').waitFor()
  await search.clear()
  await cover.waitFor()
  assert.equal(await cover.getAttribute('aria-expanded'), 'false')
  assert.ok(await search.evaluate((el) => document.activeElement === el), 'Фокус должен остаться в поиске')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('tab', { name: 'Выполненные' }).click()
  await search.fill('другая задача')
  await button('Меню блокнота').click()
  await button(/Уведомления, непрочитанных 1/).click()
  await page.route('**/api/tasks/' + task.id, (route) => route.abort(), { times: 1 })
  await menu.getByRole('button', { name: /Заказать растения/ }).press('Enter')
  await page.getByText('Не удалось открыть задачу').waitFor()
  await button('Повторить').click()
  await details.waitFor()
  await menu.waitFor({ state: 'hidden' })
  assert.equal(await search.inputValue(), '')
  await page.getByRole('tab', { name: 'Все', selected: true }).waitFor()

  await button('Меню блокнота').click()
  await button(/Уведомления, непрочитанных 1/).click()
  await menu.getByText('Семья создана').click()
  await menu.getByRole('button', { name: 'Прочитать все' }).waitFor({ state: 'hidden' })
  assert.ok(await menu.isVisible())
  // На другом устройстве пользователь вышел из семьи.
  await page.route('**/api/family', (route) => route.fulfill({ json: [] }), { times: 1 })
  await page.route(
    '**/api/tasks/' + task.id,
    (route) => route.fulfill({ status: 404, json: { error: 'Нет задачи' } }),
    { times: 1 },
  )
  await menu.getByText('Старое напоминание').click()
  await page.getByText('Задача недоступна').waitFor()
  await button('К списку задач').click()
  await page.getByText('Личные задачи').waitFor()
  await page.getByText('Начните с одного дела').waitFor()
  assert.equal(await cover.count(), 0)
  await page.unroute(notifications)
}
