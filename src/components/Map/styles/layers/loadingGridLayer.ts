import type { GeoJSONSource, Map as MaplibreMap } from 'maplibre-gl';
import type {
  LayerSpecification,
  StyleSpecification,
} from '@maplibre/maplibre-gl-style-spec';
import countBy from 'lodash/countBy';
import { EMPTY_GEOJSON_SOURCE } from '../../consts';
import { buildGrid, getMissingPieces } from './tileGrid';

// A subtle grid (as in Google Maps) in the parts of the view whose basemap
// tiles haven't loaded yet. It is built only for the missing tiles, because a
// plain background pattern would show through the loaded land as well.
const SOURCE_ID = 'loading-grid';

// translucent mid-gray works on light, dark and satellite backgrounds
const layers: LayerSpecification[] = [
  {
    id: 'loading-grid-area',
    type: 'fill',
    source: SOURCE_ID,
    filter: ['==', '$type', 'Polygon'],
    paint: {
      'fill-color': 'rgba(128, 128, 128, 0.1)',
      'fill-antialias': false,
    },
  },
  {
    id: 'loading-grid-lines',
    type: 'line',
    source: SOURCE_ID,
    filter: ['==', '$type', 'LineString'],
    paint: { 'line-color': 'rgba(128, 128, 128, 0.22)', 'line-width': 1 },
  },
];

let basemapSourceId: string | undefined;
let currentPieces = '';

/** The tiled source most layers draw from, ie. not contours or hillshade. */
const findBasemapSourceId = ({ layers: all, sources }: StyleSpecification) => {
  const counts = countBy(
    all.flatMap((layer) => ('source' in layer ? [layer.source] : [])),
  );
  return Object.keys(counts)
    .filter((id) => ['vector', 'raster'].includes(sources[id]?.type))
    .sort((a, b) => counts[b] - counts[a])[0];
};

// Call before overlays are added, so that the basemap source is found.
export const addLoadingGrid = (style: StyleSpecification) => {
  basemapSourceId = findBasemapSourceId(style);
  if (!basemapSourceId) return;

  style.sources[SOURCE_ID] = EMPTY_GEOJSON_SOURCE;
  // right above the background, so arriving tiles draw over it
  const backgroundIndex = style.layers.findIndex(
    ({ type }) => type === 'background',
  );
  style.layers.splice(backgroundIndex + 1, 0, ...layers);
};

const updateGrid = (map: MaplibreMap) => {
  const grid = map.getSource<GeoJSONSource>(SOURCE_ID);
  const tileManager = basemapSourceId && map.style.tileManagers[basemapSourceId]; // prettier-ignore
  if (!grid || !tileManager) return;

  // below minzoom there is nothing to wait for
  const isRequested = map.getZoom() >= (tileManager.getSource().minzoom ?? 0);
  const pieces = isRequested
    ? getMissingPieces(
        map.coveringTiles({ tileSize: 512 }).map((tile) => tile.canonical),
        tileManager.getVisibleCoordinates().map((tile) => tile.canonical),
      )
    : [];

  const serialized = JSON.stringify(pieces);
  if (serialized === currentPieces) return;
  currentPieces = serialized;
  grid.setData(buildGrid(pieces));
};

const mapsWithListeners = new WeakSet<MaplibreMap>();

export const setUpLoadingGrid = (map: MaplibreMap) => {
  currentPieces = ''; // setStyle() has emptied the source

  if (mapsWithListeners.has(map)) return;
  mapsWithListeners.add(map);

  // `render` comes after every camera move and arrived tile, when the map has
  // already decided which tiles it draws
  map.on('render', () => updateGrid(map));
};
