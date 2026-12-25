import type { Map } from 'maplibre-gl';

export const TERRAIN_3D = {
  source: 'terrain3d',
  exaggeration: 1,
} as const;

/** Without the 3D terrain */
export const DEFAULT_MAX_PITCH = 60;
export const PREVIEW_PITCH = 60;
export const PREVIEW_MIN_ZOOM = 12;
export const PREVIEW_ZOOM = 13;

let wanted = false;
let suspended = false;
const suspendedListeners = new Set<() => void>();

export const setTerrain3dWanted = (value: boolean) => {
  wanted = value;
};

export const turnOnTerrain = (map: Map) => {
  map.setTerrain(TERRAIN_3D);
  map.setMaxPitch(85);
  // Recalculating center/zoom on dragend snaps the camera over terrain.
  map.setCenterClampedToGround(false);
};

export const turnOffTerrain = (map: Map) => {
  // must precede setTerrain(), which resets the center elevation only if clamped
  map.setCenterClampedToGround(true);
  map.setTerrain(null);
  map.setMaxPitch(DEFAULT_MAX_PITCH);
};

export const isTerrain3dSuspended = () => suspended;

export const subscribeTerrain3dSuspended = (listener: () => void) => {
  suspendedListeners.add(listener);
  return () => {
    suspendedListeners.delete(listener);
  };
};

const setSuspended = (value: boolean) => {
  suspended = value;
  suspendedListeners.forEach((listener) => listener());
};

/**
 * Keeps the map flat even when pitched. The elevation of the camera does not
 * follow the ground, so a close camera moving over terrain gets below it.
 */
export const suspendTerrain3d = (map: Map) => {
  setSuspended(true);
  map.stop(); // a running animation would bring the old elevation back
  try {
    turnOffTerrain(map);
  } catch {
    // style still swapping
  }
};

export const resumeTerrain3d = () => setSuspended(false);

/** Enter 3D terrain mode: DEM mesh + higher max pitch. */
export const enableTerrain3d = (map: Map) => {
  if (suspended) return;
  try {
    if (!map.getTerrain()) {
      turnOnTerrain(map);
    } else {
      map.setMaxPitch(85);
    }
  } catch {
    try {
      map.setMaxPitch(85);
    } catch {
      // style still swapping – caller may retry
    }
  }
};

/** Keep 3D terrain across basemap switches while the user left 3D on. */
export const shouldKeepTerrain3d = (map: Map) =>
  !suspended && (wanted || !!map.getTerrain() || map.getPitch() > 0);
