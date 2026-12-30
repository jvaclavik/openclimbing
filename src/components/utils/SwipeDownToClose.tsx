import styled from '@emotion/styled';
import React, { useEffect, useRef, useState } from 'react';

/** px, the toast is near the edge, so there is not much room for the finger */
const CLOSE_DISTANCE = 24;
const LEAVE_MS = 150;

// The browser would take the vertical gesture over. The text of an alert is
// scrollable, so it needs its own rule.
const Sheet = styled.div`
  &,
  & * {
    touch-action: none;
  }
`;

type Props = {
  onClose: () => void;
  children: React.ReactNode;
};

type Swipe = { pointerId: number; y: number; distance: number };

/** Follows the finger downwards. A mouse can still select the text. */
export const SwipeDownToClose = ({ onClose, children }: Props) => {
  const swipe = useRef<Swipe | null>(null);
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!isLeaving) return undefined;
    const timeout = setTimeout(() => onCloseRef.current(), LEAVE_MS);
    return () => clearTimeout(timeout); // it would close the next toast
  }, [isLeaving]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' || !e.isPrimary || isLeaving) return;
    swipe.current = {
      pointerId: e.pointerId,
      y: e.clientY,
      distance: 0,
    };
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (swipe.current?.pointerId !== e.pointerId) return;
    swipe.current.distance = Math.max(0, e.clientY - swipe.current.y);
    setOffset(swipe.current.distance);
  };

  // also when cancelled, eg. the finger has left the screen
  const finish = (e: React.PointerEvent) => {
    if (swipe.current?.pointerId !== e.pointerId) return;
    const { distance } = swipe.current;
    swipe.current = null;
    setIsDragging(false);

    if (distance > CLOSE_DISTANCE) {
      setIsLeaving(true);
    } else {
      setOffset(0);
    }
  };

  return (
    <Sheet
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      style={{
        transform: isLeaving
          ? 'translateY(calc(100% + 32px))'
          : `translateY(${offset}px)`,
        opacity: isLeaving ? 0 : 1,
        transition: isDragging
          ? 'none'
          : `transform ${LEAVE_MS}ms ease-out, opacity ${LEAVE_MS}ms ease-out`,
      }}
    >
      {children}
    </Sheet>
  );
};
