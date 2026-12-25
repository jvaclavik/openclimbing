import { getGlideDuration, getGlidePlace, movePoint } from '../glide';
import { Track } from '../track';

// 1113 m to the north, then to the east
const track = {
  coords: [
    [14, 0],
    [14, 0.01],
    [14.01, 0.01],
  ],
  elevations: [],
  distances: [0, 1000, 2000],
  length: 2000,
  maneuvers: [],
} as Track;

const from = {
  center: [14, 0.0095] as [number, number],
  bearing: 350,
  route: { track, along: 950 },
};
const to = {
  center: [14.0005, 0.01] as [number, number],
  bearing: 90,
  route: { track, along: 1050 },
};

describe('getGlidePlace', () => {
  it('goes along the route, not straight across a bend', () => {
    const glide = { from, to, start: 100, duration: 1000 };
    expect(getGlidePlace(glide, 100).center[1]).toBeCloseTo(0.0095);
    const middle = getGlidePlace(glide, 600);
    expect(middle.center[0]).toBeCloseTo(14);
    expect(middle.center[1]).toBeCloseTo(0.01);
    expect(middle.bearing).toBe(400); // 40, the shorter way
    expect(getGlidePlace(glide, 5000)).toBe(to);
  });

  it('goes straight outside of the route or on a different one', () => {
    const [x, y] = [14.00025, 0.00975];
    const offRoute = { ...from, route: undefined };
    const oldRoute = { ...from, route: { track: { ...track }, along: 950 } };
    [offRoute, oldRoute].forEach((place) => {
      const glide = { from: place, to, start: 0, duration: 1000 };
      const { center } = getGlidePlace(glide, 500);
      expect(center[0]).toBeCloseTo(x, 6);
      expect(center[1]).toBeCloseTo(y, 6);
    });
  });
});

it('moves a little longer than positions come', () => {
  expect(getGlideDuration(null)).toBe(1000);
  expect(getGlideDuration(1000)).toBeCloseTo(1100);
  expect(getGlideDuration(20)).toBe(300);
  expect(getGlideDuration(60_000)).toBe(1500);
});

it('moves a point in the direction', () => {
  const [lon, lat] = movePoint([14, 60], 90, 1113.2);
  expect(lon).toBeCloseTo(14.02, 3);
  expect(lat).toBeCloseTo(60);
});
