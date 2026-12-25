import { useCallback, useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { getGlobalMap } from '../../../services/mapStorage';
import { LonLat } from '../../../services/types';
import { isMobileModeVanilla } from '../../helpers';
import { getFeaturePanelWidth } from '../../utils/featurePanelWidth';
import {
  resumeTerrain3d,
  suspendTerrain3d,
} from '../../Map/behaviour/useToggleTerrainControl';
import { showWholeRoute } from '../routing/handleRouting';
import { Profile, RoutingResult } from '../routing/types';
import { STATUS_BAR_INSET } from '../consts';
import { NavigationView } from './useNavigationView';

export type UserPlace = {
  center: LonLat;
  /** where the user looks, shown by the arrow */
  bearing: number;
  /** where the user goes, the map is turned there */
  course: number;
  speed: number;
};

const ARROW_SIZE = 36;
const ARROW = `
  <svg width="${ARROW_SIZE}" height="${ARROW_SIZE}" viewBox="0 0 44 44" style="display:block">
    <circle cx="22" cy="22" r="20" fill="#fff" stroke="rgba(0,0,0,.25)"/>
    <path d="M22 7 L33 33 L22 27 L11 33 Z" fill="#1a73e8"/>
  </svg>`;

const FOLLOW_DURATION = 1000;
const VIEW_CHANGE_DURATION = 250;
const RECENTER_DURATION = 500;
const PREVIEW_DURATION = 600;
const PREVIEW_ZOOM = 17;

const createMarker = () => {
  const element = document.createElement('div');
  element.innerHTML = ARROW;
  element.style.pointerEvents = 'none';
  return new maplibregl.Marker({
    element,
    rotationAlignment: 'map',
    pitchAlignment: 'map',
  });
};

const getZoom = (mode: Profile, speed: number) => {
  if (mode !== 'car') return 18.5;
  return speed > 20 ? 16.5 : 17.75; // see further ahead on highways
};

const getPitch = ({ is3d }: NavigationView) => (is3d ? 45 : 0);

const followPlace = (
  mode: Profile,
  view: NavigationView,
  { center, course, speed }: UserPlace,
  duration = FOLLOW_DURATION,
) => {
  const map = getGlobalMap();
  map?.easeTo({
    center,
    bearing: view.isNorthUp ? 0 : course,
    zoom: getZoom(mode, speed),
    pitch: getPitch(view),
    // next to the desktop panel, and in the lower part of the screen to see
    // further ahead - with the north up it may be any direction
    offset: [
      isMobileModeVanilla() ? 0 : getFeaturePanelWidth() / 2,
      map.getContainer().clientHeight * (view.isNorthUp ? 0.04 : 0.2),
    ],
    duration,
    // positions come every second, so a linear move is continuous
    ...(duration === FOLLOW_DURATION ? { easing: (x: number) => x } : {}),
    essential: true,
  });
};

/** Arrow with the user's place and a camera following it until a map gesture. */
export const useFollowCamera = (mode: Profile, view: NavigationView) => {
  const [following, setFollowing] = useState(true);
  const followingRef = useRef(true);
  /** a turn ahead is shown, the camera returns when it ends */
  const previewingRef = useRef(false);
  const placeRef = useRef<UserPlace>();
  const markerRef = useRef<maplibregl.Marker>();
  const viewRef = useRef(view);
  const viewChangedAtRef = useRef(0);

  useEffect(() => {
    const map = getGlobalMap();
    const onMove = (event: { originalEvent?: unknown }) => {
      // only gestures and map buttons have the original event
      if (!event.originalEvent) return;
      previewingRef.current = false;
      if (!followingRef.current) return;
      followingRef.current = false;
      setFollowing(false);
    };
    if (map) suspendTerrain3d(map);
    map?.on('move', onMove);
    return () => {
      map?.off('move', onMove);
      previewingRef.current = false;
      markerRef.current?.remove();
      // instantly, a pitched map would turn the 3D terrain on
      map?.jumpTo({ pitch: 0, bearing: 0 });
      resumeTerrain3d();
    };
  }, []);

  const { is3d, isNorthUp } = view;
  useEffect(() => {
    viewRef.current = { is3d, isNorthUp };
    viewChangedAtRef.current = Date.now();
    const place = placeRef.current;
    if (!place) return;
    if (followingRef.current) {
      followPlace(mode, viewRef.current, place, VIEW_CHANGE_DURATION);
      return;
    }
    getGlobalMap()?.easeTo({
      pitch: getPitch(viewRef.current),
      bearing: isNorthUp ? 0 : place.course,
      duration: VIEW_CHANGE_DURATION,
      essential: true,
    });
  }, [mode, is3d, isNorthUp]);

  const moveTo = useCallback(
    (place: UserPlace) => {
      const map = getGlobalMap();
      if (!map) return;
      const isFirst = !markerRef.current;
      markerRef.current ??= createMarker();
      markerRef.current.setLngLat(place.center).setRotation(place.bearing);
      if (isFirst) markerRef.current.addTo(map);

      placeRef.current = place;
      if (!followingRef.current) return;
      // a new position must not slow down the change of the view
      const isChangingView =
        Date.now() - viewChangedAtRef.current < VIEW_CHANGE_DURATION;
      followPlace(
        mode,
        viewRef.current,
        place,
        isChangingView ? VIEW_CHANGE_DURATION : FOLLOW_DURATION,
      );
    },
    [mode],
  );

  /** Turns only the arrow by the compass, the map would move all the time. */
  const turnTo = useCallback((bearing: number) => {
    if (!placeRef.current) return;
    markerRef.current?.setRotation(bearing);
    placeRef.current = { ...placeRef.current, bearing };
  }, []);

  const recenter = useCallback(() => {
    previewingRef.current = false;
    followingRef.current = true;
    setFollowing(true);
    if (placeRef.current) {
      followPlace(mode, viewRef.current, placeRef.current, RECENTER_DURATION);
    }
  }, [mode]);

  /** Shows a turn ahead, null returns to the user. */
  const preview = useCallback(
    (center: LonLat | null) => {
      if (!center) {
        // unless the user has moved the map meanwhile
        if (previewingRef.current) recenter();
        return;
      }
      previewingRef.current = true;
      followingRef.current = false;
      setFollowing(false);
      getGlobalMap()?.easeTo({
        center,
        zoom: PREVIEW_ZOOM,
        offset: [isMobileModeVanilla() ? 0 : getFeaturePanelWidth() / 2, 0],
        duration: PREVIEW_DURATION,
        essential: true,
      });
    },
    [recenter],
  );

  const showOverview = useCallback((result: RoutingResult) => {
    previewingRef.current = false;
    followingRef.current = false;
    setFollowing(false);
    const padding = isMobileModeVanilla()
      ? { left: 40, right: 70, top: 110, bottom: STATUS_BAR_INSET + 60 }
      : { left: getFeaturePanelWidth() + 60, right: 60, top: 110, bottom: 60 };
    showWholeRoute(result, { padding, bearing: 0, pitch: 0 });
  }, []);

  return { following, moveTo, turnTo, recenter, preview, showOverview };
};
