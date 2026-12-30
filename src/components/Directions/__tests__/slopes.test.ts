import { getElevationProfile } from '../elevation';
import { Track } from '../navigation/track';
import { getSlopeColor, getSlopeStops, toHumanSlope } from '../slopes';

const FLAT = 'rgb(61, 174, 75)';
const CLIMB = 'rgb(215, 25, 28)';
const DESCENT = 'rgb(47, 85, 224)';

it('has a color for every slope', () => {
  expect(getSlopeColor(0)).toBe(FLAT);
  expect(getSlopeColor(30)).toBe(CLIMB);
  expect(getSlopeColor(-10)).toBe(DESCENT);
  expect(getSlopeColor(5)).toBe('rgb(245, 179, 1)');
});

it('colors climbs and descents along the route', () => {
  const track = {
    elevations: [200, 200, 400, 200],
    distances: [0, 2000, 3000, 4000],
    length: 4000,
  } as Track;
  const stops = getSlopeStops(track, getElevationProfile(track));
  const at = (ratio: number) =>
    stops.find((stop) => stop.ratio === ratio).color;
  expect(at(0)).toBe(FLAT);
  expect(at(0.25)).toBe(FLAT);
  expect(at(0.625)).toBe(CLIMB);
  expect(at(0.75)).toBe(FLAT); // top of the hill
  expect(at(1)).toBe(DESCENT);
});

it('works for a very short route', () => {
  const track = {
    elevations: [200, 201],
    distances: [0, 20],
    length: 20,
  } as Track;
  const stops = getSlopeStops(track, getElevationProfile(track));
  expect(stops.map(({ ratio }) => ratio)).toEqual([0, 1]);
});

it('shows the direction of a slope', () => {
  expect([4.6, 0.2, -0.3, -7.2].map(toHumanSlope)).toEqual([
    '+5 %',
    '0 %',
    '0 %',
    '−7 %',
  ]);
});
