import { normalizeAngle } from './angles';

export type OrientationReading = Pick<
  DeviceOrientationEvent,
  'alpha' | 'beta' | 'gamma' | 'absolute'
> & {
  /** iOS only, clockwise from the north */
  webkitCompassHeading?: number;
  /** iOS only, negative when the compass is not calibrated */
  webkitCompassAccuracy?: number;
};

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * Where the user looks, in degrees clockwise from the north.
 *
 * It is the direction of the top edge of a phone lying flat, and the direction
 * behind the display of an upright one. Both agree in between, so their sum
 * works for any tilt.
 */
export const getHeading = (
  reading: OrientationReading,
  screenAngle: number,
): number | null => {
  const { alpha, beta, gamma, absolute } = reading;
  if (typeof reading.webkitCompassHeading === 'number') {
    if (reading.webkitCompassAccuracy < 0) return null;
    return normalizeAngle(reading.webkitCompassHeading + screenAngle);
  }
  // a relative angle has a random zero
  if (!absolute || alpha === null || beta === null || gamma === null) {
    return null;
  }

  const [sinA, cosA] = [Math.sin(toRadians(alpha)), Math.cos(toRadians(alpha))];
  const [sinB, cosB] = [Math.sin(toRadians(beta)), Math.cos(toRadians(beta))];
  const [sinG, cosG] = [Math.sin(toRadians(gamma)), Math.cos(toRadians(gamma))];
  const [sinS, cosS] = [
    Math.sin(toRadians(screenAngle)),
    Math.cos(toRadians(screenAngle)),
  ];

  // axes of the device as [east, north, up], see the W3C Device Orientation
  const right = [
    cosA * cosG - sinA * sinB * sinG,
    sinA * cosG + cosA * sinB * sinG,
    -cosB * sinG,
  ];
  const top = [-cosB * sinA, cosA * cosB, sinB];
  const back = [
    -(cosA * sinG + sinA * sinB * cosG),
    -(sinA * sinG - cosA * sinB * cosG),
  ];

  const screenTop = top.map((value, i) => value * cosS + right[i] * sinS);
  const upright = Math.max(0, screenTop[2]);
  const east = screenTop[0] + upright * back[0];
  const north = screenTop[1] + upright * back[1];
  return normalizeAngle((Math.atan2(east, north) * 180) / Math.PI);
};
