import { Track } from './navigation/track';

/** meters, a flat route must not look like mountains */
const MIN_RANGE = 40;
const SAMPLES = 320;

export type ElevationProfile = {
  /** meters above the sea, evenly along the route */
  elevations: number[];
  min: number;
  max: number;
};

/** null when the router does not know the elevation */
export const getElevationProfile = ({
  elevations,
  distances,
  length,
}: Track): ElevationProfile | null => {
  if (!length || !elevations.every(Number.isFinite)) return null;

  let i = 1;
  const samples = Array.from({ length: SAMPLES + 1 }, (_, sample) => {
    const along = (length * sample) / SAMPLES;
    while (i < distances.length - 1 && distances[i] < along) i += 1;
    const step = distances[i] - distances[i - 1];
    const ratio = step ? Math.min(1, (along - distances[i - 1]) / step) : 1;
    return elevations[i - 1] + ratio * (elevations[i] - elevations[i - 1]);
  });
  return {
    elevations: samples,
    min: Math.min(...elevations),
    max: Math.max(...elevations),
  };
};

/** Elevation in some part of the route, 0–1. */
export const getElevationAt = (
  { elevations }: ElevationProfile,
  ratio: number,
) => {
  const position = ratio * (elevations.length - 1);
  const i = Math.min(Math.floor(position), elevations.length - 2);
  return elevations[i] + (position - i) * (elevations[i + 1] - elevations[i]);
};

/** SVG path of the area below the profile, in a box of 100 × 100. */
export const getProfilePath = ({ elevations, min, max }: ElevationProfile) => {
  const range = Math.max(MIN_RANGE, max - min);
  const points = elevations.map((elevation, i) => {
    const x = (100 * i) / (elevations.length - 1);
    // the lowest place is still visible
    const y = 100 - 12 - ((elevation - min) / range) * 80;
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  return `M0 100 L${points.join(' L')} L100 100 Z`;
};
