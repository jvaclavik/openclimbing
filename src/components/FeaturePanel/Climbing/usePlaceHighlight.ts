import * as maplibregl from 'maplibre-gl';
import { useContext, useEffect, useRef } from 'react';
import { getGlobalMap } from '../../../services/mapStorage';
import { Feature } from '../../../services/types';
import { listenLongPress } from '../../Directions/listenLongPress';
import { isMobileModeVanilla, useMobileMode } from '../../helpers';
import { DrawerContext } from '../../utils/Drawer';
import { HALF_RATIO } from '../../utils/drawerSnap';
import { useFeatureContext } from '../../utils/FeatureContext';
import { getPreviewFeatures } from '../../utils/preview';

/** Moves the map only when some of the places are not above the half drawer. */
const showAboveDrawer = (places: Feature[]) => {
  const map = getGlobalMap();
  if (!map || !places.length) return;

  const { clientWidth, clientHeight } = map.getContainer();
  const bottom = clientHeight * HALF_RATIO + 30;
  const isVisible = places.every(({ center }) => {
    const { x, y } = map.project(center as [number, number]);
    return (
      x > 20 && x < clientWidth - 20 && y > 90 && y < clientHeight - bottom
    );
  });
  if (isVisible) return;

  const bounds = new maplibregl.LngLatBounds();
  places.forEach(({ center }) => bounds.extend(center as [number, number]));
  map.fitBounds(bounds, {
    padding: { left: 50, right: 50, top: 100, bottom },
    maxZoom: 16,
    duration: 500,
  });
};

/**
 * Highlights the places on the map – on hover, or by a long press on touch
 * devices, where it stays until the next long press.
 */
export const usePlaceHighlight = <T extends HTMLElement>(places: Feature[]) => {
  const ref = useRef<T>(null);
  const mobileMode = useMobileMode();
  const { preview, setPreview } = useFeatureContext();
  const drawer = useContext(DrawerContext);

  const targets = places.filter(({ center }) => center);
  const highlighted = getPreviewFeatures(preview);
  const isHighlighted =
    targets.length > 0 &&
    targets.length === highlighted.length &&
    targets.every((place) => highlighted.includes(place));

  const show = () => setPreview(targets.length === 1 ? targets[0] : targets);
  const hide = () => setPreview(null);

  const onLongPress = () => {
    if (isHighlighted) {
      hide();
      return;
    }
    show();
    if (isMobileModeVanilla()) {
      drawer?.uncoverMap(ref.current);
      showAboveDrawer(targets);
    }
  };
  const onLongPressRef = useRef(onLongPress);
  onLongPressRef.current = onLongPress;

  useEffect(
    () =>
      listenLongPress(ref.current, () => onLongPressRef.current(), {
        isTouchOnly: true, // the right button opens the menu of the link
      }),
    [],
  );

  return {
    ref,
    isHighlighted,
    // a phone sends the mouse events after a tap as well
    onMouseEnter: mobileMode ? undefined : show,
    onMouseLeave: mobileMode ? undefined : hide,
    draggable: mobileMode ? false : undefined,
  };
};
