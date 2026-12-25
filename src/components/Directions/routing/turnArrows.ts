import type { FeatureCollection, LineString, Point } from 'geojson';
import {
  createTrack,
  getTrackBearing,
  getTrackSection,
  Maneuver,
} from '../navigation/track';
import { Profile, RouterResponse } from './types';

/** meters before and after the turn */
const ARROW_LENGTH: Record<Profile, number> = { car: 25, bike: 18, walk: 12 };
const HEAD_BEARING_LENGTH = 3;

const ROUNDABOUT_SIGN = 6;
const SIGNS_WITHOUT_ARROW = [0, 4, 5]; // straight, finish, stop

const hasArrow = ({ sign }: Maneuver) => !SIGNS_WITHOUT_ARROW.includes(sign);

export type TurnArrows = FeatureCollection<
  LineString | Point,
  { bearing?: number }
>;

/** A line along the route through every turn, and a point for its head. */
export const getTurnArrows = (
  result: Pick<RouterResponse, 'geojson' | 'instructions'>,
  mode: Profile,
): TurnArrows => {
  if (!result.instructions?.length) {
    return { type: 'FeatureCollection', features: [] };
  }
  const track = createTrack(result);
  const { maneuvers, length } = track;
  const arrowLength = ARROW_LENGTH[mode];

  // a roundabout is left at the place where the next step starts
  const getEnd = (index: number) =>
    maneuvers[index].sign === ROUNDABOUT_SIGN
      ? (maneuvers[index + 1]?.along ?? length)
      : maneuvers[index].along;

  const turns = maneuvers
    .map((maneuver, i) => ({ maneuver, start: maneuver.along, end: getEnd(i) }))
    .filter(({ maneuver }) => hasArrow(maneuver));

  const features = turns.flatMap(
    ({ start, end }, i): TurnArrows['features'] => {
      // arrows of two close turns share the space between them
      const before = turns[i - 1] ? (start - turns[i - 1].end) / 2 : start;
      const after = turns[i + 1]
        ? (turns[i + 1].start - end) / 2
        : length - end;
      const from = start - Math.min(arrowLength, before);
      const to = end + Math.min(arrowLength, after);
      if (to - from < 1) return [];

      const coordinates = getTrackSection(track, from, to);
      return [
        {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates },
        },
        {
          type: 'Feature',
          properties: {
            bearing: getTrackBearing(
              track,
              Math.max(from, to - HEAD_BEARING_LENGTH),
              HEAD_BEARING_LENGTH,
            ),
          },
          geometry: {
            type: 'Point',
            coordinates: coordinates[coordinates.length - 1],
          },
        },
      ];
    },
  );
  return { type: 'FeatureCollection', features };
};
