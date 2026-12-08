import { useEffect, useMemo, useRef } from 'react';
import type { FeatureCollection } from 'geojson';
import type {
  GeoJSONSource,
  LngLatBoundsLike,
  MapLayerMouseEvent,
} from 'maplibre-gl';
import type { LayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { getGlobalMap } from '../../services/mapStorage';
import { useMapInstance } from './useMapInstance';
import { hasErrors } from '../../services/recent-changes/validateTags';
import type { RecentChange } from '../../services/recent-changes/types';
import { ACTION_COLORS, ERROR_COLOR } from './helpers';
import { isMobileModeVanilla } from '../helpers';
import { getFeaturePanelWidth } from '../utils/featurePanelWidth';
import {
  RECENT_CHANGES_HALO_LAYER_ID as HALO_LAYER_ID,
  RECENT_CHANGES_POINTS_LAYER_ID as POINTS_LAYER_ID,
  RECENT_CHANGES_SOURCE_ID as SOURCE_ID,
} from './mapConsts';

const OSM_TYPE_DIGIT = { node: 0, way: 1, relation: 4 };

// same encoding as the vector tiles (convertOsmIdToMapId)
const toMapId = (change: RecentChange) =>
  change.osmId * 10 + OSM_TYPE_DIGIT[change.osmType];

const HIGHLIGHTED = [
  'any',
  ['boolean', ['feature-state', 'hover'], false],
  ['boolean', ['feature-state', 'selected'], false],
];

// Each point is a single image (dot, border and the plus of added elements):
// separate layers for the plus would draw it over the dots stacked above.
const PIXEL_RATIO = 2;
const IMAGE_SIZE = 28;
const DOT_RADIUS = 10.5;
type Action = RecentChange['action'];
const ACTIONS: Action[] = ['create', 'modify', 'delete'];

const getImageId = (action: Action, error: boolean) =>
  `recent-changes-${action}${error ? '-error' : ''}`;

const createDotImage = (action: Action, error: boolean) => {
  const size = IMAGE_SIZE * PIXEL_RATIO;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(PIXEL_RATIO, PIXEL_RATIO);
  const center = IMAGE_SIZE / 2;

  ctx.beginPath();
  ctx.arc(center, center, DOT_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = ACTION_COLORS[action];
  ctx.fill();
  ctx.lineWidth = error ? 3.5 : 2.5;
  ctx.strokeStyle = error ? ERROR_COLOR : '#ffffff';
  ctx.stroke();

  if (action === 'create') {
    const arm = 5;
    ctx.beginPath();
    ctx.moveTo(center, center - arm);
    ctx.lineTo(center, center + arm);
    ctx.moveTo(center - arm, center);
    ctx.lineTo(center + arm, center);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }
  return ctx.getImageData(0, 0, size, size);
};

const DOT_IMAGES = ACTIONS.flatMap((action) =>
  [false, true].map((error) => ({ action, error })),
);

const ICON_SIZE = [
  'interpolate',
  ['linear'],
  ['zoom'],
  3,
  0.55,
  12,
  0.8,
  17,
  1.1,
];

const LAYERS: LayerSpecification[] = [
  {
    id: HALO_LAYER_ID,
    type: 'circle',
    source: SOURCE_ID,
    paint: {
      'circle-radius': [
        'interpolate',
        ['linear'],
        ['zoom'],
        3,
        10,
        12,
        14,
        17,
        18,
      ],
      'circle-color': '#000000',
      'circle-opacity': ['case', HIGHLIGHTED, 0.25, 0],
      'circle-stroke-width': 3,
      'circle-stroke-color': '#ffffff',
      'circle-stroke-opacity': ['case', HIGHLIGHTED, 1, 0],
    },
  } as unknown as LayerSpecification,
  {
    id: POINTS_LAYER_ID,
    type: 'symbol',
    source: SOURCE_ID,
    layout: {
      'icon-image': ['get', 'image'],
      'icon-size': ICON_SIZE,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'symbol-sort-key': ['get', 'sortKey'],
    },
    paint: {
      'icon-opacity': ['interpolate', ['linear'], ['get', 'age'], 0, 1, 1, 0.8],
    },
  } as unknown as LayerSpecification,
];

const toGeojson = (changes: RecentChange[]): FeatureCollection => {
  const now = Date.now();
  const oldest = changes.length
    ? new Date(changes[changes.length - 1].timestamp).getTime()
    : now;
  const span = Math.max(now - oldest, 1);
  const seen = new Set<number>();

  return {
    type: 'FeatureCollection',
    features: changes
      .filter((change) => change.lon !== undefined && change.lat !== undefined)
      .filter((change) => {
        const id = toMapId(change);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      })
      .map((change) => ({
        type: 'Feature',
        id: toMapId(change),
        geometry: { type: 'Point', coordinates: [change.lon, change.lat] },
        properties: {
          key: change.key,
          name: change.name ?? '',
          action: change.action,
          error: hasErrors(change.problems),
          age: (now - new Date(change.timestamp).getTime()) / span,
          image: getImageId(change.action, hasErrors(change.problems)),
          sortKey:
            (change.action === 'delete' ? -2 : 0) -
            (now - new Date(change.timestamp).getTime()) / span,
        },
      })),
  };
};

export type PointClickHandler = (key: string, lngLat: [number, number]) => void;

let selectedId: number | null = null;

export const setSelectedPoint = (id: number | null) => {
  const map = getGlobalMap();
  if (map?.getSource(SOURCE_ID)) {
    if (selectedId !== null) {
      map.setFeatureState(
        { source: SOURCE_ID, id: selectedId },
        { selected: false },
      );
    }
    if (id !== null) {
      map.setFeatureState({ source: SOURCE_ID, id }, { selected: true });
    }
  }
  selectedId = id;
};

export const getPointId = toMapId;

export const useRecentChangesMapLayer = (
  changes: RecentChange[],
  onPointClick: PointClickHandler,
) => {
  const map = useMapInstance();
  const geojson = useMemo(() => toGeojson(changes), [changes]);
  const clickRef = useRef(onPointClick);
  clickRef.current = onPointClick;

  useEffect(() => {
    if (!map) return undefined;
    let hovered: number | string | null = null;

    const clearHover = () => {
      if (hovered !== null && map.getSource(SOURCE_ID)) {
        map.setFeatureState(
          { source: SOURCE_ID, id: hovered },
          { hover: false },
        );
      }
      hovered = null;
      map.getCanvas().style.cursor = '';
    };
    const onMove = (e: MapLayerMouseEvent) => {
      const id = e.features?.[0]?.id;
      if (id === undefined || id === hovered) return;
      clearHover();
      hovered = id;
      map.setFeatureState({ source: SOURCE_ID, id }, { hover: true });
      map.getCanvas().style.cursor = 'pointer';
    };
    const onClick = (e: MapLayerMouseEvent) => {
      const feature = e.features?.[0];
      if (!feature) return;
      const { coordinates } = feature.geometry as GeoJSON.Point;
      clickRef.current(feature.properties.key, [
        coordinates[0],
        coordinates[1],
      ]);
    };

    map.on('mousemove', POINTS_LAYER_ID, onMove);
    map.on('mouseleave', POINTS_LAYER_ID, clearHover);
    map.on('click', POINTS_LAYER_ID, onClick);
    return () => {
      map.off('mousemove', POINTS_LAYER_ID, onMove);
      map.off('mouseleave', POINTS_LAYER_ID, clearHover);
      map.off('click', POINTS_LAYER_ID, onClick);
      clearHover();
    };
  }, [map]);

  useEffect(() => {
    if (!map) return undefined;

    let dataSet = false;
    const ensureLayers = () => {
      // `isStyleLoaded()` is false while any tiles load – try anyway and
      // retry once the map settles (a `load` would never come again)
      try {
        const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
        if (!source) {
          map.addSource(SOURCE_ID, { type: 'geojson', data: geojson });
        } else if (!dataSet) {
          source.setData(geojson);
        }
        dataSet = true;
        DOT_IMAGES.forEach(({ action, error }) => {
          const id = getImageId(action, error);
          if (!map.hasImage(id)) {
            map.addImage(id, createDotImage(action, error), {
              pixelRatio: PIXEL_RATIO,
            });
          }
        });
        LAYERS.forEach((layer) => {
          if (!map.getLayer(layer.id)) map.addLayer(layer);
        });
      } catch {
        map.once('idle', ensureLayers);
      }
    };

    map.on('styledata', ensureLayers);
    ensureLayers();

    return () => {
      map.off('styledata', ensureLayers);
      map.off('idle', ensureLayers);
    };
  }, [map, geojson]);

  useEffect(
    () => () => {
      const map = getGlobalMap();
      if (!map) return;
      LAYERS.forEach((layer) => {
        if (map.getLayer(layer.id)) map.removeLayer(layer.id);
      });
      if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
      DOT_IMAGES.forEach(({ action, error }) => {
        const id = getImageId(action, error);
        if (map.hasImage(id)) map.removeImage(id);
      });
      map.getCanvas().style.cursor = '';
    },
    [],
  );
};

const getFitPadding = () =>
  isMobileModeVanilla()
    ? { left: 30, right: 30, top: 100, bottom: window.innerHeight * 0.5 }
    : { left: getFeaturePanelWidth() + 40, right: 60, top: 60, bottom: 60 };

const ANIMATION_MS = 700;

export const fitMapToChanges = (changes: RecentChange[]) => {
  const map = getGlobalMap();
  const located = changes.filter(
    (change) => change.lon !== undefined && change.lat !== undefined,
  );
  if (!map || !located.length) return;

  if (located.length === 1) {
    map.flyTo({
      center: [located[0].lon, located[0].lat],
      zoom: 17,
      padding: getFitPadding(),
      duration: ANIMATION_MS,
    });
    return;
  }
  const lons = located.map((change) => change.lon);
  const lats = located.map((change) => change.lat);
  const bounds: LngLatBoundsLike = [
    [Math.min(...lons), Math.min(...lats)],
    [Math.max(...lons), Math.max(...lats)],
  ];
  map.fitBounds(bounds, {
    padding: getFitPadding(),
    maxZoom: 17,
    duration: ANIMATION_MS,
  });
};
