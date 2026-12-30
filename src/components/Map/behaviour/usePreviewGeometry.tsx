import type { Map } from 'maplibre-gl';
import { useEffect } from 'react';
import { Feature, isLineString, isPolygon } from '../../../services/types';
import {
  fetchWayGeometry,
  WayGeometry,
} from '../../../services/osm/fetchWayGeometry';
import { useFeatureContext } from '../../utils/FeatureContext';
import { getPreviewFeatures } from '../../utils/preview';
import { PREVIEW_MARKER } from './usePreviewMarker';

const SOURCE_ID = 'preview-geometry';
const FILL_LAYER_ID = 'preview-geometry-fill';
const CASING_LAYER_ID = 'preview-geometry-casing';
const LINE_LAYER_ID = 'preview-geometry-line';

const hasCoordinates = (geometry: Feature['geometry']) =>
  (isLineString(geometry) && geometry.coordinates?.length > 1) ||
  (isPolygon(geometry) && geometry.coordinates?.[0]?.length > 3);

const getGeometry = async (
  preview: Feature,
): Promise<WayGeometry | undefined> => {
  if (hasCoordinates(preview.geometry)) {
    return preview.geometry as WayGeometry;
  }
  if (preview.osmMeta?.type === 'way') {
    return fetchWayGeometry(preview.osmMeta.id);
  }
  return undefined;
};

const removeGeometry = (map: Map) => {
  try {
    [LINE_LAYER_ID, CASING_LAYER_ID, FILL_LAYER_ID].forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
    });
    if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
  } catch {
    // style is being swapped – it drops our layers anyway
  }
};

const showGeometries = (map: Map, geometries: WayGeometry[]) => {
  removeGeometry(map);
  map.addSource(SOURCE_ID, {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: geometries.map((geometry) => ({
        type: 'Feature',
        geometry,
        properties: {},
      })),
    },
  });
  map.addLayer({
    id: FILL_LAYER_ID,
    type: 'fill',
    source: SOURCE_ID,
    filter: ['==', ['geometry-type'], 'Polygon'],
    paint: { 'fill-color': PREVIEW_MARKER.color, 'fill-opacity': 0.2 },
  });
  map.addLayer({
    id: CASING_LAYER_ID,
    type: 'line',
    source: SOURCE_ID,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#fff', 'line-width': 7, 'line-opacity': 0.8 },
  });
  map.addLayer({
    id: LINE_LAYER_ID,
    type: 'line',
    source: SOURCE_ID,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': PREVIEW_MARKER.color, 'line-width': 4 },
  });
};

// Hovering a way (in member lists, related places, objects around, …)
// highlights its real shape on the map, not only the center pin.
export const usePreviewGeometry = (map: Map) => {
  const { preview } = useFeatureContext();

  useEffect(() => {
    if (!map || !preview) {
      return undefined;
    }

    let cancelled = false;
    Promise.all(getPreviewFeatures(preview).map(getGeometry)).then((all) => {
      const geometries = all.filter(Boolean);
      if (cancelled || !geometries.length) return;
      try {
        showGeometries(map, geometries);
      } catch {
        // style not loaded yet – the pin is still shown
      }
    });

    return () => {
      cancelled = true;
      removeGeometry(map);
    };
  }, [map, preview]);
};
