import { useEffect } from 'react';
import type { LayerSpecification } from '@maplibre/maplibre-gl-style-spec';
import { useMapInstance } from './useMapInstance';
import { RECENT_CHANGES_SOURCE_ID } from './mapConsts';

// CLIMBING_TILES_SOURCE – its module touches `window`, which breaks SSR
const CLIMBING_TILES_SOURCE = 'climbing-tiles';

const isOtherFeatureLayer = (layer: LayerSpecification) =>
  !layer.id.startsWith(RECENT_CHANGES_SOURCE_ID) &&
  (('source' in layer && layer.source === CLIMBING_TILES_SOURCE) ||
    layer.id.startsWith('climbing-') ||
    layer.id.startsWith('poi-') ||
    layer.id.startsWith('overpass-'));

export const useHideOtherMapFeatures = (enabled: boolean) => {
  const map = useMapInstance();
  useEffect(() => {
    if (!map || !enabled) return undefined;
    const hidden = new Set<string>();

    const hide = () => {
      map.getStyle()?.layers?.forEach((layer) => {
        if (!isOtherFeatureLayer(layer)) return;
        // setLayoutProperty fires `styledata` – touch only visible layers
        if (map.getLayoutProperty(layer.id, 'visibility') === 'none') return;
        map.setLayoutProperty(layer.id, 'visibility', 'none');
        hidden.add(layer.id);
      });
    };

    map.on('styledata', hide);
    if (map.isStyleLoaded()) hide();

    return () => {
      map.off('styledata', hide);
      hidden.forEach((layerId) => {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, 'visibility', 'visible');
        }
      });
    };
  }, [map, enabled]);
};
