import React, { useRef, useState } from 'react';
import { toInsertIndexAfterRemove } from '../FeaturePanel/Climbing/utils/array';

/**
 * Reordering of rows by a drag handle. Uses pointer events, because the native
 * drag & drop (useDragItems) doesn't work on touch screens.
 */
export const usePointerReorder = (
  onMove: (from: number, to: number) => void,
) => {
  const listRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ from: number; insertAt: number }>(null);

  const getInsertIndex = (clientY: number) =>
    Array.from(listRef.current?.children ?? []).filter((row) => {
      const { top, height } = row.getBoundingClientRect();
      return clientY > top + height / 2;
    }).length;

  const getHandleProps = (index: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag({ from: index, insertAt: index });
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (!drag) return;
      setDrag({ from: drag.from, insertAt: getInsertIndex(e.clientY) });
    },
    onPointerUp: () => {
      if (!drag) return;
      setDrag(null);
      const to = toInsertIndexAfterRemove(drag.from, drag.insertAt);
      if (to !== drag.from) onMove(drag.from, to);
    },
    onPointerCancel: () => setDrag(null),
  });

  const isMoving =
    drag && toInsertIndexAfterRemove(drag.from, drag.insertAt) !== drag.from;

  return {
    listRef,
    getHandleProps,
    cancelDrag: () => setDrag(null),
    draggedIndex: drag?.from,
    /** the dragged row would be placed before this one */
    dropIndex: isMoving ? drag.insertAt : undefined,
  };
};
