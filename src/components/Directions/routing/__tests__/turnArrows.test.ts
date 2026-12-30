import { getDistance } from '../../../../helpers/getDistance';
import { LonLat } from '../../../../services/types';
import { RouterResponse } from '../types';
import { getTurnArrows } from '../turnArrows';

// north 111 m, east 72 m, north 111 m
const coordinates = [
  [14, 50],
  [14, 50.001],
  [14.001, 50.001],
  [14.001, 50.002],
];

const getArrows = (steps: [sign: number, from: number, to: number][]) =>
  getTurnArrows(
    {
      geojson: { type: 'LineString', coordinates },
      instructions: steps.map(([sign, from, to]) => ({
        sign,
        interval: [from, to],
      })) as RouterResponse['instructions'],
    },
    'car',
  ).features;

const getLength = (line: number[][]) =>
  line
    .slice(1)
    .reduce(
      (sum, p, i) => sum + getDistance(line[i] as LonLat, p as LonLat),
      0,
    );

describe('getTurnArrows', () => {
  it('draws an arrow through every turn', () => {
    const arrows = getArrows([
      [0, 0, 1],
      [2, 1, 2],
      [-2, 2, 3],
      [4, 3, 3],
    ]);
    expect(arrows).toHaveLength(4); // 2 lines and 2 heads

    const [line, head] = arrows;
    const points = line.geometry.coordinates as number[][];
    expect(points).toHaveLength(3);
    expect(points[1]).toEqual([14, 50.001]);
    expect(getLength(points)).toBeCloseTo(50, 0);
    expect(head.geometry.coordinates).toEqual(points[2]);
    expect(head.properties.bearing).toBeCloseTo(90, 0);
    expect(arrows[3].properties.bearing).toBeCloseTo(0, 0);
  });

  it('leads through the whole roundabout', () => {
    const [line] = getArrows([
      [0, 0, 1],
      [6, 1, 2],
      [0, 2, 3],
      [4, 3, 3],
    ]);
    expect(getLength(line.geometry.coordinates as number[][])).toBeCloseTo(
      50 + getDistance([14, 50.001], [14.001, 50.001]),
      0,
    );
  });

  it('draws nothing without turns', () => {
    expect(
      getArrows([
        [0, 0, 3],
        [4, 3, 3],
      ]),
    ).toEqual([]);
  });
});
