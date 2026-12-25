import { Profile } from '../routing/types';

const WARN_AFTER = 60_000;
/** m/s, eg. a stop at a petrol station is not a wrong way */
const MIN_SPEED = 0.5;
/** Meters along a route, then the user really follows it. */
const RECOVERED_AFTER: Record<Profile, number> = {
  car: 150,
  bike: 80,
  walk: 40,
};

/**
 * The user left the route and has not followed any since then. New routes are
 * being found meanwhile, but the user may be ignoring all of them.
 */
export type Astray = {
  since: number;
  /** where the user joined the current route */
  joinedAlong: number | null;
  isWarned: boolean;
};

type Position = {
  mode: Profile;
  now: number;
  /** m/s, null when unknown */
  speed: number | null;
  /** meters from the start of the route, null outside of it */
  along: number | null;
};

export const updateAstray = (
  astray: Astray | null,
  { mode, now, speed, along }: Position,
): Astray | null => {
  if (along === null) {
    const since = astray?.since ?? now;
    const isMoving = speed === null || speed >= MIN_SPEED;
    const isWarned =
      !!astray?.isWarned || (isMoving && now - since >= WARN_AFTER);
    return { since, joinedAlong: null, isWarned };
  }
  if (!astray) return null;
  const joinedAlong = astray.joinedAlong ?? along;
  return along - joinedAlong >= RECOVERED_AFTER[mode]
    ? null
    : { ...astray, joinedAlong };
};
