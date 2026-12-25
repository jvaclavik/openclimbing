import { getTurn, normalizeAngle } from './angles';
import { getHeading, OrientationReading } from './getHeading';

type Listener = (heading: number) => void;

const EVENTS = ['deviceorientationabsolute', 'deviceorientation'];
const SMOOTHING = 0.2;
const MIN_TURN = 1;

const listeners = new Set<Listener>();
let smoothed: number | null = null;
let lastSent: number | null = null;

const handleOrientation = (event: Event) => {
  const heading = getHeading(
    event as unknown as OrientationReading,
    window.screen?.orientation?.angle ?? 0,
  );
  if (heading === null) return;

  smoothed =
    smoothed === null
      ? heading
      : normalizeAngle(smoothed + getTurn(smoothed, heading) * SMOOTHING);
  if (lastSent !== null && Math.abs(getTurn(lastSent, smoothed)) < MIN_TURN) {
    return;
  }
  lastSent = smoothed;
  listeners.forEach((listener) => listener(smoothed));
};

const start = () =>
  EVENTS.forEach((name) => window.addEventListener(name, handleOrientation));

const stop = () => {
  EVENTS.forEach((name) => window.removeEventListener(name, handleOrientation));
  smoothed = null;
  lastSent = null;
};

/** Last heading in degrees, null without a compass (eg. on a computer) */
export const getCompassHeading = () => lastSent;

export const subscribeCompass = (listener: Listener) => {
  if (!listeners.size) start();
  listeners.add(listener);
  if (lastSent !== null) listener(lastSent);
  return () => {
    if (listeners.delete(listener) && !listeners.size) stop();
  };
};

/** iOS asks the user, which works only when called directly by a click. */
export const requestCompassPermission = async () => {
  const { requestPermission } = (window.DeviceOrientationEvent ?? {}) as {
    requestPermission?: () => Promise<string>;
  };
  if (!requestPermission) return;
  try {
    const permission = await requestPermission.call(
      window.DeviceOrientationEvent,
    );
    if (permission === 'granted' && listeners.size) {
      // listeners added before the permission may stay silent
      stop();
      start();
    }
  } catch {
    // not called by a click
  }
};
