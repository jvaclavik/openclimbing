import type { Map } from 'maplibre-gl';
import type {
  ExpressionSpecification,
  LayerSpecification,
  StyleSpecification,
} from '@maplibre/maplibre-gl-style-spec';

// Low-detail country borders and coastlines served from our own origin (see
// scripts/build-world-outlines.mjs). They load long before the basemap tiles,
// so the user can orient themselves (and pan to the right crag) while the
// basemap is still loading. Once the basemap tiles of the view have loaded,
// they fade out. Panning to a not-yet-loaded place shows them again.
const SOURCE_ID = 'world-outlines';
const LAYER_ID = 'world-outlines';

// Shown at every zoom while loading – the simplified geometry is off by up to
// ~0.5 km for borders (~2 km for coasts), still good enough to find the place,
// but it shouldn't stand out when zoomed in, so it fades gradually.
const LOADING_OPACITY: ExpressionSpecification = [
  'interpolate',
  ['linear'],
  ['zoom'],
  8,
  0.8,
  12,
  0.25,
  15,
  0.12,
];
const LOADED_OPACITY = 0;

const worldOutlinesLayer: LayerSpecification = {
  id: LAYER_ID,
  type: 'line',
  source: SOURCE_ID,
  layout: { 'line-join': 'round' },
  paint: {
    'line-color': '#8c7b93',
    'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.8, 8, 1.6],
    'line-opacity': LOADING_OPACITY,
    'line-opacity-transition': { duration: 400, delay: 0 },
  },
};

// Area layers – lakes, seas, forests or a satellite image would hide the
// outlines, so they go right above the last of them (and so mostly below roads
// and labels).
const AREA_LAYER_TYPES = ['background', 'fill', 'raster', 'hillshade'];

let basemapSourceIds: string[] = [];

// Call before overlays are added, so that only basemap sources are collected.
export const addWorldOutlines = (style: StyleSpecification) => {
  basemapSourceIds = [
    ...new Set(
      style.layers.flatMap((layer) =>
        'source' in layer ? [layer.source] : [],
      ),
    ),
  ];

  style.sources[SOURCE_ID] = {
    type: 'geojson',
    data: `${window.location.origin}/data/world-outlines.json`,
    maxzoom: 10,
    tolerance: 0.5,
  };

  const lastAreaIndex = style.layers.findLastIndex((layer) =>
    AREA_LAYER_TYPES.includes(layer.type),
  );
  style.layers.splice(lastAreaIndex + 1, 0, worldOutlinesLayer);
};

const isBasemapLoaded = (map: Map) =>
  basemapSourceIds.every((id) => !map.getSource(id) || map.isSourceLoaded(id));

const updateVisibility = (map: Map) => {
  if (!map.getLayer(LAYER_ID)) return;

  const opacity = isBasemapLoaded(map) ? LOADED_OPACITY : LOADING_OPACITY;
  const current = map.getPaintProperty(LAYER_ID, 'line-opacity');
  if (JSON.stringify(current) !== JSON.stringify(opacity)) {
    map.setPaintProperty(LAYER_ID, 'line-opacity', opacity);
  }
};

const mapsWithListeners = new WeakSet<Map>();

// `dataloading` fires when new tiles are requested (pan/zoom to an unloaded
// place), `data` when they arrive; `idle` is a safety net.
export const setUpWorldOutlinesVisibility = (map: Map) => {
  updateVisibility(map); // setStyle() resets the paint to LOADING_OPACITY

  if (mapsWithListeners.has(map)) return;
  mapsWithListeners.add(map);

  const listener = () => updateVisibility(map);
  map.on('dataloading', listener);
  map.on('data', listener);
  map.on('idle', listener);
};
