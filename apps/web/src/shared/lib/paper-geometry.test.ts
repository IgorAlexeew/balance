import { expect, it } from 'vitest'
import { buildTaskCardPath, taskCardTabGeometry, createOutlineProfile, tabPaint } from './paper-geometry'
it('удерживает плечо, заливку и текст в едином контуре на всех ширинах', () => {
  for (const width of [218, 259, 320, 390, 487, 587, 692]) {
    const profile = createOutlineProfile('done')
    const tab = taskCardTabGeometry(
      width,
      118,
      16,
      Math.max(23, width * 0.055),
      Math.max(10, width * 0.03),
      Math.max(109, width * 0.3),
    )!
    expect(tab.paint.start).toBeGreaterThan(tab.start)
    expect(tab.paint.end).toBeLessThan(tab.end)
    expect(tab.label.centerY).toBeGreaterThan(tab.paint.topLeft)
    expect(tab.label.centerY).toBeLessThan(tab.paint.bottomRight)
    expect(tab.label.angle).toBeLessThan(0)
    expect(tabPaint(tab)).not.toContain('NaN')
    const path = buildTaskCardPath(width, 118, 16, profile, tab)
    expect(path.match(/M /g)).toHaveLength(1)
    expect(path.endsWith('Z')).toBe(true)
    expect(path).toBe(buildTaskCardPath(width, 118, 16, createOutlineProfile('done'), tab))
  }
})
