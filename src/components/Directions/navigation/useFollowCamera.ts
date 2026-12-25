import { useCallback, useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { getGlobalMap } from '../../../services/mapStorage';
import { LonLat } from '../../../services/types';
import { isMobileModeVanilla } from '../../helpers';
import { Profile } from '../routing/types';

export type UserPlace = { center: LonLat; bearing: number; speed: number };

const ARROW = `
  <svg width="44" height="44" viewBox="0 0 44 44" style="display:block">
    <circle cx="22" cy="22" r="20" fill="#fff" stroke="rgba(0,0,0,.25)"/>
    <path d="M22 7 L33 33 L22 27 L11 33 Z" fill="#1a73e8"/>
  </svg>`;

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
  if (mode !== 'car') return 17.5;
  return speed > 20 ? 15.5 : 16.5; // see further ahead on highways
};

const followPlace = (mode: Profile, { center, bearing, speed }: UserPlace) => {
  const map = getGlobalMap();
  map?.easeTo({
    center,
    bearing,
    zoom: getZoom(mode, speed),
    pitch: 45,
    // user in the lower part of the screen (and next to the desktop panel)
    offset: [
      isMobileModeVanilla() ? 0 : 200,
      map.getContainer().clientHeight * 0.22,
    ],
    duration: 1000,
    easing: (x) => x, // positions come every second, so the move is continuous
    essential: true,
  });
};

/** Arrow with the user's place and a camera following it until a map gesture. */
export const useFollowCamera = (mode: Profile) => {
  const [following, setFollowing] = useState(true);
  const followingRef = useRef(true);
  const placeRef = useRef<UserPlace>();
  const markerRef = useRef<maplibregl.Marker>();

  useEffect(() => {
    const map = getGlobalMap();
    const onMove = (event: { originalEvent?: unknown }) => {
      // only gestures and map buttons have the original event
      if (!event.originalEvent || !followingRef.current) return;
      followingRef.current = false;
      setFollowing(false);
    };
    map?.on('move', onMove);
    return () => {
      map?.off('move', onMove);
      markerRef.current?.remove();
      map?.easeTo({ pitch: 0, bearing: 0, essential: true });
    };
  }, []);

  const moveTo = useCallback(
    (place: UserPlace) => {
      const map = getGlobalMap();
      if (!map) return;
      const isFirst = !markerRef.current;
      markerRef.current ??= createMarker();
      markerRef.current.setLngLat(place.center).setRotation(place.bearing);
      if (isFirst) markerRef.current.addTo(map);

      placeRef.current = place;
      if (followingRef.current) followPlace(mode, place);
    },
    [mode],
  );

  const recenter = useCallback(() => {
    followingRef.current = true;
    setFollowing(true);
    if (placeRef.current) followPlace(mode, placeRef.current);
  }, [mode]);

  return { following, moveTo, recenter };
};
