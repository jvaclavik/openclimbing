import { getTurn } from '../../../services/compass/angles';
import { Profile } from '../routing/types';

/** m/s, the direction from GPS is random when standing */
const MIN_SPEED = 1.5;
const ALONG_ROUTE = 45;

type Sources = {
  mode: Profile;
  /** m/s */
  speed: number;
  gps: number | null;
  compass: number | null;
  /** direction of the route, when the user is on it */
  route: number | null;
  last: number | null;
};

/** The compass shows where the phone points, in a car that may be anywhere. */
export const isCompassUsed = (mode: Profile, speed: number) =>
  mode === 'walk' || (mode === 'bike' && speed < MIN_SPEED);

/** Where the user is heading, in degrees clockwise from the north. */
export const getUserBearing = (sources: Sources): number => {
  const { mode, speed, gps, compass, route, last } = sources;
  if (isCompassUsed(mode, speed) && compass !== null) return compass;

  if (speed >= MIN_SPEED && typeof gps === 'number' && !Number.isNaN(gps)) {
    // the route is steadier, but must not hide that the user goes elsewhere
    const isAlongRoute =
      route !== null && Math.abs(getTurn(route, gps)) < ALONG_ROUTE;
    return isAlongRoute ? route : gps;
  }
  if (speed < MIN_SPEED && last !== null) return last;
  return route ?? last ?? 0;
};

/** Where the user goes, no matter where they look. */
export const getCourse = (sources: Omit<Sources, 'compass'>): number => {
  const { mode, speed, route } = sources;
  // walking is too slow for GPS to know the direction
  if (mode !== 'car' && speed < MIN_SPEED && route !== null) return route;
  return getUserBearing({ ...sources, compass: null });
};
