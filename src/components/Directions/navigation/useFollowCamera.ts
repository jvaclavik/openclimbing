import { useCallback, useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { getGlobalMap } from '../../../services/mapStorage';
import { LonLat } from '../../../services/types';
import { isMobileModeVanilla } from '../../helpers';
import { getFeaturePanelWidth } from '../../utils/featurePanelWidth';
import { getDrawerSnap } from '../../utils/mapChromeRegistry';
import {
  DEFAULT_MAX_PITCH,
  resumeTerrain3d,
  suspendTerrain3d,
} from '../../Map/behaviour/useToggleTerrainControl';
import { showWholeRoute } from '../routing/handleRouting';
import { Profile, RoutingResult } from '../routing/types';
import { NAVIGATION_INSET } from '../consts';
import { getGlidePlace, Glide, GlidePlace } from './glide';
import { useMapGestures, ViewChange } from './useMapGestures';
import { NavigationView } from './useNavigationView';

/** `bearing` is where the user looks, shown by the arrow */
export type UserPlace = GlidePlace & {
  /** where the user goes, the map is turned there */
  course: number;
  speed: number;
};

const ARROW_SIZE = 52;
const ARROW = `
  <svg width="${ARROW_SIZE}" height="${ARROW_SIZE}" viewBox="0 0 44 44" style="display:block">
    <circle cx="22" cy="22" r="20" fill="#fff" stroke="rgba(0,0,0,.25)"/>
    <path d="M22 7 L33 33 L22 27 L11 33 Z" fill="#1a73e8"/>
  </svg>`;

const VIEW_CHANGE_DURATION = 250;
const RECENTER_DURATION = 350;
const PREVIEW_DURATION = 350;

/**
 * The terrain is flat in the navigation, so the camera can't get below it. In a
 * larger tilt there would be an empty space above the horizon.
 */
const MAX_PITCH = 68;

const createMarker = () => {
  const element = document.createElement('div');
  element.innerHTML = ARROW;
  element.style.pointerEvents = 'none';
  return new maplibregl.Marker({
    element,
    rotationAlignment: 'map',
    pitchAlignment: 'map',
    subpixelPositioning: true, // whole pixels would shake it
  });
};

const getZoom = (mode: Profile, speed: number) => {
  if (mode !== 'car') return 18.5;
  return speed > 20 ? 16.5 : 17.75; // see further ahead on highways
};

/** Center of the map to the user, as a part of its height. */
const getOffsetY = ({ isNorthUp }: NavigationView) => {
  // between the banner and the half-open drawer
  if (isMobileModeVanilla() && getDrawerSnap() === 'half') return -0.1;
  // in the lower part of the screen to see further ahead - with the north up it
  // may be any direction
  return isNorthUp ? 0.04 : 0.2;
};

const getPitch = ({ is3d }: NavigationView) => (is3d ? 45 : 0);

const followPlace = (
  mode: Profile,
  view: NavigationView,
  { center, course, speed }: Pick<UserPlace, 'center' | 'course' | 'speed'>,
  duration: number,
  {
    isLinear = false,
    zoom = getZoom(mode, speed),
    pitch = getPitch(view),
  }: ViewChange & {
    /** the same speed all the way, as the arrow moves */
    isLinear?: boolean;
  } = {},
) => {
  const map = getGlobalMap();
  map?.easeTo({
    center,
    bearing: view.isNorthUp ? 0 : course,
    zoom,
    pitch,
    offset: [
      isMobileModeVanilla() ? 0 : getFeaturePanelWidth() / 2,
      map.getContainer().clientHeight * getOffsetY(view),
    ],
    duration,
    ...(isLinear ? { easing: (x: number) => x } : {}),
    essential: true,
  });
};

/** The arrow, which moves continuously between the positions. */
const useArrow = () => {
  const markerRef = useRef<maplibregl.Marker>();
  const glideRef = useRef<Glide>();
  const frameRef = useRef<number>();

  const draw = useCallback(() => {
    const now = performance.now();
    const { center, bearing } = getGlidePlace(glideRef.current, now);
    markerRef.current.setLngLat(center).setRotation(bearing);
    const { start, duration } = glideRef.current;
    frameRef.current =
      now < start + duration ? requestAnimationFrame(draw) : undefined;
  }, []);

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current);
      markerRef.current?.remove();
    },
    [],
  );

  const glideTo = useCallback(
    (map: maplibregl.Map, to: GlidePlace, duration: number) => {
      const start = performance.now();
      const from = glideRef.current
        ? getGlidePlace(glideRef.current, start)
        : to;
      glideRef.current = { from, to, start, duration };
      const isFirst = !markerRef.current;
      markerRef.current ??= createMarker();
      cancelAnimationFrame(frameRef.current);
      draw();
      if (isFirst) markerRef.current.addTo(map);
    },
    [draw],
  );

  const turnTo = useCallback((bearing: number) => {
    const glide = glideRef.current;
    if (!glide) return;
    glideRef.current = {
      ...glide,
      from: { ...glide.from, bearing },
      to: { ...glide.to, bearing },
    };
    markerRef.current.setRotation(bearing);
  }, []);

  /** Where the arrow is going to be, and how long it will still move then. */
  const getAhead = useCallback((ms: number) => {
    const glide = glideRef.current;
    const time = performance.now() + ms;
    return {
      center: getGlidePlace(glide, time).center,
      rest: glide.start + glide.duration - time,
    };
  }, []);

  return { glideTo, turnTo, getAhead };
};

/** Arrow with the user's place and a camera following it until a map gesture. */
export const useFollowCamera = (mode: Profile, view: NavigationView) => {
  const [following, setFollowing] = useState(true);
  const followingRef = useRef(true);
  /** a turn ahead is shown, the camera returns when it ends */
  const previewingRef = useRef(false);
  const placeRef = useRef<UserPlace>();
  const { glideTo, turnTo, getAhead } = useArrow();
  const viewRef = useRef(view);
  /** zoom and tilt chosen by the user, kept while following */
  const customRef = useRef<ViewChange>({});
  const catchUpTimerRef = useRef<number>();
  const catchUpEndRef = useRef(0);

  const isGesturingRef = useRef<() => boolean>(() => false);

  /** Quickly gets above the moving arrow and goes on with it. */
  const catchUp = useCallback(
    (duration: number) => {
      const place = placeRef.current;
      const { center, rest } = getAhead(duration);
      followPlace(
        mode,
        viewRef.current,
        { ...place, center },
        duration,
        customRef.current,
      );
      catchUpEndRef.current = Date.now() + duration;
      window.clearTimeout(catchUpTimerRef.current);
      if (rest <= 0) return;
      catchUpTimerRef.current = window.setTimeout(() => {
        if (!followingRef.current || isGesturingRef.current()) return;
        followPlace(mode, viewRef.current, placeRef.current, rest, {
          ...customRef.current,
          isLinear: true,
        });
      }, duration);
    },
    [getAhead, mode],
  );

  const stopFollowing = useCallback(() => {
    previewingRef.current = false;
    if (!followingRef.current) return;
    followingRef.current = false;
    setFollowing(false);
  }, []);

  /** Back above the arrow, which has moved meanwhile. */
  const refollow = useCallback(() => {
    if (!followingRef.current || !placeRef.current) return;
    if (!isGesturingRef.current()) catchUp(RECENTER_DURATION);
  }, [catchUp]);

  isGesturingRef.current = useMapGestures({
    onPan: stopFollowing,
    onMove: () => {
      previewingRef.current = false;
    },
    onEnd: (change) => {
      if (!followingRef.current) return;
      customRef.current = { ...customRef.current, ...change };
      window.setTimeout(refollow); // the map has to finish the gesture first
    },
  });

  useEffect(() => {
    const map = getGlobalMap();
    if (map) {
      suspendTerrain3d(map);
      map.setMaxPitch(MAX_PITCH);
    }
    return () => {
      previewingRef.current = false;
      window.clearTimeout(catchUpTimerRef.current);
      // instantly, a pitched map would turn the 3D terrain on
      map?.jumpTo({ pitch: 0, bearing: 0 });
      map?.setMaxPitch(DEFAULT_MAX_PITCH);
      resumeTerrain3d();
    };
  }, []);

  const { is3d, isNorthUp } = view;
  useEffect(() => {
    if (viewRef.current.is3d !== is3d) delete customRef.current.pitch;
    viewRef.current = { is3d, isNorthUp };
    const place = placeRef.current;
    if (!place) return;
    if (followingRef.current) {
      catchUp(VIEW_CHANGE_DURATION);
      return;
    }
    getGlobalMap()?.easeTo({
      pitch: getPitch(viewRef.current),
      bearing: isNorthUp ? 0 : place.course,
      duration: VIEW_CHANGE_DURATION,
      essential: true,
    });
  }, [catchUp, is3d, isNorthUp]);

  const moveTo = useCallback(
    (place: UserPlace, duration: number) => {
      const map = getGlobalMap();
      if (!map) return;
      glideTo(map, place, duration);
      placeRef.current = place;
      if (!followingRef.current || isGesturingRef.current()) return;
      // a new position must not slow down the change of the view
      const catchUpRest = catchUpEndRef.current - Date.now();
      if (catchUpRest > 0) catchUp(catchUpRest);
      else {
        followPlace(mode, viewRef.current, place, duration, {
          ...customRef.current,
          isLinear: true,
        });
      }
    },
    [catchUp, glideTo, mode],
  );

  const follow = useCallback(() => {
    previewingRef.current = false;
    followingRef.current = true;
    setFollowing(true);
    if (placeRef.current) catchUp(RECENTER_DURATION);
  }, [catchUp]);

  /** Also forgets the zoom and tilt of the user. */
  const recenter = useCallback(() => {
    customRef.current = {};
    follow();
  }, [follow]);

  const showPlace = useCallback(
    (center: LonLat) => {
      stopFollowing();
      getGlobalMap()?.easeTo({ center, essential: true });
    },
    [stopFollowing],
  );

  /** Shows a turn ahead as when coming to it, null returns to the user. */
  const preview = useCallback(
    (place: Pick<UserPlace, 'center' | 'course'> | null) => {
      if (!place) {
        // unless the user has moved the map meanwhile
        if (previewingRef.current) follow();
        return;
      }
      previewingRef.current = true;
      followingRef.current = false;
      setFollowing(false);
      followPlace(
        mode,
        viewRef.current,
        { ...place, speed: 0 },
        PREVIEW_DURATION,
      );
    },
    [mode, follow],
  );

  const showOverview = useCallback(
    (result: RoutingResult) => {
      stopFollowing();
      const padding = isMobileModeVanilla()
        ? {
            left: 40,
            right: 70,
            top: 110,
            bottom: NAVIGATION_INSET + 60,
          }
        : {
            left: getFeaturePanelWidth() + 60,
            right: 60,
            top: 110,
            bottom: 60,
          };
      showWholeRoute(result, { padding, bearing: 0, pitch: 0 });
    },
    [stopFollowing],
  );

  // the compass turns only the arrow, the map would move all the time
  return {
    following,
    moveTo,
    turnTo,
    recenter,
    refollow,
    preview,
    showPlace,
    showOverview,
  };
};
