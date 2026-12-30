import styled from '@emotion/styled';
import CloseFullscreenIcon from '@mui/icons-material/CloseFullscreen';
import LandscapeIcon from '@mui/icons-material/Landscape';
import MapIcon from '@mui/icons-material/Map';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import SatelliteAltIcon from '@mui/icons-material/SatelliteAlt';
import SettingsIcon from '@mui/icons-material/Settings';
import {
  Alert,
  Checkbox,
  CircularProgress,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Radio,
  Tooltip,
  Typography,
} from '@mui/material';
import type { StyleSpecification } from 'maplibre-gl';
import * as maplibregl from 'maplibre-gl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getApiId, getShortId } from '../../../services/helpers';
import { t } from '../../../services/intl';
import { fetchWays } from '../../../services/osm/fetchWays';
import { Feature, LonLat, TranslationId } from '../../../services/types';
import { usePersistedScaleControl } from '../../Map/behaviour/PersistedScaleControl';
import '../../Map/maplibreSetup';
import { mapterhornStyle } from '../../Map/styles/mapterhornStyle';
import { touristStyle } from '../../Map/styles/touristStyle';
import { Attribution } from '../../Map/MapFooter/AttributionLinks';
import { COMPASS_TOOLTIP } from '../../Map/useAddTopRightControls';
import { convertHexToRgba } from '../../utils/colorUtils';
import { useFeatureContext } from '../../utils/FeatureContext';
import {
  EditMapPosition,
  useUserSettingsContext,
} from '../../utils/userSettings/UserSettingsContext';
import { usePhotoHighlightContext } from '../Climbing/contexts/PhotoHighlightContext';
import { RoutePositionToolbar } from '../Climbing/RoutePositionToolbar';
import {
  getValidCragCenter,
  isValidLonLat,
} from '../Climbing/utils/cragCenter';
import {
  findCragItemForRoutes,
  getDraftCragCenter,
  isRouteTags,
} from '../Climbing/utils/cragRoutesItems';
import {
  getWikimediaCommonsPhotoValues,
  removeFilePrefix,
} from '../Climbing/utils/photo';
import { PitchRotationControl } from '../Climbing/utils/pitchRotationControl';
import {
  clampPitchSpacingM,
  DIRECTED_PITCH_SPACING_M,
  dispatchMultipitchLayout,
} from '../Climbing/utils/routeMapDistribution';
import { useCragFeatureForRoutes } from '../Climbing/utils/useCragFeatureForRoutes';
import { useGetPhotoExifs } from '../Climbing/utils/usePhotoExifGps';
import { usePhotoMarkers } from '../Climbing/utils/usePhotoMarkers';
import { useCurrentItem, useEditContext } from './context/EditContext';
import { useHasCragRoutesMap } from './EditContent/FeatureEditSection/CragRoutesLocationEditor';
import { useNeedsNodeLocation } from './EditContent/FeatureEditSection/LocationEditor/LocationEditor';
import { useDraggableFeatureMarker } from './EditContent/FeatureEditSection/LocationEditor/useDraggableMarker';
import { UserLocationControl } from '../../Map/UserLocationControl';

// BFS the (recursively loaded) member tree for the feature with this shortId and
// return its map position — used to centre the map on the active route even when
// it lives in a neighbouring sector.
const findMemberCenterById = (
  feature: Feature | undefined,
  shortId: string | undefined,
): LonLat | undefined => {
  if (!feature || !shortId) return undefined;
  const stack = [...(feature.memberFeatures ?? [])];
  while (stack.length) {
    const current = stack.shift();
    if (!current) continue;
    if (
      getShortId(current.osmMeta) === shortId &&
      isValidLonLat(current.center)
    )
      return current.center;
    if (current.memberFeatures?.length) stack.push(...current.memberFeatures);
  }
  return undefined;
};

// A node's location is editable when it's brand new or a standalone node that
// isn't part of any way (same rule as the old LocationEditor).
const useIsNodeLocationEditable = () => {
  const { shortId } = useCurrentItem();
  const osmId = getApiId(shortId);
  const isNew = osmId.id < 0;
  const [isNodeWithoutWay, setIsNodeWithoutWay] = useState(false);

  useEffect(() => {
    let active = true;
    if (osmId.type === 'node' && !isNew) {
      fetchWays(osmId).then((ways) => {
        if (active) setIsNodeWithoutWay(ways.length === 0);
      });
    } else {
      setIsNodeWithoutWay(false);
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, osmId.type, osmId.id]);

  return osmId.type === 'node' && (isNew || isNodeWithoutWay);
};

// Mounted only for editable nodes; the hook wires a draggable marker that writes
// back to the current item's nodeLonLat.
const NodeLocationMarker: React.FC<{
  mapRef: React.MutableRefObject<maplibregl.Map | null>;
}> = ({ mapRef }) => {
  useDraggableFeatureMarker(mapRef as React.MutableRefObject<maplibregl.Map>);
  return null;
};

// When fullscreen the map breaks out of the split pane and overlays the whole
// dialog (kept as a CSS overlay so the persistent MapLibre instance is never
// remounted/reloaded — only resized via the ResizeObserver below).
const Container = styled.div<{ $fullscreen: boolean }>`
  overflow: hidden;
  height: 100%;
  width: 100%;
  container-type: inline-size;
  background: ${({ theme }) => theme.palette.background.default};
  ${({ $fullscreen }) =>
    $fullscreen
      ? `
    position: fixed;
    inset: 0;
    z-index: 1300;
  `
      : `
    position: relative;
  `}
`;

const LoadingContainer = styled.div`
  height: 100%;
  width: 100%;
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const MapEl = styled.div<{ $isVisible: boolean }>`
  visibility: ${({ $isVisible }) => ($isVisible ? 'visible' : 'hidden')};
  height: 100%;
  width: 100%;
`;

const ControlsRow = styled.div`
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1001;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const GlassIconButton = styled(IconButton)`
  width: 40px;
  height: 40px;
  padding: 0;
  background: ${({ theme }) =>
    convertHexToRgba(theme.palette.background.paper, 0.8)};
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.1);

  &:hover {
    background: ${({ theme }) => theme.palette.background.paper};
  }
`;

type MapStyleName = 'tourist' | 'satellite' | 'relief';

const STYLE_ORDER: MapStyleName[] = ['tourist', 'satellite', 'relief'];

const getStyle = (name: MapStyleName): StyleSpecification | string => {
  if (name === 'satellite') {
    const apiKey = process.env.NEXT_PUBLIC_API_KEY_MAPTILER;
    return `https://api.maptiler.com/maps/hybrid/style.json?key=${apiKey}`;
  }
  return name === 'relief' ? mapterhornStyle : touristStyle;
};

const getStyleLabel = (name: MapStyleName) => {
  if (name === 'satellite') return t('climbing.map_style_satellite');
  if (name === 'relief') return `${t('layers.relief')} Mapterhorn`;
  return t('climbing.map_style_tourist');
};

const STYLE_ICONS = {
  tourist: MapIcon,
  satellite: SatelliteAltIcon,
  relief: LandscapeIcon,
};

// Centres the (already created) map on the active element: once when the first
// valid centre becomes known after load (jumpTo, no animation), then a flyTo
// whenever the current element changes. Keyed on `current` for the pan so it
// never fights a marker drag (which moves position but not the current item).
const useMapCentering = (
  map: maplibregl.Map | null,
  activeCenter: LonLat | undefined,
  current: string,
) => {
  const hasInitiallyCenteredRef = useRef(false);
  useEffect(() => {
    if (!map || hasInitiallyCenteredRef.current) return;
    if (!isValidLonLat(activeCenter)) return;
    map.jumpTo({ center: activeCenter, zoom: 18.5 });
    hasInitiallyCenteredRef.current = true;
  }, [map, activeCenter]);
  useEffect(() => {
    if (!map || !isValidLonLat(activeCenter)) return;
    map.flyTo({ center: activeCenter, duration: 400, speed: 2.4 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, current]);
};

// Encapsulates the single persistent MapLibre instance: created once for the
// whole dialog session (never per crag/element), re-centred on the active item,
// plus photo markers, pane-resize sync and style switching.
const useEditDialogMapInstance = () => {
  const feature = useCragFeatureForRoutes();
  const currentItem = useCurrentItem();
  const { current, items } = useEditContext();
  const { feature: panelFeature } = useFeatureContext();
  const { highlightedPhoto, togglePhoto } = usePhotoHighlightContext();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [map, setMap] = useState<maplibregl.Map | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapStyleName>('tourist');
  const [styleEpoch, setStyleEpoch] = useState(0);

  const cragCenter = getValidCragCenter(feature);
  const cragLon = cragCenter?.[0];
  const cragLat = cragCenter?.[1];

  const activeCenter = useMemo<LonLat | undefined>(() => {
    if (isValidLonLat(currentItem?.nodeLonLat)) return currentItem.nodeLonLat;
    const byMember = findMemberCenterById(feature, current);
    if (byMember) return byMember;
    const draftCragCenter = getDraftCragCenter(
      items,
      findCragItemForRoutes(items, current, feature),
    );
    if (draftCragCenter) return draftCragCenter;
    if (isValidLonLat(cragCenter)) return cragCenter;
    return isValidLonLat(panelFeature?.center)
      ? panelFeature.center
      : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentItem?.nodeLonLat,
    feature,
    current,
    items,
    panelFeature,
    cragLon,
    cragLat,
  ]);

  // Create the map exactly once for the whole dialog session. It must NOT be
  // keyed on the crag centre / current item — otherwise it reloads when the
  // feature resolves or when switching to an element of another crag. Switching
  // elements only re-centres the existing map (see effects below).
  useEffect(() => {
    if (!containerRef.current) return undefined;
    const createdMap = new maplibregl.Map({
      container: containerRef.current,
      style: getStyle('tourist'),
      attributionControl: false,
      refreshExpiredTiles: false,
      center: activeCenter ?? cragCenter ?? panelFeature?.center,
      zoom: 18.5,
      locale: { 'NavigationControl.ResetBearing': COMPASS_TOOLTIP },
    });
    createdMap.scrollZoom.setWheelZoomRate(1 / 200);
    createdMap.addControl(
      new maplibregl.NavigationControl({
        showZoom: true,
        showCompass: true,
        visualizePitch: true,
      }),
    );
    createdMap.addControl(new UserLocationControl());
    mapRef.current = createdMap;
    const handleLoad = () => {
      setIsMapLoaded(true);
      setMap(createdMap);
    };
    createdMap.on('load', handleLoad);
    return () => {
      createdMap.off('load', handleLoad);
      createdMap.remove();
      mapRef.current = null;
      setMap(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useMapCentering(map, activeCenter, current);

  const photoNames = useMemo(
    () =>
      getWikimediaCommonsPhotoValues(currentItem?.tags ?? {}).map(
        removeFilePrefix,
      ),
    [currentItem?.tags],
  );
  const photoExifs = useGetPhotoExifs(photoNames);
  usePhotoMarkers(map, photoExifs, photoNames, {
    activePhoto: highlightedPhoto,
    onPhotoClick: togglePhoto,
  });

  // Keep MapLibre in sync with the pane size (split-pane drag, minimize/restore,
  // window resize) — otherwise the canvas keeps its stale size and clips.
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => mapRef.current?.resize());
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  usePersistedScaleControl(mapRef, isMapLoaded);

  const switchMapStyle = () => {
    const next =
      STYLE_ORDER[(STYLE_ORDER.indexOf(mapStyle) + 1) % STYLE_ORDER.length];
    setMapStyle(next);
    const currentMap = mapRef.current;
    if (!currentMap) return;
    currentMap.setStyle(getStyle(next));
    currentMap.once('styledata', () => setStyleEpoch((prev) => prev + 1));
  };

  return {
    containerRef,
    mapRef,
    map,
    isMapLoaded,
    mapStyle,
    switchMapStyle,
    styleEpoch,
  };
};

type ControlsProps = {
  mapStyle: MapStyleName;
  onSwitchStyle: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  showNames: boolean;
  onToggleNames: () => void;
  showGrades: boolean;
  onToggleGrades: () => void;
  showMultipitchSettings: boolean;
};

const OptionRow = styled.div`
  display: flex;
  align-items: center;
  padding: 2px 16px 2px 8px;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.palette.action.hover};
  }
`;

const CompassWrap = styled.div`
  padding: 4px 16px 12px;
`;

const SpacingRow = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  cursor: default;
`;

const SpacingInput = styled.input`
  width: 64px;
  height: 28px;
  margin: 0;
  padding: 0 8px;
  box-sizing: border-box;
  border-radius: 8px;
  border: 1px solid ${({ theme }) => theme.palette.divider};
  background: ${({ theme }) => theme.palette.background.paper};
  color: ${({ theme }) => theme.palette.text.primary};
  font: inherit;
  font-size: 13px;
  text-align: right;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.palette.primary.main};
  }
`;

const MAP_POSITION_OPTIONS: {
  value: EditMapPosition;
  label: TranslationId;
}[] = [
  { value: 'auto', label: 'editdialog.map_position_auto' },
  { value: 'right', label: 'editdialog.map_position_right' },
  { value: 'bottom', label: 'editdialog.map_position_bottom' },
];

const MultipitchMenuSection = () => {
  const { userSettings, setUserSetting } = useUserSettingsContext();
  const groupMultipitch = userSettings['editdialog.groupMultipitch'] ?? false;
  const multipitchBearing =
    userSettings['editdialog.multipitchBearing'] ?? null;
  const multipitchSpacing =
    userSettings['editdialog.multipitchSpacing'] ?? DIRECTED_PITCH_SPACING_M;
  const [spacingDraft, setSpacingDraft] = useState(String(multipitchSpacing));

  useEffect(() => {
    setSpacingDraft(String(multipitchSpacing));
  }, [multipitchSpacing]);

  const applySpacing = (raw: string, commitDraft: boolean) => {
    if (raw.trim() === '') {
      if (commitDraft) setSpacingDraft(String(multipitchSpacing));
      return;
    }
    const value = Number(raw);
    if (!Number.isFinite(value)) {
      if (commitDraft) setSpacingDraft(String(multipitchSpacing));
      return;
    }
    const spacingM = clampPitchSpacingM(value);
    if (spacingM !== value && !commitDraft) return;
    setSpacingDraft(String(spacingM));
    if (spacingM === multipitchSpacing) return;
    setUserSetting('editdialog.multipitchSpacing', spacingM);
    if (!groupMultipitch || multipitchBearing == null) return;
    dispatchMultipitchLayout({
      group: true,
      bearing: multipitchBearing,
      spacingM,
    });
  };

  return (
    <>
      <Divider />
      <OptionRow
        role="menuitemcheckbox"
        aria-checked={groupMultipitch}
        aria-label={t('editdialog.group_multipitch')}
        onClick={() => {
          const next = !groupMultipitch;
          setUserSetting('editdialog.groupMultipitch', next);
          dispatchMultipitchLayout({
            group: next,
            bearing: multipitchBearing,
            spacingM: multipitchSpacing,
          });
        }}
      >
        <ListItemIcon>
          <Checkbox edge="start" checked={groupMultipitch} tabIndex={-1} />
        </ListItemIcon>
        <ListItemText primary={t('editdialog.group_multipitch')} />
      </OptionRow>
      {groupMultipitch && (
        <CompassWrap>
          <Typography variant="caption" color="text.secondary">
            {t('editdialog.multipitch_direction')}
          </Typography>
          <PitchRotationControl
            bearing={multipitchBearing}
            onChange={(bearing) => {
              setUserSetting('editdialog.multipitchBearing', bearing);
              dispatchMultipitchLayout({
                group: true,
                bearing,
                spacingM: multipitchSpacing,
              });
            }}
          />
          <SpacingRow
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === 'Escape' || event.key === 'Tab') return;
              event.stopPropagation();
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {t('editdialog.multipitch_spacing')}
            </Typography>
            <SpacingInput
              type="number"
              inputMode="numeric"
              min={1}
              max={80}
              step={1}
              value={spacingDraft}
              aria-label={t('editdialog.multipitch_spacing')}
              onChange={(event) => {
                setSpacingDraft(event.target.value);
                applySpacing(event.target.value, false);
              }}
              onBlur={() => applySpacing(spacingDraft, true)}
            />
            <Typography variant="caption" color="text.secondary">
              m
            </Typography>
          </SpacingRow>
        </CompassWrap>
      )}
    </>
  );
};

const MapControls: React.FC<ControlsProps> = ({
  mapStyle,
  onSwitchStyle,
  isFullscreen,
  onToggleFullscreen,
  showNames,
  onToggleNames,
  showGrades,
  onToggleGrades,
  showMultipitchSettings,
}) => {
  const [settingsAnchor, setSettingsAnchor] = useState<HTMLElement | null>(
    null,
  );
  const { userSettings, setUserSetting } = useUserSettingsContext();
  const mapPosition = userSettings['editdialog.mapPosition'] ?? 'auto';
  const StyleIcon = STYLE_ICONS[mapStyle];

  return (
    <>
      <ControlsRow>
        <Tooltip title={getStyleLabel(mapStyle)} arrow>
          <GlassIconButton
            onClick={onSwitchStyle}
            aria-label={getStyleLabel(mapStyle)}
          >
            <StyleIcon fontSize="small" />
          </GlassIconButton>
        </Tooltip>
        <Tooltip title={t('climbing.display_settings')} arrow>
          <GlassIconButton
            onClick={(e) => setSettingsAnchor(e.currentTarget)}
            aria-label={t('climbing.display_settings')}
          >
            <SettingsIcon fontSize="small" />
          </GlassIconButton>
        </Tooltip>
        <Menu
          anchorEl={settingsAnchor}
          open={Boolean(settingsAnchor)}
          onClose={() => setSettingsAnchor(null)}
        >
          <MenuItem onClick={onToggleNames}>
            <ListItemIcon>
              <Checkbox edge="start" checked={!showNames} tabIndex={-1} />
            </ListItemIcon>
            <ListItemText primary={t('climbing.hide_route_names')} />
          </MenuItem>
          <MenuItem onClick={onToggleGrades}>
            <ListItemIcon>
              <Checkbox edge="start" checked={!showGrades} tabIndex={-1} />
            </ListItemIcon>
            <ListItemText primary={t('climbing.hide_difficulty')} />
          </MenuItem>
          <Divider />
          <ListSubheader disableSticky>
            {t('editdialog.map_position')}
          </ListSubheader>
          {MAP_POSITION_OPTIONS.map(({ value, label }) => (
            <MenuItem
              key={value}
              selected={mapPosition === value}
              onClick={() => setUserSetting('editdialog.mapPosition', value)}
            >
              <ListItemIcon>
                <Radio
                  edge="start"
                  checked={mapPosition === value}
                  tabIndex={-1}
                />
              </ListItemIcon>
              <ListItemText primary={t(label)} />
            </MenuItem>
          ))}
          {showMultipitchSettings && <MultipitchMenuSection />}
        </Menu>
        <Tooltip
          title={
            isFullscreen
              ? t('editdialog.exit_fullscreen_map')
              : t('editdialog.fullscreen_map')
          }
          arrow
        >
          <GlassIconButton
            onClick={onToggleFullscreen}
            aria-label={
              isFullscreen
                ? t('editdialog.exit_fullscreen_map')
                : t('editdialog.fullscreen_map')
            }
          >
            {isFullscreen ? (
              <CloseFullscreenIcon fontSize="small" />
            ) : (
              <OpenInFullIcon fontSize="small" />
            )}
          </GlassIconButton>
        </Tooltip>
      </ControlsRow>
    </>
  );
};

const ReliefAttribution = styled.div`
  position: absolute;
  right: 0;
  bottom: 0;
  z-index: 1000;
  padding: 1px 6px;
  font-size: 11px;
  color: #000;
  background: rgba(255, 255, 255, 0.7);

  a {
    color: inherit;
  }
`;

const NoLocationAlert = styled(Alert)`
  position: absolute;
  z-index: 1001;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100% - 32px);
`;

const EditDialogMap = () => {
  const {
    containerRef,
    mapRef,
    map,
    isMapLoaded,
    mapStyle,
    switchMapStyle,
    styleEpoch,
  } = useEditDialogMapInstance();
  const hasCragRoutesMap = useHasCragRoutesMap();
  const isNodeLocationEditable = useIsNodeLocationEditable();
  const needsLocation = useNeedsNodeLocation();
  const currentItem = useCurrentItem();
  const currentIsRoute = isRouteTags(currentItem?.tags);
  const { userSettings, setUserSetting } = useUserSettingsContext();
  const isFullscreen = userSettings['editdialog.mapFullscreen'] ?? false;
  const showNames = userSettings['editdialog.showRouteNames'] ?? true;
  const showGrades = userSettings['editdialog.showRouteGrades'] ?? true;

  // Resize the canvas once the fullscreen layout has been applied (the
  // ResizeObserver covers it too, but this avoids a one-frame stale canvas).
  useEffect(() => {
    const id = requestAnimationFrame(() => mapRef.current?.resize());
    return () => cancelAnimationFrame(id);
  }, [isFullscreen, mapRef]);

  return (
    <Container $fullscreen={isFullscreen}>
      {!isMapLoaded && (
        <LoadingContainer>
          <CircularProgress color="primary" />
        </LoadingContainer>
      )}
      <MapControls
        mapStyle={mapStyle}
        onSwitchStyle={switchMapStyle}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() =>
          setUserSetting('editdialog.mapFullscreen', !isFullscreen)
        }
        showNames={showNames}
        onToggleNames={() =>
          setUserSetting('editdialog.showRouteNames', !showNames)
        }
        showGrades={showGrades}
        onToggleGrades={() =>
          setUserSetting('editdialog.showRouteGrades', !showGrades)
        }
        showMultipitchSettings={hasCragRoutesMap}
      />
      {isMapLoaded && hasCragRoutesMap && (
        <RoutePositionToolbar
          mapRef={mapRef}
          isMapLoaded={isMapLoaded}
          styleEpoch={styleEpoch}
          showNames={showNames}
          showGrades={showGrades}
        />
      )}
      {map &&
        isNodeLocationEditable &&
        !(currentIsRoute && hasCragRoutesMap) && (
          <NodeLocationMarker mapRef={mapRef} />
        )}
      <MapEl
        $isVisible={isMapLoaded}
        ref={containerRef}
        className="edit-feature-map"
      />
      {mapStyle === 'relief' && (
        <ReliefAttribution>
          <Attribution
            label="Mapterhorn"
            link="https://mapterhorn.com/attribution"
            title={getStyleLabel('relief')}
          />
        </ReliefAttribution>
      )}
      {needsLocation && (
        <NoLocationAlert severity="info">
          {t('editdialog.no_location_alert')}
        </NoLocationAlert>
      )}
    </Container>
  );
};

export default EditDialogMap; // dynamic import
