export type Snap = 'quarter' | 'half' | 'full';

export type SnapOffsets = Record<Snap, number>;

const SNAPS: Snap[] = ['full', 'half', 'quarter'];

export const HALF_RATIO = 0.5;
/** Collapsed peek: puller + feature title row (not a % of the sheet). */
export const QUARTER_PEEK_PX = 62;

export const FLING_VELOCITY = 0.4; // px/ms

export const DRAWER_MOTION = '260ms cubic-bezier(0.22, 1, 0.36, 1)';
export const DRAWER_TRANSITION = `transform ${DRAWER_MOTION}`;

/** How far the sheet is pushed down in each position (0 = full height). */
export const getSnapOffsets = (
  sheetHeight: number,
  peekHeight = QUARTER_PEEK_PX,
): SnapOffsets => ({
  full: 0,
  half: Math.round(sheetHeight * (1 - HALF_RATIO)),
  quarter: Math.max(0, sheetHeight - peekHeight),
});

/** Tap on the puller: expand one step, or collapse full → half. */
export const nextSnapOnPullerTap = (snap: Snap): Snap => {
  if (snap === 'quarter') return 'half';
  if (snap === 'half') return 'full';
  return 'half';
};

export const pickSnap = (
  offset: number,
  velocity: number,
  offsets: SnapOffsets,
): Snap => {
  const positions = SNAPS.map((snap) => [snap, offsets[snap]] as const);

  // a flick moves one position in the direction of the gesture, however short
  if (Math.abs(velocity) > FLING_VELOCITY) {
    const ahead = positions
      .filter(([, y]) => (velocity > 0 ? y > offset + 1 : y < offset - 1))
      .sort(([, a], [, b]) => (velocity > 0 ? a - b : b - a));
    if (ahead.length) {
      return ahead[0][0];
    }
  }

  const [closest] = positions.reduce((best, position) =>
    Math.abs(position[1] - offset) < Math.abs(best[1] - offset) ? position : best,
  ); // prettier-ignore
  return closest;
};

/** Instant transform – transition must already be off (see disableTransition). */
export const applyOffset = (sheet: HTMLElement, offset: number) => {
  // whole pixels – subpixel transforms force extra raster work on iOS
  sheet.style.transform = `translate3d(0, ${Math.round(offset)}px, 0)`;
};

export const disableTransition = (sheet: HTMLElement) => {
  sheet.style.transition = 'none';
};

export const enableTransition = (sheet: HTMLElement) => {
  sheet.style.transition = DRAWER_TRANSITION;
};

/** Animate to a snap position. */
export const animateToOffset = (sheet: HTMLElement | null, offset: number) => {
  if (!sheet) return;
  enableTransition(sheet);
  applyOffset(sheet, offset);
};

/**
 * All vertically scrollable elements under the finger, innermost first. Every
 * one matters – any of them may be what the native scroll is moving.
 */
export const findScrollers = (
  target: EventTarget | null,
  root: HTMLElement,
): Element[] => {
  const scrollers: Element[] = [];
  // Element, not HTMLElement – the finger may land on an SVG icon or chart
  let element = target instanceof Element ? target : null;

  while (element && root.contains(element)) {
    // cheap size check first, getComputedStyle only for real candidates
    if (element.scrollHeight > element.clientHeight) {
      const { overflowY } = getComputedStyle(element);
      if (overflowY === 'auto' || overflowY === 'scroll') {
        scrollers.push(element);
      }
    }
    element = element.parentElement;
  }

  return scrollers;
};
