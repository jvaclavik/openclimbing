import { fetchWayGeometry } from '../fetchWayGeometry';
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
