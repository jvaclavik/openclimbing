export const normalizeAngle = (angle: number) => ((angle % 360) + 360) % 360;

/** The shortest turn from one angle to another, -180..180 */
export const getTurn = (from: number, to: number) =>
  normalizeAngle(to - from + 180) - 180;
