import { Astray, updateAstray } from '../astray';

const update = (
  astray: Astray | null,
  seconds: number,
  along: number | null,
  speed: number | null = 10,
) => updateAstray(astray, { mode: 'car', now: seconds * 1000, speed, along });

describe('updateAstray', () => {
  it('warns after a minute, although new routes are being found', () => {
    let astray = update(null, 0, null);
    astray = update(astray, 20, 0); // a new route
    astray = update(astray, 25, 60);
    astray = update(astray, 40, null); // ignored as well
    expect(astray.isWarned).toBe(false);
    astray = update(astray, 60, null);
    expect(astray.isWarned).toBe(true);
    expect(update(astray, 65, 0).isWarned).toBe(true);
  });

  it('ends when the user follows a route', () => {
    let astray = update(null, 0, null);
    astray = update(astray, 5, 1000);
    expect(update(astray, 10, 1100)).not.toBe(null);
    expect(update(astray, 15, 1150)).toBe(null);
    expect(update(null, 20, 1200)).toBe(null);
  });

  it('does not warn about standing', () => {
    const astray = update(null, 0, null);
    expect(update(astray, 70, null, 0).isWarned).toBe(false);
    expect(update(astray, 70, null, null).isWarned).toBe(true);
  });
});
