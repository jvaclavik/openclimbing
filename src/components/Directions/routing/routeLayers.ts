import type * as maplibregl from 'maplibre-gl';
import type {
  ExpressionSpecification,
  LineLayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import { getDistance } from '../../../helpers/getDistance';
import { getTurnArrows } from './turnArrows';
import { Profile, RouterResponse } from './types';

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

const ROUTE_COLOR: Record<Profile, string> = {
  car: '#0f5bff',
  bike: '#0077c8',
  walk: '#7a22e6',
};
const ARROW_OUTLINE = '#1c2541';

/** Width in pixels growing with the zoom, as the roads do. */
const getWidth = (scale: number, extra = 0): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  10,
  4.5 * scale + extra,
  14,
  6 * scale + extra,
  17,
  10 * scale + extra,
  19,
  14 * scale + extra,
];

const getPaint = (
  mode: Profile,
  result: RouterResponse,
): LineLayerSpecification['paint'] => ({
  'line-color': ROUTE_COLOR[mode],
  'line-width': getWidth(1),
  ...(mode === 'bike' && result.router.startsWith('BRouter')
    ? {
        'line-gradient': [
          'interpolate',
          ['linear'],
          ['line-progress'],
          ...computeSlopeGradient(result.geojson),
        ] as unknown as ExpressionSpecification,
      }
    : {}),
});

const ROUND_LINE = {
  'line-join': 'round',
  'line-cap': 'round',
} as const;

const SOURCE = 'routing';
const ARROWS_SOURCE = 'routing-arrows';
const ARROW_HEAD = 'routing-arrow-head';
const ARROWS_MIN_ZOOM = 14.5;
const LAYERS = [
  'routing-line-casing',
  'routing-line',
  'routing-arrow-casing',
  'routing-arrow-head',
  'routing-arrow',
];

const createArrowHead = () => {
  const size = 80;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  context.beginPath();
  context.moveTo(40, 10);
  context.lineTo(70, 62);
  context.lineTo(10, 62);
  context.closePath();
  context.lineJoin = 'round';
  context.lineWidth = 12;
  context.strokeStyle = ARROW_OUTLINE;
  context.stroke();
  context.fillStyle = '#fff';
  context.fill();
  return context.getImageData(0, 0, size, size);
};

const SHAPES = ['line', 'fill', 'fill-extrusion', 'raster'];

/** Keeps the labels readable, but the route must not hide behind buildings. */
const getLayerAbove = (map: maplibregl.Map) => {
  const { layers } = map.getStyle();
  const lastShape = layers.reduce(
    (last, { type }, i) => (SHAPES.includes(type) ? i : last),
    -1,
  );
  return layers.slice(lastShape + 1).find(({ type }) => type === 'symbol')?.id;
};

const addArrows = (
  map: maplibregl.Map,
  result: RouterResponse,
  mode: Profile,
  beforeId?: string,
) => {
  if (!map.hasImage(ARROW_HEAD)) {
    map.addImage(ARROW_HEAD, createArrowHead(), { pixelRatio: 2 });
  }
  map.addSource(ARROWS_SOURCE, {
    type: 'geojson',
    data: getTurnArrows(result, mode),
  });
  const shaft: Omit<LineLayerSpecification, 'id'> = {
    type: 'line',
    source: ARROWS_SOURCE,
    minzoom: ARROWS_MIN_ZOOM,
    filter: ['==', ['geometry-type'], 'LineString'],
  };

  map.addLayer(
    {
      ...shaft,
      id: 'routing-arrow-casing',
      layout: ROUND_LINE,
      paint: { 'line-color': ARROW_OUTLINE, 'line-width': getWidth(0.5, 3) },
    },
    beforeId,
  );
  map.addLayer(
    {
      id: 'routing-arrow-head',
      type: 'symbol',
      source: ARROWS_SOURCE,
      minzoom: ARROWS_MIN_ZOOM,
      filter: ['==', ['geometry-type'], 'Point'],
      layout: {
        'icon-image': ARROW_HEAD,
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          14,
          0.35,
          17,
          0.6,
          19,
          0.85,
        ],
        'icon-rotate': ['get', 'bearing'],
        'icon-rotation-alignment': 'map',
        'icon-pitch-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    },
    beforeId,
  );
  map.addLayer(
    {
      ...shaft,
      id: 'routing-arrow',
      layout: { 'line-join': 'round', 'line-cap': 'butt' },
      paint: { 'line-color': '#fff', 'line-width': getWidth(0.5) },
    },
    beforeId,
  );
};

export const addLayers = (
  map: maplibregl.Map,
  result: RouterResponse,
  mode: Profile,
) => {
  const beforeId = getLayerAbove(map);
  map.addSource(SOURCE, {
    type: 'geojson',
    data: result.geojson,
    lineMetrics: true,
  });
  map.addLayer(
    {
      id: 'routing-line-casing',
      type: 'line',
      source: SOURCE,
      layout: ROUND_LINE,
      paint: { 'line-color': 'white', 'line-width': getWidth(1, 4) },
    },
    beforeId,
  );
  map.addLayer(
    {
      id: 'routing-line',
      type: 'line',
      source: SOURCE,
      layout: ROUND_LINE,
      paint: getPaint(mode, result),
    },
    beforeId,
  );
  addArrows(map, result, mode, beforeId);
};

export const hasLayers = (map: maplibregl.Map) => !!map.getSource(SOURCE);

/** Is the route line drawn within the tolerance (in pixels) from the point? */
export const isRouteAt = (
  map: maplibregl.Map,
  { x, y }: maplibregl.Point,
  tolerance: number,
) =>
  !!map.getLayer('routing-line') &&
  map.queryRenderedFeatures(
    [
      [x - tolerance, y - tolerance],
      [x + tolerance, y + tolerance],
    ],
    { layers: ['routing-line'] },
  ).length > 0;

export const removeLayers = (map: maplibregl.Map) => {
  LAYERS.filter((id) => map.getLayer(id)).forEach((id) => map.removeLayer(id));
  [SOURCE, ARROWS_SOURCE]
    .filter((id) => map.getSource(id))
    .forEach((id) => map.removeSource(id));
};
