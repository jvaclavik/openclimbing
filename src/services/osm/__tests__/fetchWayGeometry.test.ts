import { fetchWayGeometry, isAreaWay } from '../fetchWayGeometry';
import * as fetch from '../../fetch';

jest.mock('../../fetch', () => ({ fetchJson: jest.fn() }));

const fetchJson = fetch.fetchJson as jest.Mock;

const node = (id: number, lon: number, lat: number) => ({
  type: 'node',
  id,
  lon,
  lat,
});

describe('fetchWayGeometry', () => {
  beforeEach(() => jest.clearAllMocks());

  it('builds a LineString for an open way (path)', async () => {
    fetchJson.mockResolvedValue({
      elements: [
        node(1, 10, 50),
        node(2, 11, 51),
        { type: 'way', id: 100, nodes: [1, 2] },
      ],
    });

    expect(await fetchWayGeometry(100)).toEqual({
      type: 'LineString',
      coordinates: [
        [10, 50],
        [11, 51],
      ],
    });
  });

  it('builds a Polygon for a closed way (parking area)', async () => {
    fetchJson.mockResolvedValue({
      elements: [
        node(1, 0, 0),
        node(2, 1, 0),
        node(3, 1, 1),
        { type: 'way', id: 101, nodes: [1, 2, 3, 1] },
      ],
    });

    expect(await fetchWayGeometry(101)).toEqual({
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
        ],
      ],
    });
  });

  it('keeps a closed path a LineString', async () => {
    fetchJson.mockResolvedValue({
      elements: [
        node(1, 0, 0),
        node(2, 1, 0),
        node(3, 1, 1),
        {
          type: 'way',
          id: 103,
          nodes: [1, 2, 3, 1],
          tags: { highway: 'path' },
        },
      ],
    });
    expect((await fetchWayGeometry(103))?.type).toBe('LineString');
  });

  it('builds a Polygon for a closed highway with area=yes', async () => {
    fetchJson.mockResolvedValue({
      elements: [
        node(1, 0, 0),
        node(2, 1, 0),
        node(3, 1, 1),
        {
          type: 'way',
          id: 104,
          nodes: [1, 2, 3, 1],
          tags: { highway: 'pedestrian', area: 'yes' },
        },
      ],
    });
    expect((await fetchWayGeometry(104))?.type).toBe('Polygon');
  });

  it('caches by way id and retries after a failure', async () => {
    fetchJson.mockRejectedValueOnce(new Error('network'));
    expect(await fetchWayGeometry(102)).toBeUndefined();

    fetchJson.mockResolvedValue({
      elements: [
        node(1, 0, 0),
        node(2, 1, 1),
        { type: 'way', id: 102, nodes: [1, 2] },
      ],
    });
    await fetchWayGeometry(102);
    await fetchWayGeometry(102);
    expect(fetchJson).toHaveBeenCalledTimes(2);
  });
});

describe('isAreaWay', () => {
  it.each([
    [{ highway: 'path' }, false],
    [{ highway: 'path', area: 'no' }, false],
    [{ barrier: 'fence' }, false],
    [{ natural: 'cliff' }, false],
    [{ amenity: 'parking', area: 'no' }, false],
    [{ highway: 'pedestrian', area: 'yes' }, true],
    [{ amenity: 'parking' }, true],
    [{ natural: 'wood' }, true],
    [{}, true],
  ])('%j → %s', (tags, expected) => {
    expect(isAreaWay(tags)).toBe(expected);
  });
});
