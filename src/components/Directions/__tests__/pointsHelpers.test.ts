import { Option } from '../../SearchBox/types';
import {
  getViaIndex,
  isRoutable,
  movePoint,
  removePoint,
  setPointAt,
} from '../pointsHelpers';

const point = (lon: number): Option => ({
  type: 'coords',
  coords: { center: [lon, 50], label: `${lon}`, sublabel: '' },
});
const [a, b, c] = [point(14), point(15), point(16)];

describe('pointsHelpers', () => {
  it('always keeps start and destination', () => {
    expect(removePoint([a, b], 0)).toEqual([null, b]);
    expect(removePoint([a, b, c], 1)).toEqual([a, c]);
  });

  it('works with empty inputs', () => {
    expect(movePoint([a, null, c], 2, 0)).toEqual([c, a, null]);
    expect(setPointAt([a, b], 1, null)).toEqual([a, null]);
    expect(isRoutable([a, null])).toBe(false);
    expect(isRoutable([a, b])).toBe(true);
  });

  it('puts a stop to the leg with the shortest detour', () => {
    expect(getViaIndex([a, b, c], [14.5, 50.1])).toBe(1);
    expect(getViaIndex([a, b, c], [15.5, 50.1])).toBe(2);
    expect(getViaIndex([a, b, c], [17, 50])).toBe(2);
  });
});
