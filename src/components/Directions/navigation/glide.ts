import { getTurn } from '../../../services/compass/angles';
import { LonLat } from '../../../services/types';
import { getPointAt, METERS_PER_DEGREE, Track } from './track';

/** Longer than the time between two positions, so the move never stops. */
const OVERLAP = 1.1;
const DEFAULT_DURATION = 1000;
const MIN_DURATION = 300;
const MAX_DURATION = 1500;
/** meters, a further place is more likely another part of the route */
const MAX_ALONG_ROUTE = 200;

export type GlidePlace = {
  center: LonLat;
  bearing: number;
  /** set when the user is on the route */
  route?: { track: Track; along: number };
};

export type Glide = {
  from: GlidePlace;
  to: GlidePlace;
  /** ms */
  start: number;
  /** ms */
  duration: number;
};

/** ms, how long to move to a new position */
export const getGlideDuration = (sinceLast: number | null) =>
  sinceLast === null
    ? DEFAULT_DURATION
    : Math.min(MAX_DURATION, Math.max(MIN_DURATION, sinceLast * OVERLAP));

/** The place in some distance and direction (degrees from the north). */
export const movePoint = (
  [lon, lat]: LonLat,
  bearing: number,
  meters: number,
): LonLat => {
  const angle = (bearing * Math.PI) / 180;
  const lonScale = METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180);
  return [
    lon + (Math.sin(angle) * meters) / lonScale,
    lat + (Math.cos(angle) * meters) / METERS_PER_DEGREE,
  ];
};

const mix = (from: number, to: number, ratio: number) =>
  from + (to - from) * ratio;

/** Where the user is shown at the moment. Follows the route also in its bends. */
export const getGlidePlace = (
  { from, to, start, duration }: Glide,
  now: number,
): GlidePlace => {
  const ratio = Math.min(1, Math.max(0, (now - start) / duration));
  if (ratio === 1) return to;

  const bearing = from.bearing + getTurn(from.bearing, to.bearing) * ratio;
  const isAlongRoute =
    from.route &&
    from.route.track === to.route?.track &&
    Math.abs(to.route.along - from.route.along) < MAX_ALONG_ROUTE;
  if (isAlongRoute) {
    const { track } = to.route;
    const along = mix(from.route.along, to.route.along, ratio);
    return {
      center: getPointAt(track, along),
      bearing,
      route: { track, along },
    };
  }
  return {
    center: [
      mix(from.center[0], to.center[0], ratio),
      mix(from.center[1], to.center[1], ratio),
    ],
    bearing,
  };
};
