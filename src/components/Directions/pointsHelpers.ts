import { LonLat } from '../../services/types';
import { Option } from '../SearchBox/types';
import { getOptionToLonLat } from '../SearchBox/getOptionToLonLat';
import { getDistance } from '../../helpers/getDistance';

/** null is an empty input waiting to be filled */
export type Points = Array<Option | null>;

export const EMPTY_POINTS: Points = [null, null];

export const getFilledPoints = (points: Points): Option[] =>
  points.filter((point) => point != null);

export const isRoutable = (points: Points) =>
  points.length >= 2 && points.every((point) => point != null);

export const setPointAt = (
  points: Points,
  index: number,
  option: Option | null,
): Points => points.map((point, i) => (i === index ? option : point));

export const insertPoint = (
  points: Points,
  index: number,
  option: Option | null,
): Points => [...points.slice(0, index), option, ...points.slice(index)];

export const movePoint = (points: Points, from: number, to: number): Points =>
  insertPoint(
    points.filter((_, i) => i !== from),
    to,
    points[from],
  );

/** There always are at least two inputs, start and destination. */
export const removePoint = (points: Points, index: number): Points =>
  points.length <= 2
    ? points.map((point, i) => (i === index ? null : point))
    : points.filter((_, i) => i !== index);

/** Position between start and destination with the shortest detour. */
export const getViaIndex = (points: Option[], via: LonLat): number => {
  const coords = points.map(getOptionToLonLat);
  const detours = coords
    .slice(1)
    .map(
      (to, i) =>
        getDistance(coords[i], via) +
        getDistance(via, to) -
        getDistance(coords[i], to),
    );
  return detours.indexOf(Math.min(...detours)) + 1;
};
