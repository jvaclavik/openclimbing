import { getTurn, normalizeAngle } from '../angles';
import { getCompassHeading, subscribeCompass } from '../compass';
import { getHeading } from '../getHeading';

const read = (alpha: number, beta: number, gamma: number, screenAngle = 0) =>
  getHeading({ alpha, beta, gamma, absolute: true }, screenAngle);

describe('angles', () => {
  it('turns the shorter way', () => {
    expect(getTurn(350, 10)).toBe(20);
    expect(getTurn(10, 350)).toBe(-20);
    expect(normalizeAngle(-10)).toBe(350);
  });
});

describe('getHeading', () => {
  it.each([
    ['flat', 0],
    ['held in a hand', 45],
    ['upright', 90],
    ['leaned back over the head', 110],
  ])('works for a phone %s', (_, beta) => {
    expect(getTurn(0, read(0, beta, 0))).toBeCloseTo(0);
    expect(read(270, beta, 0)).toBeCloseTo(90); // alpha is counterclockwise
    expect(read(90, beta, 0)).toBeCloseTo(270);
  });

  it('works in landscape', () => {
    // rotated to the left, so the right edge of the phone is the top one
    expect(read(0, 0, 0, 90)).toBeCloseTo(90);
    expect(read(0, 0, -90, 90)).toBeCloseTo(90); // upright
  });

  it('uses the compass of iOS', () => {
    const reading = { alpha: 5, beta: 0, gamma: 0, absolute: false };
    expect(getHeading({ ...reading, webkitCompassHeading: 120 }, 0)).toBe(120);
    expect(
      getHeading(
        { ...reading, webkitCompassHeading: 120, webkitCompassAccuracy: -1 },
        0,
      ),
    ).toBe(null);
  });

  it('ignores an orientation unrelated to the north', () => {
    expect(
      getHeading({ alpha: 5, beta: 0, gamma: 0, absolute: false }, 0),
    ).toBe(null);
  });
});

describe('subscribeCompass', () => {
  const turnPhone = (alpha: number) =>
    window.dispatchEvent(
      Object.assign(new Event('deviceorientationabsolute'), {
        alpha,
        beta: 0,
        gamma: 0,
        absolute: true,
      }),
    );

  it('smooths the heading across the north and stops listening', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeCompass(listener);
    turnPhone(10); // 350°
    turnPhone(350); // 10°
    expect(listener.mock.calls[0][0]).toBeCloseTo(350);
    expect(listener.mock.calls[1][0]).toBeCloseTo(354);

    unsubscribe();
    turnPhone(90);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getCompassHeading()).toBe(null);
  });
});
