import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import { getGlobalMap } from '../../services/mapStorage';
import { LonLat } from '../../services/types';
import { getDirectionsCoordsOption } from '../SearchBox/options/coords';
import { useDirectionsContext } from './DirectionsContext';
import { createTrack, getViaIndexAt, snapToTrack } from './navigation/track';
import { isRouteAt } from './routing/routeLayers';
import { RoutingResult } from './routing/types';
import { usePointsActions } from './useGetOnSubmit';

const MOUSE_TOLERANCE = 6;
const TOUCH_TOLERANCE = 12;
const MIN_DRAG = 5; // px, less is a click

type PointerEvent = maplibregl.MapMouseEvent | maplibregl.MapTouchEvent;
type Drag = { start: maplibregl.Point; index: number; position?: LonLat };

const createHandle = () => {
  const element = document.createElement('div');
  Object.assign(element.style, {
    width: '18px',
    height: '18px',
    boxSizing: 'border-box',
    borderRadius: '50%',
    background: '#fff',
    border: '4px solid #ae2f0c',
    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.4)',
    pointerEvents: 'none', // the map gets the events
  });
  return new maplibregl.Marker({ element });
};

/** Calls onDrop with the new place and its position among the route points. */
const setUpLineDrag = (
  map: maplibregl.Map,
  result: RoutingResult,
  onDrop: (index: number, position: LonLat) => void,
) => {
  const track = createTrack(result);
  const handle = createHandle();
  const canvas = map.getCanvas();
  let drag: Drag | null = null;
  let isHovered = false;

  const snap = ({ lngLat }: PointerEvent) =>
    snapToTrack(track, lngLat.toArray() as LonLat, 0, 0);

  // the route points above the line have their own drag
  const isOnLine = (
    { originalEvent, point }: PointerEvent,
    tolerance: number,
  ) => originalEvent.target === canvas && isRouteAt(map, point, tolerance);

  const hide = () => {
    handle.remove();
    if (isHovered) canvas.style.cursor = '';
    isHovered = false;
  };

  const start = (event: PointerEvent, tolerance: number) => {
    if (!isOnLine(event, tolerance)) return;
    event.preventDefault(); // do not move the map
    const index = getViaIndexAt(track, snap(event).along);
    drag = { start: event.point, index };
  };

  const move = (event: PointerEvent) => {
    if (!drag.position && event.point.dist(drag.start) < MIN_DRAG) return;
    drag.position = event.lngLat.toArray() as LonLat;
    handle.setLngLat(drag.position).addTo(map);
    canvas.style.cursor = 'grabbing';
    isHovered = true;
  };

  const cancel = () => {
    drag = null;
    hide();
  };

  const drop = () => {
    if (!drag) return;
    const { index, position } = drag;
    cancel();
    if (position) onDrop(index, position);
  };

  const onMouseDown = (event: maplibregl.MapMouseEvent) => {
    if (event.originalEvent.button === 0) start(event, MOUSE_TOLERANCE);
  };
  const onMouseMove = (event: maplibregl.MapMouseEvent) => {
    if (drag) {
      move(event);
      return;
    }
    // eg. the map is being moved
    if (event.originalEvent.buttons) return;
    if (isOnLine(event, MOUSE_TOLERANCE)) {
      handle.setLngLat(snap(event).point).addTo(map);
      canvas.style.cursor = 'grab';
      isHovered = true;
    } else if (isHovered) {
      hide();
    }
  };
  const onTouchStart = (event: maplibregl.MapTouchEvent) => {
    if (event.points.length > 1)
      cancel(); // zooming by two fingers
    else start(event, TOUCH_TOLERANCE);
  };
  const onTouchMove = (event: maplibregl.MapTouchEvent) => {
    if (drag) move(event);
  };
  const onMouseOut = () => {
    if (!drag) hide();
  };

  map.on('mousedown', onMouseDown);
  map.on('mousemove', onMouseMove);
  map.on('mouseout', onMouseOut);
  map.on('touchstart', onTouchStart);
  map.on('touchmove', onTouchMove);
  // the pointer may be released outside of the map
  window.addEventListener('mouseup', drop);
  window.addEventListener('touchend', drop);
  window.addEventListener('touchcancel', cancel);

  return () => {
    cancel();
    map.off('mousedown', onMouseDown);
    map.off('mousemove', onMouseMove);
    map.off('mouseout', onMouseOut);
    map.off('touchstart', onTouchStart);
    map.off('touchmove', onTouchMove);
    window.removeEventListener('mouseup', drop);
    window.removeEventListener('touchend', drop);
    window.removeEventListener('touchcancel', cancel);
  };
};

/** Dragging the route line adds a new stop there. */
export const RouteLineDrag = () => {
  const { result, navigating } = useDirectionsContext();
  const { addStopAt } = usePointsActions();
  const addStopAtRef = useRef(addStopAt);
  addStopAtRef.current = addStopAt;

  useEffect(() => {
    const map = getGlobalMap();
    if (!map || navigating || !result?.instructions?.length) return undefined;
    return setUpLineDrag(map, result, (index, position) =>
      addStopAtRef.current(index, getDirectionsCoordsOption(position)),
    );
  }, [navigating, result]);

  return null;
};
