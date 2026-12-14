const drawnOutlineSelector = '.task-row, .outline, .filled, .timer-status, .editor-input, .menu, #task-editor, .project-wash, .paper-tag, .paper-note, .paper-card';
const svgNamespace = 'http://www.w3.org/2000/svg';
const drawnOutlines = new WeakMap();
let nextHatchMask = 0;

function createOutlineProfile(element) {
  const taskId = element.closest('[data-task-id]')?.dataset.taskId ?? element.dataset.projectId;
  const key = taskId ? `${taskId}:${element.className}` : element.id || element.className;
  let seed = 2166136261;
  for (const character of key) seed = Math.imul(seed ^ character.codePointAt(0), 16777619);
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const edge = () => {
    const direction = next() < .5 ? -1 : 1;
    return {
      crestAt: .18 + .23 * next(),
      troughAt: .57 + .23 * next(),
      crest: direction * (.48 + .52 * next()),
      trough: -direction * (.39 + .61 * next()),
    };
  };
  return { corners: Array.from({ length: 4 }, () => .85 + .3 * next()), top: edge(), bottom: edge() };
}

function buildWavyEdge(start, end, y, amplitude, profile) {
  const at = (fraction) => start + (end - start) * fraction;
  const { crestAt, troughAt } = profile;
  const crest = y + amplitude * profile.crest;
  const trough = y + amplitude * profile.trough;
  const middle = troughAt - crestAt;
  const tail = 1 - troughAt;
  // Horizontal handles at each crest and valley keep the segments tangent.
  return [
    `C ${at(crestAt * .35)} ${y} ${at(crestAt * .68)} ${crest} ${at(crestAt)} ${crest}`,
    `C ${at(crestAt + middle * .3)} ${crest} ${at(troughAt - middle * .3)} ${trough} ${at(troughAt)} ${trough}`,
    `C ${at(troughAt + tail * .34)} ${trough} ${at(1 - tail * .3)} ${y} ${end} ${y}`,
  ].join(' ');
}

function buildOutlinePath(width, height, radius, profile) {
  const inset = 1.15;
  const right = width - inset;
  const bottom = height - inset;
  const limit = Math.min((right - inset) / 2, (bottom - inset) / 2);
  const corner = Math.min(radius, limit);
  const [topLeft, topRight, bottomRight, bottomLeft] = profile.corners.map((factor) => Math.min(limit, corner * factor));
  const amplitude = Math.min(2.15, (right - inset - 2 * corner) / 130);

  return [
    `M ${inset + topLeft} ${inset}`,
    buildWavyEdge(inset + topLeft, right - topRight, inset, amplitude, profile.top),
    `Q ${right} ${inset} ${right} ${inset + topRight}`,
    `L ${right} ${bottom - bottomRight}`,
    `Q ${right} ${bottom} ${right - bottomRight} ${bottom}`,
    buildWavyEdge(right - bottomRight, inset + bottomLeft, bottom, amplitude, profile.bottom),
    `Q ${inset} ${bottom} ${inset} ${bottom - bottomLeft}`,
    `L ${inset} ${inset + topLeft}`,
    `Q ${inset} ${inset} ${inset + topLeft} ${inset}`,
    'Z',
  ].join(' ');
}

function buildPaperTagPath(width, height, profile) {
  const inset = 2;
  const top = 3;
  const bottom = height - 4;
  const right = width - inset;
  const cut = Math.min(27, width * .075, height * .25);
  const point = height * .49;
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
  ].join(' ');
}

function buildPaperNotePath(width, height, profile) {
  const left = 2;
  const top = 3;
  const right = width - 3;
  const bottom = height - 4;
  const fold = Math.min(21, width * .075);
  return [
    `M ${left + 5} ${top}`,
    buildWavyEdge(left + 5, right - fold, top, 1.35, profile.top),
    `L ${right} ${top + fold}`,
    `Q ${right - 1} ${height * .65} ${right} ${bottom - 4}`,
    `Q ${right} ${bottom} ${right - 5} ${bottom}`,
    buildWavyEdge(right - 5, left + 5, bottom, 1.7, profile.bottom),
    `Q ${left} ${bottom} ${left} ${bottom - 5}`,
    `Q ${left + 1.7} ${height * .45} ${left} ${top + 5}`,
    `Q ${left} ${top} ${left + 5} ${top}`,
    'Z',
  ].join(' ');
}

function taskCardTabGeometry(width, height, radius, tabHeight, tabLeft, tabWidth) {
  if (!tabHeight) return null;
  const bodyTop = Math.max(0, tabHeight - 7);
  const corner = Math.min(radius, (height - bodyTop) / 2);
  const start = Math.max(6.15, tabLeft - 6);
  const end = Math.min(width - 1.15 - corner - 3, tabLeft + tabWidth + 6);
  const rise = 2.5;
  const paint = {
    start: start + 4,
    end: end - 4,
    topLeft: 6 + rise,
    topRight: 6,
    bottomLeft: bodyTop + 10,
    bottomRight: bodyTop + 10 - rise,
  };
  // Keep the label between the rounded shoulders, following the painted top edge.
  const labelLeft = paint.start + 18;
  const labelRight = paint.end - 19;
  const paintTop = (paint.topLeft + paint.topRight) / 2;
  const paintBottom = (paint.bottomLeft + paint.bottomRight) / 2;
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
      angle: -Math.atan2(rise, Math.max(1, paint.end - paint.start - 33)) * 180 / Math.PI,
      maxFontSize: Math.max(1, paintBottom - paintTop - 2.5),
    },
  };
}

function buildTaskCardPath(width, height, radius, profile, tab) {
  if (!tab) return buildOutlinePath(width, height, radius, profile);
  const left = 1.15;
  const right = width - left;
  const bottom = height - left;
  const { bodyTop, corner, start, end, rise } = tab;
  // The left corner must meet the tab without doubling back through its wing.
  const topLeftCorner = Math.min(corner, start - left);
  return [
    `M ${start} ${bodyTop}`,
    `L ${start + 7} ${8 + rise} Q ${start + 10} ${1.5 + rise} ${start + 18} ${1.5 + rise}`,
    `Q ${(start + end) / 2} ${.5 + rise / 2} ${end - 19} 1.5 Q ${end - 12} 1.5 ${end - 8} 8 L ${end + 3} ${bodyTop}`,
    buildWavyEdge(end + 3, right - corner, bodyTop, .55, profile.top),
    `Q ${right} ${bodyTop} ${right} ${bodyTop + corner}`,
    `L ${right} ${bottom - corner} Q ${right} ${bottom} ${right - corner} ${bottom}`,
    buildWavyEdge(right - corner, left + corner, bottom, .75, profile.bottom),
    `Q ${left} ${bottom} ${left} ${bottom - corner}`,
    `L ${left} ${bodyTop + topLeftCorner} Q ${left} ${bodyTop} ${left + topLeftCorner} ${bodyTop} L ${start} ${bodyTop} Z`,
  ].join(' ');
}

function createHatchWave(element, svg, base) {
  const trigger = element.querySelector(':scope > .task-open') ?? element;
  const isEditorInput = element.matches('.editor-input');
  const mask = document.createElementNS(svgNamespace, 'mask');
  mask.id = `hatch-mask-${++nextHatchMask}`;
  mask.style.maskType = 'alpha';
  const front = document.createElementNS(svgNamespace, 'circle');
  front.setAttribute('fill', 'url(#hover-hatch-front)');
  mask.append(front);

  const paint = document.createElementNS(svgNamespace, 'path');
  paint.classList.add('hatch-paint');
  paint.setAttribute('mask', `url(#${mask.id})`);
  const border = document.createElementNS(svgNamespace, 'path');
  border.classList.add('hatch-border');
  base.classList.add('hatch-base');
  svg.append(mask, paint, border);

  const motionReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 560;
  let width = 0;
  let height = 0;
  let originX = .5;
  let originY = .5;
  let progress = 0;
  let frame = 0;
  let contact = null;
  let contactEvents = null;
  let releaseTimer = 0;

  const isDisabled = () => trigger.matches(':disabled, [aria-disabled="true"]');

  function clearTouch(cancelMotion = false) {
    contactEvents?.abort();
    contactEvents = null;
    contact = null;
    clearTimeout(releaseTimer);
    releaseTimer = 0;
    element.removeAttribute('data-touch-hatch');
    if (cancelMotion) cancelAnimationFrame(frame);
  }

  function drawFront() {
    const x = width * originX;
    const y = height * originY;
    const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    front.setAttribute('cx', x);
    front.setAttribute('cy', y);
    front.setAttribute('r', progress * (reach + 3) / .86);
  }

  function reveal(x, y, restart = false) {
    if (width === 0 || isDisabled()) return;
    // A quick return continues the visible wave while it is still fading.
    if (restart || Number(getComputedStyle(paint).opacity) < .06) {
      originX = Math.max(0, Math.min(1, x));
      originY = Math.max(0, Math.min(1, y));
      progress = 0;
      drawFront();
    }
    cancelAnimationFrame(frame);
    const from = progress;
    const startedAt = performance.now();

    function step(now) {
      if (isDisabled() || !element.isConnected) {
        clearTouch(true);
        return;
      }
      const elapsed = motionReduced.matches ? 1 : Math.min(1, Math.max(0, (now - startedAt) / duration));
      progress = 1 - (1 - from) * (1 - elapsed) ** 2;
      drawFront();
      if (elapsed < 1) frame = requestAnimationFrame(step);
    }

    if (motionReduced.matches) step(startedAt + duration);
    else if (from < 1) frame = requestAnimationFrame(step);
  }

  function revealMouse(event) {
    if (event.pointerType !== 'mouse' || width === 0) return;
    clearTouch();
    element.dataset.hatchPointer = 'mouse';
    const bounds = element.getBoundingClientRect();
    reveal((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
  }

  trigger.addEventListener('pointerenter', revealMouse);
  trigger.addEventListener('pointermove', (event) => {
    // Hybrid devices can switch back to an already-hovering mouse.
    if (element.dataset.hatchPointer === 'touch') revealMouse(event);
  }, { passive: true });

  if (!isEditorInput) trigger.addEventListener('pointerdown', (event) => {
    if (!['touch', 'pen'].includes(event.pointerType) || !event.isPrimary || event.button !== 0 || width === 0 || isDisabled()) return;
    clearTouch(true);
    element.dataset.hatchPointer = 'touch';
    const bounds = element.getBoundingClientRect();
    contact = { id: event.pointerId, x: event.clientX, y: event.clientY, startedAt: performance.now() };
    reveal((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height, true);
    element.setAttribute('data-touch-hatch', '');

    const inside = (pointer) => {
      const rect = trigger.getBoundingClientRect();
      return pointer.clientX >= rect.left && pointer.clientX <= rect.right
        && pointer.clientY >= rect.top && pointer.clientY <= rect.bottom;
    };
    const movedTooFar = (pointer) => Math.hypot(pointer.clientX - contact.x, pointer.clientY - contact.y) > 12;
    contactEvents = new AbortController();
    const options = { signal: contactEvents.signal, passive: true, capture: true };
    document.addEventListener('pointermove', (pointer) => {
      if (pointer.pointerId !== contact?.id) return;
      if (movedTooFar(pointer) || !inside(pointer)) clearTouch(true);
    }, options);
    document.addEventListener('pointercancel', (pointer) => {
      if (pointer.pointerId === contact?.id) clearTouch(true);
    }, options);
    document.addEventListener('pointerup', (pointer) => {
      if (pointer.pointerId !== contact?.id) return;
      if (movedTooFar(pointer) || !inside(pointer) || isDisabled()) {
        clearTouch(true);
        return;
      }
      const elapsed = performance.now() - contact.startedAt;
      contactEvents.abort();
      contactEvents = null;
      contact = null;
      // A short tap still completes its wave; a hold keeps it until release.
      const tail = motionReduced.matches ? 160 : Math.max(120, duration - elapsed + 120);
      releaseTimer = setTimeout(() => clearTouch(), tail);
    }, options);
    document.addEventListener('scroll', () => clearTouch(true), options);
    window.addEventListener('blur', () => clearTouch(true), options);
    // No pointer capture or preventDefault: native touch scrolling stays intact.
  }, { passive: true });

  trigger.addEventListener('focusin', () => {
    // Touch focus follows pointerdown (or pointerup); it must not restart at centre.
    if (contact || releaseTimer) return;
    if (!isEditorInput && element.dataset.hatchPointer === 'touch' && !trigger.matches(':focus-visible')) return;
    if (!isEditorInput && trigger.matches(':focus-visible')) element.dataset.hatchPointer = 'keyboard';
    reveal(.5, .5);
  });
  return (newWidth, newHeight, outline) => {
    width = newWidth;
    height = newHeight;
    paint.setAttribute('d', outline);
    border.setAttribute('d', outline);
    drawFront();
    if (isEditorInput && progress === 0 && element.matches(':focus-within')) reveal(.5, .5);
  };
}

function updateDrawnOutline(target, box) {
  // Layout dimensions exclude transient press/entrance transforms.
  const width = box?.inlineSize ?? target.offsetWidth;
  const height = box?.blockSize ?? target.offsetHeight;
  if (width < 3 || height < 3) return;
  const state = drawnOutlines.get(target);
  if (!state) return;
  const styles = getComputedStyle(target);
  const radius = Number.parseFloat(styles.getPropertyValue('--outline-radius') || styles.borderTopLeftRadius) || 12;
  const { svg, path, profile, resizeHatch, fold, surfaceClip, surfaceBorder, cardLine, cardTab } = state;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const isCard = target.dataset.outlineShape === 'task-card';
  const tab = isCard && target.querySelector('.today-task-tab');
  const tabHeight = tab?.offsetHeight || 0;
  const tabLeft = tab?.offsetLeft || 0;
  const tabWidth = tab?.offsetWidth || 0;
  const tabGeometry = isCard ? taskCardTabGeometry(width, height, radius, tabHeight, tabLeft, tabWidth) : null;
  if (tabGeometry) {
    const { label } = tabGeometry;
    tab.style.setProperty('--task-tab-label-angle', `${label.angle}deg`);
    tab.style.setProperty('--task-tab-label-x', `${label.centerX - tabLeft - tabWidth / 2}px`);
    tab.style.setProperty('--task-tab-label-y', `${label.centerY - tab.offsetTop - tabHeight / 2}px`);
    tab.style.setProperty('--task-tab-label-padding', `${Math.max(0, (tabWidth - label.width) / 2)}px`);
    tab.style.setProperty('--task-tab-label-max-font', `${label.maxFontSize}px`);
  }
  const outline = target.dataset.outlineShape === 'tag'
    ? buildPaperTagPath(width, height, profile)
    : target.dataset.outlineShape === 'note'
      ? buildPaperNotePath(width, height, profile)
      : isCard
        ? buildTaskCardPath(width, height, radius, profile, tabGeometry)
        : buildOutlinePath(width, height, radius, profile);
  path.setAttribute('d', outline);
  surfaceClip?.setAttribute('d', outline);
  surfaceBorder?.setAttribute('d', outline);
  if (fold) {
    const right = width - 3;
    const size = Math.min(21, width * .075);
    fold.setAttribute('d', `M ${right - size} 3 L ${right} ${3 + size} Q ${right - size * .5} ${size + 1} ${right - size} ${size + 3} Q ${right - size + 2} ${size * .5} ${right - size} 3 Z`);
  }
  if (cardLine) {
    const bodyTop = tabGeometry?.bodyTop ?? 0;
    cardLine.setAttribute('d', buildOutlinePath(width - 9, height - bodyTop - 8, Math.max(8, radius - 4), profile));
    cardLine.setAttribute('transform', `translate(4.5 ${bodyTop + 4})`);
    cardTab.style.display = tabGeometry ? '' : 'none';
    if (tabGeometry) {
      const { start, end, topLeft, topRight, bottomLeft, bottomRight } = tabGeometry.paint;
      const { rise } = tabGeometry;
      cardTab.setAttribute('d', [
        `M ${start} ${bodyTop + 6}`,
        `L ${start + 8} ${10 + rise} Q ${start + 10} ${topLeft} ${start + 16} ${topLeft}`,
        `Q ${(start + end) / 2} ${5 + rise / 2} ${end - 17} ${topRight} Q ${end - 12} ${topRight} ${end - 9} 10`,
        `L ${end + 3} ${bodyTop + 6 - rise} Q ${end + 4} ${bottomRight} ${end} ${bottomRight}`,
        `L ${start + 2} ${bottomLeft} Q ${start - 2} ${bottomLeft} ${start} ${bodyTop + 6} Z`,
      ].join(' '));
    }
  }
  resizeHatch?.(width, height, outline);
}

const drawnOutlineObserver = new ResizeObserver((entries) => {
  for (const entry of entries) updateDrawnOutline(entry.target, entry.borderBoxSize?.[0]);
});

function drawnOutlineElements(root) {
  return [...(root.matches?.(drawnOutlineSelector) ? [root] : []), ...root.querySelectorAll(drawnOutlineSelector)];
}

function observeDrawnOutlines(root) {
  for (const element of drawnOutlineElements(root)) {
    if (drawnOutlines.has(element)) {
      // State changes can alter a tab without changing the overall card size.
      updateDrawnOutline(element);
      drawnOutlineObserver.observe(element);
      continue;
    }
    const svg = document.createElementNS(svgNamespace, 'svg');
    svg.classList.add('drawn-outline');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(svgNamespace, 'path');
    svg.append(path);
    let surfaceClip;
    let surfaceBorder;
    const artwork = element.id === 'task-editor' && element.querySelector('.editor-paper');
    if (artwork) {
      // One path defines the paper edge, its paint clipping and its visible border.
      const defs = document.createElementNS(svgNamespace, 'defs');
      const clip = document.createElementNS(svgNamespace, 'clipPath');
      clip.id = 'editor-surface-clip';
      surfaceClip = document.createElementNS(svgNamespace, 'path');
      clip.append(surfaceClip);
      defs.append(clip);
      const paint = document.createElementNS(svgNamespace, 'g');
      paint.setAttribute('clip-path', 'url(#editor-surface-clip)');
      artwork.classList.replace('editor-paper', 'editor-paper-art');
      artwork.setAttribute('width', '100%');
      artwork.setAttribute('height', '100%');
      paint.append(artwork);
      surfaceBorder = document.createElementNS(svgNamespace, 'path');
      surfaceBorder.classList.add('editor-outline-border');
      svg.append(defs, paint, surfaceBorder);
    }
    let fold;
    if (element.dataset.outlineShape === 'note') {
      fold = document.createElementNS(svgNamespace, 'path');
      fold.classList.add('paper-fold');
      svg.append(fold);
    }
    // Hatching belongs beneath the card's inner contour and opaque status tab.
    const resizeHatch = element.matches('.filled, [data-hover-effect="hatch"]') ? createHatchWave(element, svg, path) : null;
    let cardLine;
    let cardTab;
    if (element.dataset.outlineShape === 'task-card') {
      cardLine = document.createElementNS(svgNamespace, 'path');
      cardLine.classList.add('task-card-line');
      cardTab = document.createElementNS(svgNamespace, 'path');
      cardTab.classList.add('task-card-tab-paint');
      svg.append(cardLine, cardTab);
    }
    drawnOutlines.set(element, { svg, path, fold, surfaceClip, surfaceBorder, cardLine, cardTab, profile: createOutlineProfile(element), resizeHatch });
    element.prepend(svg);
    drawnOutlineObserver.observe(element);
  }
}

function unobserveDrawnOutlines(root) {
  for (const element of drawnOutlineElements(root)) drawnOutlineObserver.unobserve(element);
}
