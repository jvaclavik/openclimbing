import { getCourse, getUserBearing } from '../userBearing';

const base = {
  mode: 'car' as const,
  speed: 10,
  gps: 100,
  compass: 200,
  route: 90,
  last: 300,
};

describe('getUserBearing', () => {
  it('follows the route while driving along it', () => {
    expect(getUserBearing(base)).toBe(90);
  });

  it('shows going the opposite way or off the route', () => {
    expect(getUserBearing({ ...base, gps: 270 })).toBe(270);
    expect(getUserBearing({ ...base, route: null })).toBe(100);
  });

  it('keeps the direction when a car stops', () => {
    expect(getUserBearing({ ...base, speed: 0, gps: null })).toBe(300);
    expect(getUserBearing({ ...base, speed: 0, gps: null, last: null })).toBe(
      90,
    );
  });

  it('uses the compass for walking and a standing bike', () => {
    expect(getUserBearing({ ...base, mode: 'walk', speed: 1 })).toBe(200);
    expect(getUserBearing({ ...base, mode: 'bike', speed: 0 })).toBe(200);
    expect(getUserBearing({ ...base, mode: 'bike' })).toBe(90);
  });

  it('works without a compass', () => {
    const walk = { ...base, mode: 'walk' as const, compass: null };
    expect(getUserBearing({ ...walk, speed: 2 })).toBe(90);
    expect(getUserBearing({ ...walk, speed: 2, gps: null })).toBe(90);
  });
});

describe('getCourse', () => {
  it('stays along the route when a pedestrian looks around', () => {
    expect(getCourse({ ...base, mode: 'walk', speed: 1 })).toBe(90);
    expect(getCourse({ ...base, mode: 'walk', speed: 0, gps: null })).toBe(90);
  });

  it('follows the movement out of the route', () => {
    expect(getCourse({ ...base, mode: 'walk', speed: 2, route: null })).toBe(
      100,
    );
    expect(getCourse({ ...base, mode: 'walk', speed: 1, route: null })).toBe(
      300,
    );
  });

  it('keeps the direction when a car stops', () => {
    expect(getCourse({ ...base, speed: 0, gps: null })).toBe(300);
  });
});
