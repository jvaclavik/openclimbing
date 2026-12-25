import { getElevationAt, ElevationProfile } from './elevation';
import { Track } from './navigation/track';

/** meters, shorter parts are only noise of the elevation data */
const MIN_WINDOW = 100;
const MAX_STOPS = 250; // the map has only 256 colors along the line

/** From a steep descent to a steep climb, evenly. */
export const SLOPE_COLORS = [
  '#2f55e0',
  '#25b4dc',
  '#3dae4b',
  '#f5b301',
  '#d7191c',
];
/** percents, steeper parts have the last color */
export const MAX_SLOPE = 10;

export type SlopeStop = { ratio: number; color: string };

const parseColor = (color: string) =>
  [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

export const getSlopeColor = (slope: number) => {
  const clamped = Math.min(MAX_SLOPE, Math.max(-MAX_SLOPE, slope));
  const last = SLOPE_COLORS.length - 1;
  const position = ((clamped + MAX_SLOPE) / (2 * MAX_SLOPE)) * last;
  const i = Math.min(Math.floor(position), last - 1);
  const [from, to] = [SLOPE_COLORS[i], SLOPE_COLORS[i + 1]].map(parseColor);
  const mixed = from.map((value, channel) =>
    Math.round(value + (position - i) * (to[channel] - value)),
  );
  return `rgb(${mixed.join(', ')})`;
};

/** Percents, averaged over the closest part of the route. */
export const getSlopeAt = (
  { length }: Track,
  profile: ElevationProfile,
  ratio: number,
  /** 0–1 */
  minWindow = 0,
) => {
  const half = Math.min(1, Math.max(MIN_WINDOW / length, minWindow)) / 2;
  const from = Math.max(0, ratio - half);
  const to = Math.min(1, ratio + half);
  const climb = getElevationAt(profile, to) - getElevationAt(profile, from);
  return (100 * climb) / ((to - from) * length);
};

/** Colors along the route, 0–1. */
export const getSlopeStops = (
  track: Track,
  profile: ElevationProfile,
): SlopeStop[] => {
  const count = Math.min(MAX_STOPS, Math.max(1, Math.ceil(track.length / 50)));
  return Array.from({ length: count + 1 }, (_, i) => {
    const ratio = i / count;
    const slope = getSlopeAt(track, profile, ratio, 1 / count);
    return { ratio, color: getSlopeColor(slope) };
  });
};

/** With the sign, eg. +5 % */
export const toHumanSlope = (slope: number) => {
  const rounded = Math.round(slope);
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded)} %`;
};
