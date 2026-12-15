// Geometry and registration from «Живой блокнот» v7, demo/drawn-outline.js.
export function createOutlineProfile(key: string) {
  let seed = 2166136261
  for (const character of key) seed = Math.imul(seed ^ (character.codePointAt(0) ?? 0), 16777619)
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const edge = () => {
    const direction = next() < 0.5 ? -1 : 1
    return {
      crestAt: 0.18 + 0.23 * next(),
      troughAt: 0.57 + 0.23 * next(),
      crest: direction * (0.48 + 0.52 * next()),
      trough: -direction * (0.39 + 0.61 * next()),
    }
  }
  return {
    corners: Array.from({ length: 4 }, () => 0.85 + 0.3 * next()) as [number, number, number, number],
    top: edge(),
    bottom: edge(),
  }
}

type Profile = ReturnType<typeof createOutlineProfile>
function buildWavyEdge(start: number, end: number, y: number, amplitude: number, profile: Profile['top']) {
  const at = (fraction: number) => start + (end - start) * fraction
  const { crestAt, troughAt } = profile
  const crest = y + amplitude * profile.crest
  const trough = y + amplitude * profile.trough
  const middle = troughAt - crestAt
  const tail = 1 - troughAt
  // Horizontal handles at each crest and valley keep the segments tangent.
  return [
    `C ${at(crestAt * 0.35)} ${y} ${at(crestAt * 0.68)} ${crest} ${at(crestAt)} ${crest}`,
    `C ${at(crestAt + middle * 0.3)} ${crest} ${at(troughAt - middle * 0.3)} ${trough} ${at(troughAt)} ${trough}`,
    `C ${at(troughAt + tail * 0.34)} ${trough} ${at(1 - tail * 0.3)} ${y} ${end} ${y}`,
  ].join(' ')
}

export function buildOutlinePath(
  width: number,
  height: number,
  radius: number,
  profile: Profile,
  sheet = false,
) {
  const inset = 1.15
  const top = sheet ? 4.5 : inset
  const right = width - inset
  const bottom = height - top
  const limit = Math.min((right - inset) / 2, (bottom - top) / 2)
  const corner = Math.min(radius, limit)
  const [topLeft, topRight, bottomRight, bottomLeft] = profile.corners.map((factor) =>
    Math.min(limit, corner * factor),
  ) as Profile['corners']
  const span = right - inset - 2 * corner
  const amplitude = sheet ? Math.min(3.6, span / 58) : Math.min(2.15, span / 130)

  return [
    `M ${inset + topLeft} ${top}`,
    buildWavyEdge(inset + topLeft, right - topRight, top, amplitude, profile.top),
    `Q ${right} ${top} ${right} ${top + topRight}`,
    `L ${right} ${bottom - bottomRight}`,
    `Q ${right} ${bottom} ${right - bottomRight} ${bottom}`,
    buildWavyEdge(right - bottomRight, inset + bottomLeft, bottom, amplitude, profile.bottom),
    `Q ${inset} ${bottom} ${inset} ${bottom - bottomLeft}`,
    `L ${inset} ${top + topLeft}`,
    `Q ${inset} ${top} ${inset + topLeft} ${top}`,
    'Z',
  ].join(' ')
}

export function buildPaperTagPath(width: number, height: number, profile: Profile) {
  const inset = 2
  const top = 3
  const bottom = height - 4
  const right = width - inset
  const cut = Math.min(27, width * 0.075, height * 0.25)
  const point = height * 0.49
  return [
    `M ${inset + cut} ${top}`,
    buildWavyEdge(inset + cut, right - cut, top, 1.2, profile.top),
    `Q ${right - cut + 2} ${top} ${right - cut + 3} ${top + 3}`,
    `L ${right - 1} ${point - 3} Q ${right + 1} ${point} ${right - 1} ${point + 3}`,
    `L ${right - cut + 2} ${bottom - 2} Q ${right - cut + 1} ${bottom} ${right - cut - 1} ${bottom}`,
    buildWavyEdge(right - cut - 1, inset + cut, bottom, 1.2, profile.bottom),
    `Q ${inset + cut - 2} ${bottom} ${inset + cut - 4} ${bottom - 3}`,
    `L ${inset + 1} ${point + 3} Q ${inset - 1} ${point} ${inset + 1} ${point - 3}`,
    `L ${inset + cut - 3} ${top + 2} Q ${inset + cut - 2} ${top} ${inset + cut} ${top}`,
    'Z',
  ].join(' ')
}

export function taskCardTabGeometry(
  width: number,
  height: number,
  radius: number,
  tabHeight: number,
  tabLeft: number,
  tabWidth: number,
) {
  if (!tabHeight) return null
  const bodyTop = Math.max(0, tabHeight - 7)
  const corner = Math.min(radius, (height - bodyTop) / 2)
  const start = Math.max(6.15, tabLeft - 6)
  const end = Math.min(width - 1.15 - corner - 3, tabLeft + tabWidth + 6)
  const rise = 2.5
  const paint = {
    start: start + 4,
    end: end - 4,
    topLeft: 6 + rise,
    topRight: 6,
    bottomLeft: bodyTop + 10,
    bottomRight: bodyTop + 10 - rise,
  }
  // Keep the label between the rounded shoulders, following the painted top edge.
  const labelLeft = paint.start + 18
  const labelRight = paint.end - 19
  const paintTop = (paint.topLeft + paint.topRight) / 2
  const paintBottom = (paint.bottomLeft + paint.bottomRight) / 2
  return {
    bodyTop,
    corner,
    start,
    end,
    rise,
    paint,
    label: {
      centerX: (labelLeft + labelRight) / 2,
      centerY: (paintTop + paintBottom) / 2,
      width: Math.max(1, labelRight - labelLeft),
      angle: (-Math.atan2(rise, Math.max(1, paint.end - paint.start - 33)) * 180) / Math.PI,
      maxFontSize: Math.max(1, paintBottom - paintTop - 2.5),
    },
  }
}

export function buildTaskCardPath(
  width: number,
  height: number,
  radius: number,
  profile: Profile,
  tab: ReturnType<typeof taskCardTabGeometry>,
) {
  if (!tab) return buildOutlinePath(width, height, radius, profile)
  const left = 1.15
  const right = width - left
  const bottom = height - left
  const { bodyTop, corner, start, end, rise } = tab
  // The left corner must meet the tab without doubling back through its wing.
  const topLeftCorner = Math.min(corner, start - left)
  return [
    `M ${start} ${bodyTop}`,
    `L ${start + 7} ${8 + rise} Q ${start + 10} ${1.5 + rise} ${start + 18} ${1.5 + rise}`,
    `Q ${(start + end) / 2} ${0.5 + rise / 2} ${end - 19} 1.5 Q ${end - 12} 1.5 ${end - 8} 8 L ${end + 3} ${bodyTop}`,
    buildWavyEdge(end + 3, right - corner, bodyTop, 0.55, profile.top),
    `Q ${right} ${bodyTop} ${right} ${bodyTop + corner}`,
    `L ${right} ${bottom - corner} Q ${right} ${bottom} ${right - corner} ${bottom}`,
    buildWavyEdge(right - corner, left + corner, bottom, 0.75, profile.bottom),
    `Q ${left} ${bottom} ${left} ${bottom - corner}`,
    `L ${left} ${bodyTop + topLeftCorner} Q ${left} ${bodyTop} ${left + topLeftCorner} ${bodyTop} L ${start} ${bodyTop} Z`,
  ].join(' ')
}

export function tabPaint(tab: NonNullable<ReturnType<typeof taskCardTabGeometry>>) {
  const { bodyTop, rise } = tab
  const { start, end, topLeft, topRight, bottomLeft, bottomRight } = tab.paint
  return [
    `M ${start} ${bodyTop + 6}`,
    `L ${start + 8} ${10 + rise} Q ${start + 10} ${topLeft} ${start + 16} ${topLeft}`,
    `Q ${(start + end) / 2} ${5 + rise / 2} ${end - 17} ${topRight} Q ${end - 12} ${topRight} ${end - 9} 10`,
    `L ${end + 3} ${bodyTop + 6 - rise} Q ${end + 4} ${bottomRight} ${end} ${bottomRight}`,
    `L ${start + 2} ${bottomLeft} Q ${start - 2} ${bottomLeft} ${start} ${bodyTop + 6} Z`,
  ].join(' ')
}
