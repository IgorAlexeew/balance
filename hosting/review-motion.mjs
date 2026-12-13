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
  await button.evaluate((element) =>
    element
      .querySelector('.ink-rays')
      .getAnimations({ subtree: true })
      .forEach((a) => a.play()),
  )
  await p.mouse.move(2, 2)
  await p.mouse.up()
  const [, start, sides, , , , fade] = states
  assert.equal(start.rays[0][0], 0)
  assert.ok(start.rays[1][0] > 0 && sides.rays.every(([opacity]) => opacity > 0))
  assert.ok(fade.rays.every(([, offset]) => offset < 0))
  await button.locator('.ink-rays').waitFor({ state: 'detached' })
  await writeFile(resolve(dir, 'press.json'), JSON.stringify(states, null, 2))
}

// Sample the browser's real layout animation, independent of screenshot latency.
async function unfold(p, dir, cover) {
  const group = p.locator('.nb-task').first()
  await cover.click()
  await p.mouse.move(1, 1)
  await p.waitForTimeout(720)
  await cover.evaluate((button) => button.click())
  await p.locator('.task-cover[aria-expanded=true]').first().waitFor()
  const frames = []
  for (const time of [0, 32, 90, 140, 200, 330]) {
    const frame = await group.evaluate((group, ms) => {
      for (const a of group.getAnimations({ subtree: true })) {
        a.pause()
        a.currentTime = ms
      }
      const rect = (s) => group.querySelector(s).getBoundingClientRect()
      return {
        time: ms,
        height: rect('.unfold').height,
        top: rect('.task-cover').top,
        step: rect('.step-card').top,
        texture: getComputedStyle(group.querySelector('.group-paint'), '::before').backgroundSize,
      }
    }, time)
    frames.push(frame)
    await p.screenshot({
      clip: { x: 0, y: frame.top - 22, width: 390, height: 570 },
      path: resolve(dir, 'open-' + time + '.png'),
    })
  }
  assert.ok(
    frames.every(
      (f, i) =>
        f.top === frames[0].top &&
        f.step === frames[0].step &&
        f.texture === frames[0].texture &&
        (!i || f.height >= frames[i - 1].height),
    ),
  )
  assert.ok(frames[0].height < frames[2].height && frames[2].height < frames.at(-1).height)
  await group.evaluate((g) => g.getAnimations({ subtree: true }).forEach((a) => a.finish()))
  return frames
}

// This page has its own virtual clock. Do not pause a clock used by API calls or by the reference demo.
export async function coverFrames(p, dir) {
  await p.locator('.step-card').first().waitFor()
  await p.evaluate(() => document.fonts.ready)
  const cover = p.locator('.task-cover').first()
  const opening = await unfold(p, dir, cover)
  const tag = await cover.boundingBox()
  const title = p.locator('.open-subtasks .pencil-hover').first()
  const text = await title.boundingBox()
  const start = Date.now()
  await p.clock.install({ time: new Date(start) })
  await p.clock.pauseAt(new Date(start + 960))
  await p.mouse.move(tag.x + 0.72 * tag.width, tag.y + 0.66 * tag.height)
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
  await writeFile(resolve(dir, 'motion.json'), JSON.stringify({ opening, hatch, brush }, null, 2))
}
