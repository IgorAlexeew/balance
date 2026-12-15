import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

export async function pressFrames(p, dir) {
  await p.setViewportSize({ width: 390, height: 900 })
  const button = p.locator('.timer-actions button').first()
  await button.hover()
  await p.waitForTimeout(600)
  const box = await button.boundingBox()
  const clip = { x: 0, y: box.y - 40, width: 390, height: box.height + 80 }
  await p.mouse.down()
  const states = []
  for (const time of [0, 30, 60, 105, 185, 305, 460, 590, 660]) {
    const rays = await button.evaluate((element, ms) => {
      const ink = element.querySelector('.ink-rays')
      for (const a of ink.getAnimations({ subtree: true })) {
        a.pause()
        a.currentTime = ms
      }
      return [...ink.querySelectorAll('svg:first-child path')].map((e) => {
        const style = getComputedStyle(e)
        return [parseFloat(style.opacity), parseFloat(style.strokeDashoffset)]
      })
    }, time)
    states.push({ time, rays })
    await p.screenshot({ clip, path: resolve(dir, 'press-' + time + '.png') })
  }
  // At 660 ms the last frame is already past ink-lifetime (640 ms).
  // Chrome can dispatch animationend during the screenshot. Resume the
  // paused animations only if they are still awaiting that event.
  await button.evaluate((element) =>
    element
      .querySelector('.ink-rays')
      ?.getAnimations({ subtree: true })
      .forEach((a) => a.play()),
  )
  await p.mouse.move(2, 2)
  await p.mouse.up()
  const [, start, sides, , , , fade] = states
  assert.equal(start.rays[0][0], 0)
  assert.ok(start.rays[1][0] > 0 && sides.rays.every(([opacity]) => opacity > 0))
  assert.ok(fade.rays.every(([, offset]) => offset < 0))
  assert.ok(states.at(-1).rays.every(([opacity]) => opacity === 0))
  await button.locator('.ink-rays').waitFor({ state: 'detached' })
  await writeFile(resolve(dir, 'press.json'), JSON.stringify(states, null, 2))
}

// The two printed ends keep their size and offsets throughout a fold.
// Only the grain between them can fade. Sample the actual transitions both ways.
async function foldFrames(p, dir, group, opening) {
  const name = opening ? 'open' : 'close'
  const times = opening ? [0, 32, 90, 140, 200, 330] : [0, 50, 110, 150, 200, 245, 330]
  const frames = []
  for (const time of times) {
    const frame = await group.evaluate((group, ms) => {
      for (const a of group.getAnimations({ subtree: true })) {
        a.pause()
        a.currentTime = ms
      }
      const rect = (s) => group.querySelector(s).getBoundingClientRect()
      const wash = getComputedStyle(group.querySelector('.group-paint'))
      const print = group.querySelector('.cover-wash')
      const upper = getComputedStyle(print, '::before')
      const lower = getComputedStyle(print, '::after')
      const grain = getComputedStyle(group.querySelector('.wash-grain'))
      return {
        time: ms,
        height: rect('.unfold').height,
        edge: getComputedStyle(group.querySelector('.unfold')).maskPosition,
        top: rect('.task-cover').top,
        step: rect('.step-card').top,
        corners: {
          upper: [upper.top, upper.width, upper.height, upper.backgroundImage],
          lower: [lower.bottom, lower.width, lower.height, lower.backgroundImage],
        },
        paper:
          wash.opacity === '1' && wash.filter === 'none' && upper.opacity === '1' && lower.opacity === '1',
        texture: grain.backgroundSize,
        opacity: Number(grain.opacity),
      }
    }, time)
    frames.push(frame)
    await p.screenshot({
      clip: { x: 0, y: frame.top - 22, width: 390, height: 570 },
      path: resolve(dir, name + '-' + time + '.png'),
    })
  }
  const ordered = opening ? frames : frames.toReversed()
  for (const f of frames) {
    assert.ok(f.paper, 'The outside of the task faded at ' + f.time)
    assert.deepEqual(f.corners, frames[0].corners, 'The printed ends changed at ' + f.time)
  }
  assert.ok(
    ordered.every(
      (f, i) =>
        f.top === ordered[0].top &&
        f.step === ordered[0].step &&
        f.texture === ordered[0].texture &&
        (!i || (f.height >= ordered[i - 1].height && f.opacity >= ordered[i - 1].opacity)),
    ),
  )
  assert.ok(ordered[0].height < ordered[3].height && ordered[3].height < ordered.at(-1).height)
  assert.equal(ordered[0].opacity, 0)
  // Partially revealed white rows must disappear into the paint above the moving corners.
  assert.notEqual(ordered[0].edge, ordered.at(-1).edge)
  if (opening) assert.equal(frames.find((f) => f.time === 90).edge, ordered[0].edge)
  const full = ordered.at(-1).opacity
  assert.ok(full > 0)
  assert.ok(ordered.some((f) => f.opacity > 0 && f.opacity < full))
  await group.evaluate((g) => g.getAnimations({ subtree: true }).forEach((a) => a.finish()))
  return frames
}

// The edit icon is a small white chalk drawing on dark paper. It must fill
// from the actual pointer position without a solid rectangle underneath.
async function pencilFrames(page, group, dir) {
  const button = group.locator('.task-tools button[aria-label^="Редактировать"]').first()
  await button.scrollIntoViewIfNeeded()
  const box = await button.boundingBox()
  const clip = await group.locator('.unfold').boundingBox()
  assert.ok(box.height >= 44 && box.y + box.height <= clip.y + clip.height + 0.1, 'Clipped pencil')
  const frames = []
  await page.mouse.move(box.x + 7, box.y + 13)
  await button.and(page.locator('[data-hatching]')).waitFor()
  for (const ms of [0, 32, 80, 160, 240, 368]) {
    await page.clock.runFor(ms - (frames.at(-1)?.ms ?? 0))
    const sample = await button.evaluate((el, ms) => {
      const hatch = el.querySelector('.paper-hatch')
      for (const a of hatch.getAnimations()) {
        a.pause()
        a.currentTime = ms
      }
      const c = el.querySelector('circle')
      return {
        ms,
        x: c.cx.baseVal.value,
        y: c.cy.baseVal.value,
        r: c.r.baseVal.value,
        opacity: Number(getComputedStyle(hatch).opacity),
        background: getComputedStyle(el).backgroundColor,
        paper: getComputedStyle(el.querySelector('.paper-face')).fill,
      }
    }, ms)
    frames.push(sample)
    await page.screenshot({
      path: resolve(dir, 'pencil-' + ms + '.png'),
      clip: { x: box.x - 12, y: box.y - 7, width: box.width + 24, height: box.height + 16 },
    })
  }
  assert.ok(
    frames.every(
      (f, i) =>
        Math.abs(f.x - 7) < 1 &&
        Math.abs(f.y - 13) < 1 &&
        f.background === 'rgba(0, 0, 0, 0)' &&
        f.paper === 'rgba(0, 0, 0, 0)' &&
        (!i || f.r > frames[i - 1].r),
    ),
    JSON.stringify(frames),
  )
  assert.equal(frames[0].opacity, 0)
  assert.ok(0 < frames[1].opacity && frames[1].opacity < frames[2].opacity)
  assert.ok(frames[2].opacity < frames.at(-1).opacity)
  return frames
}

// This page has its own virtual clock. Do not pause a clock used by API calls or by the reference demo.
export async function coverFrames(p, dir) {
  await p.locator('.step-card').first().waitFor()
  await p.evaluate(() => document.fonts.ready)
  const cover = p.locator('.task-cover').first()
  const group = p.locator('.nb-task').first()
  // Keep the pointer outside for both folds. A hover started on the real
  // clock can otherwise carry a pending frame into the virtual clock below.
  await p.mouse.move(1, 1)
  await cover.evaluate((button) => button.click())
  await group.locator('.task-cover[aria-expanded=false]').waitFor()
  const closing = await foldFrames(p, dir, group, false)
  await cover.evaluate((button) => button.click())
  await group.locator('.task-cover[aria-expanded=true]').waitFor()
  const opening = await foldFrames(p, dir, group, true)
  const tag = await cover.boundingBox()
  const title = p.locator('.open-subtasks .pencil-hover').first()
  const text = await title.boundingBox()
  const start = Date.now()
  await p.clock.install({ time: new Date(start) })
  await p.clock.pauseAt(new Date(start + 960))
  await p.mouse.move(tag.x + 0.72 * tag.width, tag.y + 0.66 * tag.height)
  await group.locator('.task-cover[data-hatching]').waitFor({ state: 'attached' })
  const hatch = []
  let elapsed = 0
  for (const time of [0, 32, 64, 96, 160, 240, 400, 560]) {
    const ms = time - elapsed
    elapsed = time
    await p.clock.runFor(ms)
    const frame = await cover.evaluate((button, t) => {
      const path = button.querySelector('.paper-hatch')
      for (const a of path.getAnimations()) {
        a.pause()
        a.currentTime = t
      }
      const wave = button.querySelector('circle')
      return { time: t, x: wave.cx.baseVal.value, y: wave.cy.baseVal.value, r: wave.r.baseVal.value }
    }, time)
    hatch.push(frame)
    await p.screenshot({
      path: resolve(dir, 'hatch-' + time + '.png'),
      clip: { x: 0, y: tag.y - 16, width: 390, height: tag.height + 35 },
    })
  }
  assert.ok(
    hatch.every(
      (frame, i) =>
        Math.abs(frame.x / tag.width - 0.72) < 0.01 &&
        Math.abs(frame.y / tag.height - 0.66) < 0.02 &&
        (!i || frame.r > hatch[i - 1].r),
    ),
    JSON.stringify({ tag, hatch }),
  )
  const brush = []
  const enter = () => p.mouse.move(text.x + 8, text.y + 8)
  const leave = () => p.mouse.move(1, 1)
  async function record(phase, ms) {
    await p.clock.runFor(ms)
    const frame = await title.locator('clipPath path').evaluate((path) => {
      const { x, width } = path.getBBox()
      return { x, width, fragments: path.getAttribute('d')?.split('M').length - 1 || 0 }
    })
    await p.screenshot({
      path: resolve(dir, 'brush-' + phase + '.png'),
      clip: { x: text.x - 15, y: text.y - 5, width: text.width + 58, height: text.height + 25 },
    })
    brush.push({ phase, ms, ...frame })
    return frame
  }
  await enter()
  const early = await record('start', 64)
  const full = await record('full', 340)
  await leave()
  const wiped = await record('wipe', 48)
  await enter()
  const back = await record('restart', 16)
  const filled = await record('filled', 400)
  await leave()
  const clear = await record('clear', 260)
  assert.ok(early.width > 0 && early.width < full.width)
  assert.ok(wiped.x > full.x && Math.abs(wiped.x + wiped.width - full.x - full.width) < 1)
  assert.equal(back.fragments, 2)
  assert.equal(filled.width, full.width)
  assert.equal(clear.width, 0)
  const pencil = await pencilFrames(p, group, dir)
  await writeFile(
    resolve(dir, 'motion.json'),
    JSON.stringify({ opening, closing, hatch, brush, pencil }, null, 2),
  )
}
