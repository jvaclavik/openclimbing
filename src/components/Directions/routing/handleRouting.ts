import { getDistance } from '../../SearchBox/utils';
import { getGlobalMap, mapIdlePromise } from '../../../services/mapStorage';
import * as maplibregl from 'maplibre-gl';
import { LonLat } from '../../../services/types';
import { Profile, RouterResponse, RoutingResult } from './types';
import { getGraphhopperResults } from './getGraphhopperResults';
import { LineLayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { isMobileModeVanilla } from '../../helpers';

// taken from or inspired by cartes.app, LGPL

const slopeColor = (slope) => {
  if (slope < 0) return '#8f53c1'; // give another color for negative slopes ?
  if (slope < 3) return '#8f53c1';
  // if (slope < 5) return 'yellow';
  if (slope < 7.5) return 'orange';
  if (slope < 12) return 'OrangeRed';
  return 'crimson';
};

const computeSlopeGradient = (geojson) => {
  const coordinates = geojson.features[0].geometry.coordinates;
  const distanceColors = coordinates
    .slice(0, -1)
    .map(([lon, lat, meters], i) => {
      const distance = getDistance([lon, lat], coordinates[i + 1]);
      const elevationDifference = coordinates[i + 1][2] - meters;

      const slope = 100 * (elevationDifference / distance);

      return [distance, elevationDifference];
    });

  // Slopes are quite erratic. We're getting e.g. 16 % for 1.5m at 0.25 of diff,
  // then 0 % for 20 m
  // hence the need to average
  // We can do it every 10 meters
  // Algo : we're splitting to 1m bits, disregarding the possibility that some
  // semgents are < 1m
  // Then averaging them to 10 m segments
  // It's not very efficient but we don't care for this kind of load, feel free :)

  const totalDistance = distanceColors.reduce(
    (memo, next) => memo + next[0],
    0,
  );

  const littles = distanceColors
    .map(([distance, elevationDifference]) =>
      [...new Array(Math.round(distance))].map(
        (el) => (elevationDifference * 100) / Math.round(distance),
      ),
    )
    .flat();

  const chunkSize = 30;
  const averaged = [];
  for (let i = 0; i < littles.length; i += chunkSize) {
    const chunk = littles.slice(i, i + chunkSize);
    const sum = chunk.reduce((memo, next) => memo + next, 0);

    averaged.push(sum / chunkSize);
  }

  return averaged
    .map((slope, i) => [(i * chunkSize) / totalDistance, slopeColor(slope)])
    .flat();
};

const getPaint = (
  mode: Profile,
  result: RouterResponse,
): LineLayerSpecification['paint'] => {
  if (mode === 'walk') {
    return {
      'line-color': '#8f53c1',
      'line-width': 5,
    };
  }

  if (mode === 'car') {
    return {
      'line-width': 5,
      'line-color': 'IndianRed',
    };
  }

  if (mode === 'bike' && result.router.startsWith('BRouter')) {
    return {
      'line-color': '#57bff5',
      'line-width': 5,
      'line-gradient': [
        'interpolate',
        ['linear'],
        ['line-progress'],
        ...computeSlopeGradient(result.geojson),
      ],
    };
  }

  if (mode === 'bike') {
    return {
      'line-color': '#57bff5',
      'line-width': 5,
    };
  }
};

const ROUND_LINE = {
  'line-join': 'round',
  'line-cap': 'round',
} as const;

const SOURCE = 'routing';

const addLayers = (
  map: maplibregl.Map,
  result: RouterResponse,
  mode: Profile,
) => {
  map.addSource(SOURCE, {
    type: 'geojson',
    data: result.geojson,
    lineMetrics: true,
  });

  map.addLayer({
    id: `${SOURCE}-line-casing`,
    type: 'line',
    source: SOURCE,
    layout: ROUND_LINE,
    paint: {
      'line-color': 'white',
      'line-width': 8,
    },
  });

  map.addLayer({
    id: `${SOURCE}-line`,
    type: 'line',
    source: SOURCE,
    layout: ROUND_LINE,
    paint: getPaint(mode, result),
  });
};

const removeLayers = (map: maplibregl.Map) => {
  if (map.getLayer(`${SOURCE}-line`)) {
    map.removeLayer(`${SOURCE}-line`);
  }
  if (map.getLayer(`${SOURCE}-line-casing`)) {
    map.removeLayer(`${SOURCE}-line-casing`);
  }
  if (map.getSource(SOURCE)) {
    map.removeSource(SOURCE);
  }
};

let restoreLayers: (() => void) | undefined;

const removeFromMap = (map: maplibregl.Map) => {
  if (restoreLayers) map.off('styledata', restoreLayers);
  restoreLayers = undefined;
  removeLayers(map);
};

const renderOnMap = (
  map: maplibregl.Map,
  result: RouterResponse,
  mode: Profile,
) => {
  removeFromMap(map);
  // setStyle() (map start, another basemap or theme) drops the route layers
  restoreLayers = () => {
    if (map.getSource(SOURCE)) return;
    try {
      addLayers(map, result, mode);
    } catch {
      // the style is still loading, another styledata event will follow
    }
  };
  restoreLayers();
  map.on('styledata', restoreLayers);
};

let lastRequestId = 0;

/** Removes the route and ignores the pending request, if any. */
export const destroyRouting = () => {
  lastRequestId += 1;
  const map = getGlobalMap();
  if (map) removeFromMap(map);
};

const LAST_MODE_STORAGE_KEY = 'last-directions-mode';
export const getLastMode = () =>
  window.localStorage?.getItem(LAST_MODE_STORAGE_KEY) as Profile;

const fitToResult = (map: maplibregl.Map, { bbox }: RouterResponse) => {
  const { w, s, e, n } = bbox;
  const bounds = new maplibregl.LngLatBounds([w, s], [e, n]);
  const padding = isMobileModeVanilla()
    ? { left: 30, right: 30, bottom: 30, top: 180 }
    : { left: 430, right: 50, top: 80, bottom: 50 };

  const currentBounds = map.getBounds();
  if (
    !currentBounds.contains(bounds.getSouthWest()) ||
    !currentBounds.contains(bounds.getNorthEast())
  ) {
    map.fitBounds(bounds, { padding });
  }
};

/** Returns undefined when a newer request (or destroyRouting) took over. */
export const handleRouting = async (
  mode: Profile,
  points: LonLat[],
  { fitMap = true } = {},
): Promise<RoutingResult | undefined> => {
  if (!mode || !points || points.length < 2) {
    return undefined;
  }
  window.localStorage?.setItem(LAST_MODE_STORAGE_KEY, mode);

  lastRequestId += 1;
  const requestId = lastRequestId;
  try {
    const response = await getGraphhopperResults(mode, points);
    const map = await mapIdlePromise;
    if (requestId !== lastRequestId) return undefined;

    renderOnMap(map, response, mode);
    if (fitMap) fitToResult(map, response);
    return { ...response, mode, points };
  } catch (error) {
    if (requestId !== lastRequestId) return undefined;
    throw error;
  }
};
