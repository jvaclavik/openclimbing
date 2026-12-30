const LONG_PRESS_MS = 500;

/** px, a larger move is a drag */
export const LONG_PRESS_TOLERANCE = 8;

export type ScreenPosition = { left: number; top: number };

/** Long press by a finger, or the right mouse button. */
export const listenLongPress = (
  element: HTMLElement,
  onLongPress: (position: ScreenPosition) => void,
  { isTouchOnly = false } = {},
) => {
  let timeout: ReturnType<typeof setTimeout>;
  let start: ScreenPosition | null = null;
  let isPressed = false;
  let isMouse = false;

  const cancel = () => {
    clearTimeout(timeout);
    start = null;
  };

  const onPointerDown = (event: PointerEvent) => {
    cancel();
    isPressed = false;
    isMouse = event.pointerType === 'mouse';
    // a held mouse button is the beginning of a drag
    if (isMouse || !event.isPrimary) return;
    const position = { left: event.clientX, top: event.clientY };
    start = position;
    timeout = setTimeout(() => {
      cancel();
      isPressed = true;
      onLongPress(position);
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!start) return;
    const distance = Math.hypot(
      event.clientX - start.left,
      event.clientY - start.top,
    );
    if (distance >= LONG_PRESS_TOLERANCE) cancel();
  };

  const onContextMenu = (event: MouseEvent) => {
    if (isTouchOnly && isMouse) return;
    event.preventDefault();
    cancel();
    if (isPressed) return; // Android sends it for a long press as well
    isPressed = true;
    onLongPress({ left: event.clientX, top: event.clientY });
  };

  // the released finger would click to the menu, which has just opened there
  const onTouchEnd = (event: TouchEvent) => {
    if (isPressed && event.cancelable) event.preventDefault();
  };

  element.style.setProperty('-webkit-touch-callout', 'none');
  element.style.userSelect = 'none';
  element.addEventListener('pointerdown', onPointerDown);
  element.addEventListener('pointermove', onPointerMove);
  element.addEventListener('pointerup', cancel);
  element.addEventListener('pointercancel', cancel);
  element.addEventListener('contextmenu', onContextMenu);
  element.addEventListener('touchend', onTouchEnd, { passive: false });

  return () => {
    cancel();
    element.removeEventListener('pointerdown', onPointerDown);
    element.removeEventListener('pointermove', onPointerMove);
    element.removeEventListener('pointerup', cancel);
    element.removeEventListener('pointercancel', cancel);
    element.removeEventListener('contextmenu', onContextMenu);
    element.removeEventListener('touchend', onTouchEnd);
  };
};
