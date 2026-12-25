import { Profile } from '../routing/types';
import { isTurn, Progress } from './track';

const MIN_DISTANCES: Record<Profile, { near: number; far: number }> = {
  car: { near: 50, far: 300 },
  bike: { near: 25, far: 120 },
  walk: { near: 15, far: 60 },
};
const NEAR_SECONDS = 6;
const FAR_SECONDS = 30;

const CHIME_DISTANCES: Record<Profile, number> = {
  car: 80,
  bike: 40,
  walk: 20,
};
const CHIME_SECONDS = 10;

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

/** Only once and only before a turn, a little sooner than the voice says it. */
export const shouldChime = (
  mode: Profile,
  speed: number,
  { next, nextIndex, distanceToNext }: Progress,
  spoken: Set<string>,
) => {
  const key = `${nextIndex}-chime`;
  const distance = Math.max(CHIME_DISTANCES[mode], speed * CHIME_SECONDS);
  if (!isTurn(next) || distanceToNext > distance || spoken.has(key)) {
    return false;
  }
  spoken.add(key);
  return true;
};

/** Nobody needs to know it's 237 m */
export const roundDistance = (meters: number) => {
  if (meters >= 1000) return meters;
  if (meters >= 200) return Math.round(meters / 50) * 50;
  return Math.round(meters / 10) * 10;
};
