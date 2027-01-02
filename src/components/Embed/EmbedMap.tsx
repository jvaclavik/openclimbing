import React, { useEffect } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import styled from '@emotion/styled';
import { getOsmappLink, withLangPrefix } from '../../services/helpers';
import { intl, t } from '../../services/intl';
import { useUserThemeContext } from '../../helpers/theme';
import { useUpdateViewFromFeature } from '../FeaturePanel/useUpdateViewFromFeature';
import { createMapEffectHook, createMapEventHook } from '../helpers';
import { useFeatureMarker } from '../Map/behaviour/useFeatureMarker';
import { useInitMap } from '../Map/behaviour/useInitMap';
import { getSkeleton } from '../Map/behaviour/useOnMapClicked';
import { useSelectedOutline } from '../Map/behaviour/useSelectedOutline';
import { useUpdateStyle } from '../Map/behaviour/useUpdateStyle';
import { useUpdateViewOnMove } from '../Map/behaviour/useUpdateViewOnMove';
import { CLIMBING_TILES_SOURCE } from '../Map/climbingTiles/consts';
import { webglSupported } from '../Map/helpers';
import { AttributionLinks } from '../Map/MapFooter/AttributionLinks';
import { MaptilerLogo } from '../Map/MapFooter/MaptilerLogo';
import { useMapStateContext, View } from '../utils/MapStateContext';
import { useSnackbar } from '../utils/SnackbarContext';

const MapContainer = styled.div`
  height: 100%;

  // the app keeps a place for its top bar there
  .maplibregl-ctrl-top-right {
    top: 6px !important;
  }

  // the app's limit counts with its other controls, it would hide these
  .maplibregl-ctrl-group {
    max-height: none;
  }
`;

const Credits = styled.div`
  position: absolute;
  left: 2px;
  bottom: 2px;
  z-index: 1;
  font-size: 12px;
`;

const AttributionPill = styled.div`
  padding: 0 3px;
  border-radius: 6px;
  color: rgba(0, 0, 0, 0.5);
  background-color: rgba(250, 250, 250, 0.7);

  a {
    color: rgba(0, 0, 0, 0.8);
  }
`;

const getPanelWidth = () => 0;

const useNavigationControl = createMapEffectHook((map) => {
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }));
});

const useUpdateMap = createMapEffectHook<[View]>((map, [zoom, lat, lon]) => {
  map.jumpTo({
    center: [parseFloat(lon), parseFloat(lat)],
    zoom: parseFloat(zoom),
  });
});

const useOpenClickedCrag = createMapEventHook<'click', []>((map) => ({
  eventType: 'click',
  eventHandler: ({ point, lngLat }) => {
    const clicked = map
      .queryRenderedFeatures(point)
      .find(({ source }) => source === CLIMBING_TILES_SOURCE);
    if (!clicked) return;

    const skeleton = getSkeleton(clicked, lngLat.toArray());
    if (skeleton.nonOsmObject) return;

    window.open(
      withLangPrefix(getOsmappLink(skeleton), intl.lang),
      '_blank',
      'noopener',
    );
  },
}));

const useSetMapLoaded = (map: maplibregl.Map | null) => {
  const { setMapLoaded } = useMapStateContext();
  useEffect(() => {
    if (!map) return undefined;
    if (map.loaded()) {
      setMapLoaded();
      return undefined;
    }
    map.on('load', setMapLoaded);
    return () => {
      map.off('load', setMapLoaded);
    };
  }, [map, setMapLoaded]);
};

const WebglMap = () => {
  const { showToast } = useSnackbar();
  const { currentTheme } = useUserThemeContext();
  const {
    viewForMap,
    setViewFromMap,
    setBbox,
    activeLayers,
    userLayers,
    mapLoaded,
  } = useMapStateContext();

  const [map, containerRef] = useInitMap({
    cooperativeGestures: true, // otherwise the map would block scrolling of the page
    locale: {
      'CooperativeGesturesHandler.WindowsHelpText': t('embed.scroll_to_zoom', {
        key: 'Ctrl',
      }),
      'CooperativeGesturesHandler.MacHelpText': t('embed.scroll_to_zoom', {
        key: '⌘',
      }),
      'CooperativeGesturesHandler.MobileHelpText': t('embed.two_fingers'),
    },
  });
  useSetMapLoaded(map);
  useNavigationControl(map);
  useOpenClickedCrag(map);
  useFeatureMarker(map);
  useSelectedOutline(map);
  useUpdateViewOnMove(map, setViewFromMap, setBbox);
  useUpdateMap(map, viewForMap);
  useUpdateViewFromFeature(getPanelWidth);
  useUpdateStyle(
    map,
    activeLayers,
    userLayers,
    mapLoaded,
    currentTheme,
    showToast,
  );

  return (
    <MapContainer>
      <div ref={containerRef} style={{ height: '100%' }} />
      <Credits>
        <MaptilerLogo />
        <AttributionPill>
          <AttributionLinks />
        </AttributionPill>
      </Credits>
    </MapContainer>
  );
};

export const EmbedMap = () =>
  webglSupported ? <WebglMap /> : <div>{t('webgl_error')}</div>;
