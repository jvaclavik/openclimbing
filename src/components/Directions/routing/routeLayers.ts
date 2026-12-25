import type * as maplibregl from 'maplibre-gl';
import type {
  ExpressionSpecification,
  LineLayerSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import { SlopeStop } from '../slopes';
import { getTurnArrows } from './turnArrows';
import { Profile, RouterResponse } from './types';

const ROUTE_COLOR: Record<Profile, string> = {
  car: '#0f5bff',
  bike: '#0077c8',
  walk: '#7a22e6',
};
const WRONG_WAY_COLOR = '#d0021b';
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

export type RouteLook = {
  /** the user does not follow the route */
  isWrongWay: boolean;
  /** climbs and descents to be highlighted */
  slopes: SlopeStop[] | null;
};

const getGradient = ({ isWrongWay, slopes }: RouteLook) =>
  slopes && !isWrongWay
    ? ([
        'interpolate',
        ['linear'],
        ['line-progress'],
        ...slopes.flatMap(({ ratio, color }) => [ratio, color]),
      ] as unknown as ExpressionSpecification)
    : undefined;

const getColor = (mode: Profile, { isWrongWay }: RouteLook) =>
  isWrongWay ? WRONG_WAY_COLOR : ROUTE_COLOR[mode];

export const updateLook = (
  map: maplibregl.Map,
  mode: Profile,
  look: RouteLook,
) => {
  if (!map.getLayer('routing-line')) return;
  map.setPaintProperty('routing-line', 'line-color', getColor(mode, look));
  map.setPaintProperty('routing-line', 'line-gradient', getGradient(look));
};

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
  look: RouteLook,
) => {
  const beforeId = getLayerAbove(map);
  const gradient = getGradient(look);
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
      paint: {
        'line-color': getColor(mode, look),
        'line-width': getWidth(1),
        ...(gradient ? { 'line-gradient': gradient } : {}),
      },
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
