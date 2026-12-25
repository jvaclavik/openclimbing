import { LonLat } from '../../../services/types';
import { getDistance } from '../../../helpers/getDistance';
import { Sign } from '../routing/instructions';
import { RouterResponse } from '../routing/types';

export const METERS_PER_DEGREE = 111_320;
const CONTINUE_SIGN = 0;
const FINISH_SIGN = 4;
const VIA_SIGN = 5;

export type Maneuver = {
  point: LonLat;
  /** meters from the start of the route */
  along: number;
  sign: Sign;
  text: string;
  street: string;
  /** seconds from this maneuver to the next one */
  time: number;
};

/** The route measured in meters from its start. */
export type Track = {
  coords: LonLat[];
  /** meters above the sea, undefined when the router does not know it */
  elevations: (number | undefined)[];
  distances: number[];
  length: number;
  maneuvers: Maneuver[];
};

export type Snap = {
  /** meters from the start of the route */
  along: number;
  /** meters from the route */
  offset: number;
  point: LonLat;
};

export const createTrack = ({
  geojson,
  instructions,
}: Pick<RouterResponse, 'geojson' | 'instructions'>): Track => {
  const { coordinates } = geojson as GeoJSON.LineString;
  const coords = coordinates.map(([lon, lat]) => [lon, lat] as LonLat);
  const distances = [0];
  for (let i = 1; i < coords.length; i++) {
    distances.push(distances[i - 1] + getDistance(coords[i - 1], coords[i]));
  }
  return {
    coords,
    elevations: coordinates.map(([, , elevation]) => elevation),
    distances,
    length: distances[distances.length - 1],
    maneuvers: instructions.map((instruction) => ({
      point: coords[instruction.interval[0]],
      along: distances[instruction.interval[0]],
      sign: instruction.sign,
      text: instruction.text,
      street: instruction.street_name,
      time: instruction.time / 1000,
    })),
  };
};

/** meters, places this similarly close to the user are ambiguous */
const AMBIGUOUS_OFFSET = 5;
/** Users seldom go back along the route, more likely it is its return leg. */
const BACKWARD_PENALTY = 5;

const getStep = (from: number, to: number) =>
  to >= from ? to - from : (from - to) * BACKWARD_PENALTY;

type SegmentSnap = Snap & { isAtStart: boolean; isAtEnd: boolean };

/** The closest place, or the most likely one when the route passes it again. */
const pickSnap = (
  snaps: SegmentSnap[],
  lastAlong: number,
): Snap | undefined => {
  const closest = Math.min(...snaps.map(({ offset }) => offset));
  return snaps
    .filter(
      ({ offset, isAtStart, isAtEnd }, i) =>
        offset <= closest + AMBIGUOUS_OFFSET &&
        // the route gets even closer in the neighboring segment
        !(isAtStart && snaps[i - 1]?.offset < offset) &&
        !(isAtEnd && snaps[i + 1]?.offset < offset),
    )
    .reduce<Snap | undefined>(
      (best, snap) =>
        best && getStep(lastAlong, best.along) <= getStep(lastAlong, snap.along)
          ? best
          : snap,
      undefined,
    );
};

const snapToRange = (
  { coords, distances }: Track,
  [lon, lat]: LonLat,
  from: number,
  to: number,
  lastAlong: number,
): Snap | undefined => {
  const lonScale = METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180);
  const toMeters = (point: LonLat) => [
    (point[0] - lon) * lonScale,
    (point[1] - lat) * METERS_PER_DEGREE,
  ];

  const snaps: SegmentSnap[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    if (distances[i + 1] < from || distances[i] > to) continue;
    const [ax, ay] = toMeters(coords[i]);
    const [bx, by] = toMeters(coords[i + 1]);
    const [dx, dy] = [bx - ax, by - ay];
    const lengthSquared = dx * dx + dy * dy;
    const length = distances[i + 1] - distances[i];
    const isPoint = lengthSquared === 0 || length === 0;
    const min = isPoint ? 0 : Math.max(0, (from - distances[i]) / length);
    const max = isPoint ? 0 : Math.min(1, (to - distances[i]) / length);
    const closest = isPoint ? 0 : -(ax * dx + ay * dy) / lengthSquared;
    const ratio = Math.min(max, Math.max(min, closest));
    snaps.push({
      isAtStart: ratio === 0,
      isAtEnd: ratio === 1,
      along: distances[i] + ratio * length,
      offset: Math.hypot(ax + ratio * dx, ay + ratio * dy),
      point: [
        coords[i][0] + ratio * (coords[i + 1][0] - coords[i][0]),
        coords[i][1] + ratio * (coords[i + 1][1] - coords[i][1]),
      ],
    });
  }
  return pickSnap(snaps, lastAlong);
};

/**
 * Finds the closest place on the route. Prefers the part around the last known
 * place – a route may lead there and back by the same road.
 */
export const snapToTrack = (
  track: Track,
  position: LonLat,
  lastAlong: number,
  tolerance: number,
): Snap => {
  const nearby = snapToRange(
    track,
    position,
    lastAlong - 100,
    lastAlong + 1000,
    lastAlong,
  );
  if (nearby && nearby.offset <= tolerance) return nearby;
  return snapToRange(track, position, 0, track.length, lastAlong);
};

export const getPointAt = (
  { coords, distances, length }: Track,
  along: number,
): LonLat => {
  if (along >= length) return coords[coords.length - 1];
  const i = Math.max(
    1,
    distances.findIndex((distance) => distance > along),
  );
  const ratio = (along - distances[i - 1]) / (distances[i] - distances[i - 1]);
  const [a, b] = [coords[i - 1], coords[i]];
  return [a[0] + ratio * (b[0] - a[0]), a[1] + ratio * (b[1] - a[1])];
};

/** Part of the route between two distances from its start. */
export const getTrackSection = (
  track: Track,
  from: number,
  to: number,
): LonLat[] => [
  getPointAt(track, from),
  ...track.coords.filter(
    (_, i) => track.distances[i] > from && track.distances[i] < to,
  ),
  getPointAt(track, to),
];

/** Direction of the route in degrees, smoothed over the next few meters. */
export const getTrackBearing = (
  track: Track,
  along: number,
  smoothing = 15,
): number => {
  const from = Math.min(along, Math.max(0, track.length - smoothing));
  const [lon1, lat1] = getPointAt(track, from);
  const [lon2, lat2] = getPointAt(track, from + smoothing);
  const x = (lon2 - lon1) * Math.cos((lat1 * Math.PI) / 180);
  return ((Math.atan2(x, lat2 - lat1) * 180) / Math.PI + 360) % 360;
};

/** Direction in which the user comes to the maneuver. */
export const getApproachBearing = (track: Track, { along }: Maneuver) =>
  getTrackBearing(track, Math.max(0, along - 20));

export type Progress = {
  nextIndex: number;
  next: Maneuver;
  /** meters */
  distanceToNext: number;
  /** meters */
  remainingDistance: number;
  /** seconds */
  remainingTime: number;
};

export const getProgress = (track: Track, along: number): Progress => {
  const { maneuvers, length } = track;
  const upcoming = maneuvers.findIndex((maneuver) => maneuver.along > along);
  const nextIndex = upcoming === -1 ? maneuvers.length - 1 : upcoming;
  const next = maneuvers[nextIndex];
  const current = maneuvers[nextIndex - 1];
  const distanceToNext = Math.max(0, next.along - along);
  const stepLength = current ? next.along - current.along : 0;
  const currentTime =
    stepLength > 0 ? (current.time * distanceToNext) / stepLength : 0;

  return {
    nextIndex,
    next,
    distanceToNext,
    remainingDistance: Math.max(0, length - along),
    remainingTime: maneuvers
      .slice(nextIndex)
      .reduce((sum, { time }) => sum + time, currentTime),
  };
};

/** Meters from the user to any of the upcoming maneuvers. */
export const getDistanceTo = (progress: Progress, maneuver: Maneuver) =>
  progress.distanceToNext + maneuver.along - progress.next.along;

/** Stops already visited, those must not be a part of a new route. */
export const getPassedViaCount = (track: Track, along: number) =>
  track.maneuvers.filter(
    (maneuver) => maneuver.sign === VIA_SIGN && maneuver.along <= along + 30,
  ).length;

/** Position among the route points for a new stop at this place of the route. */
export const getViaIndexAt = (track: Track, along: number) =>
  1 +
  track.maneuvers.filter(
    (maneuver) => maneuver.sign === VIA_SIGN && maneuver.along <= along,
  ).length;

export const isFinish = (maneuver: Maneuver) => maneuver.sign === FINISH_SIGN;

/** The user has to turn there, not only continue or stop. */
export const isTurn = ({ sign }: Maneuver) =>
  sign !== CONTINUE_SIGN && sign !== VIA_SIGN && sign !== FINISH_SIGN;
