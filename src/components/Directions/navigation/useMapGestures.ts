import { useCallback, useEffect, useRef } from 'react';
import { getGlobalMap } from '../../../services/mapStorage';

type GestureEvent = { originalEvent?: Event };

/** What the user has set by the gesture, without what it left alone. */
export type ViewChange = { zoom?: number; pitch?: number };

type Listeners = {
  /** the user wants to see another place */
  onPan: () => void;
  onMove: () => void;
  onEnd: (change: ViewChange) => void;
};

const isKeyboardPan = (event: Event) =>
  event instanceof KeyboardEvent &&
  event.key.startsWith('Arrow') &&
  !event.shiftKey; // that rotates

/**
 * Tells moving of the map from zooming and tilting, which are done by two
 * fingers. These always move the map a little as well.
 */
export const useMapGestures = (listeners: Listeners) => {
  const listenersRef = useRef(listeners);
  listenersRef.current = listeners;
  const isMovingRef = useRef(false);
  const touchesRef = useRef(0);

  useEffect(() => {
    const map = getGlobalMap();
    if (!map) return undefined;
    /** fingers used in the current gesture */
    let maxTouches = 0;
    let changed = { zoom: false, pitch: false };

    const onTouch = ({ originalEvent }: { originalEvent: TouchEvent }) => {
      const { length } = originalEvent.touches;
      if (touchesRef.current === 0) maxTouches = 0;
      maxTouches = Math.max(maxTouches, length);
      touchesRef.current = length;
    };
    const onMove = ({ originalEvent }: GestureEvent) => {
      // only gestures and map buttons have the original event
      if (!originalEvent) return;
      isMovingRef.current = true;
      listenersRef.current.onMove();
      if (isKeyboardPan(originalEvent)) listenersRef.current.onPan();
    };
    const onDrag = ({ originalEvent }: GestureEvent) => {
      if (!originalEvent) return;
      const isMouse = originalEvent instanceof MouseEvent;
      if (isMouse || maxTouches < 2) listenersRef.current.onPan();
    };
    const onZoom = ({ originalEvent }: GestureEvent) => {
      if (originalEvent) changed.zoom = true;
    };
    const onPitch = ({ originalEvent }: GestureEvent) => {
      if (originalEvent) changed.pitch = true;
    };
    const onMoveEnd = ({ originalEvent }: GestureEvent) => {
      if (!originalEvent) return;
      isMovingRef.current = false;
      const { zoom, pitch } = changed;
      changed = { zoom: false, pitch: false };
      listenersRef.current.onEnd({
        ...(zoom ? { zoom: map.getZoom() } : {}),
        ...(pitch ? { pitch: map.getPitch() } : {}),
      });
    };

    map.on('touchstart', onTouch);
    map.on('touchend', onTouch);
    map.on('touchcancel', onTouch);
    map.on('move', onMove);
    map.on('drag', onDrag);
    map.on('zoom', onZoom);
    map.on('pitch', onPitch);
    map.on('moveend', onMoveEnd);
    return () => {
      map.off('touchstart', onTouch);
      map.off('touchend', onTouch);
      map.off('touchcancel', onTouch);
      map.off('move', onMove);
      map.off('drag', onDrag);
      map.off('zoom', onZoom);
      map.off('pitch', onPitch);
      map.off('moveend', onMoveEnd);
    };
  }, []);

  /** Any animation of the camera would end the gesture. */
  return useCallback(() => isMovingRef.current || touchesRef.current > 0, []);
};
