import {
  getElevationAt,
  getElevationProfile,
  getProfilePath,
} from '../elevation';
import { Track } from '../navigation/track';

const createTrack = (elevations: (number | undefined)[]) =>
  ({ elevations, distances: [0, 100, 400], length: 400 }) as Track;

describe('getElevationProfile', () => {
  it('is even along the route, no matter where its points are', () => {
    const { elevations, min, max } = getElevationProfile(
      createTrack([200, 300, 0]),
    );
    expect([min, max]).toEqual([0, 300]);
    expect(elevations[0]).toBe(200);
    expect(elevations[80]).toBe(300); // 100 m
    expect(elevations[200]).toBe(150); // 250 m
    expect(elevations[320]).toBe(0);
  });

  it('reads the elevation anywhere', () => {
    const profile = getElevationProfile(createTrack([200, 300, 0]));
    expect(getElevationAt(profile, 0)).toBe(200);
    expect(getElevationAt(profile, 0.128)).toBeCloseTo(251.2);
    expect(getElevationAt(profile, 1)).toBe(0);
  });

  it('is not known without elevations', () => {
    expect(getElevationProfile(createTrack([1, undefined, 2]))).toBe(null);
  });

  it('draws a flat route as flat', () => {
    const getHeights = (elevations: number[]) =>
      getProfilePath(getElevationProfile(createTrack(elevations)))
        .match(/L[\d.]+ [\d.]+/g)
        .slice(0, -1)
        .map((point) => Number(point.split(' ')[1]));
    expect(Math.min(...getHeights([200, 202, 200]))).toBeGreaterThan(80);
    expect(Math.min(...getHeights([200, 800, 200]))).toBeCloseTo(8);
  });
});
