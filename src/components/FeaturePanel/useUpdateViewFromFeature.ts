import { useEffect } from 'react';
import type { LngLat } from 'maplibre-gl';
import { getFeatureBbox } from '../../services/getCenter';
import { mapCreatedPromise } from '../../services/mapStorage';
import { Feature } from '../../services/types';
import { getMapViewFromHash } from '../App/helpers';
import { useFeatureContext } from '../utils/FeatureContext';
import { useMapStateContext, View } from '../utils/MapStateContext';

const FEATURE_ZOOM = 17;
const PADDING = 20;

// The map is created later than the panel (dynamic import), so on the initial
// url open we have to wait for it - it is the only one who can do the mercator
// math. We only borrow its camera, the move itself goes through setView().
const getBboxView = async (
  feature: Feature,
  getPanelWidth: () => number,
): Promise<View | undefined> => {
  const [w, s, e, n] = getFeatureBbox(feature) ?? [];
  if (w === e && s === n) {
    return undefined; // feature without extent - its center is enough
  }

  const map = await mapCreatedPromise;
  const camera = map.cameraForBounds([w, s, e, n], {
    padding: {
      top: PADDING,
      bottom: PADDING,
      right: PADDING,
      left: getPanelWidth() + PADDING,
    },
    maxZoom: FEATURE_ZOOM,
  });
  if (!camera) {
    return undefined;
  }

  const { lat, lng } = camera.center as LngLat;
  return [camera.zoom.toFixed(2), lat.toFixed(4), lng.toFixed(4)];
};

/** `getPanelWidth` – how much of the map is covered from the left, must be stable */
export const useUpdateViewFromFeature = (getPanelWidth: () => number) => {
  const { feature } = useFeatureContext();
  const { setView } = useMapStateContext();

  useEffect(() => {
    if (!feature?.center) return undefined;
    // clicking a feature on the map keeps the hash (pushFeatureToRouter) - the
    // map must not move in that case, only url/router opens are zoomed
    if (getMapViewFromHash()) return undefined;

    let cancelled = false;
    getBboxView(feature, getPanelWidth).then((bboxView) => {
      if (cancelled) return;

      const [lon, lat] = feature.center.map((deg) => deg.toFixed(4));
      setView(bboxView ?? [`${FEATURE_ZOOM}.00`, lat, lon]);
    });

    return () => {
      cancelled = true;
    };
  }, [feature, setView, getPanelWidth]);
};
