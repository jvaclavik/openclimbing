import { Profile } from '../routing/types';
import { Progress } from './track';

const MIN_DISTANCES: Record<Profile, { near: number; far: number }> = {
  car: { near: 50, far: 300 },
  bike: { near: 25, far: 120 },
  walk: { near: 15, far: 60 },
};
const NEAR_SECONDS = 6;
const FAR_SECONDS = 30;

/**
 * Each maneuver is announced twice: ahead with the distance, and right before
 * it. Both sooner in a higher speed. `spoken` remembers what was already said.
 */
export const getAnnouncement = (
  mode: Profile,
  speed: number,
  { nextIndex, distanceToNext }: Progress,
  spoken: Set<string>,
): 'near' | 'far' | undefined => {
  const min = MIN_DISTANCES[mode];
  const near = Math.max(min.near, speed * NEAR_SECONDS);
  const far = Math.max(min.far, speed * FAR_SECONDS);

  if (distanceToNext <= near) {
    if (spoken.has(`${nextIndex}-near`)) return undefined;
    spoken.add(`${nextIndex}-near`);
    return 'near';
  }
  const isWorthIt = distanceToNext > near * 1.5;
  if (distanceToNext <= far && isWorthIt && !spoken.has(`${nextIndex}-far`)) {
    spoken.add(`${nextIndex}-far`);
    return 'far';
  }
  return undefined;
};

/** Nobody needs to know it's 237 m */
export const roundDistance = (meters: number) => {
  if (meters >= 1000) return meters;
  if (meters >= 200) return Math.round(meters / 50) * 50;
  return Math.round(meters / 10) * 10;
};
