import {
  fetchMissingMemberFeatures,
  getMissingMembers,
} from '../fetchMissingMemberFeatures';
import * as overpass from '../../overpass/fetchOverpass';
import { Feature } from '../../types';

jest.mock('../../overpass/fetchOverpass', () => ({ fetchOverpass: jest.fn() }));
jest.mock('../../tagging/translations', () => ({
  fetchSchemaTranslations: jest.fn(),
}));
jest.mock('../../tagging/idTaggingScheme', () => ({
  addSchemaToFeature: (f: unknown) => f,
}));

const fetchOverpass = overpass.fetchOverpass as jest.Mock;

// relation/21998658 (Biblioteca) as loaded from the climbing-tiles DB:
// the crag is resolved, the parking node and the path are not.
const area = {
  tags: { climbing: 'area', type: 'site' },
  members: [
    { type: 'relation', ref: 22074103, role: '' },
    { type: 'way', ref: 642609760, role: '' },
    { type: 'node', ref: 14383407511, role: '' },
  ],
  memberFeatures: [
    { osmMeta: { type: 'relation', id: 22074103 }, tags: { climbing: 'crag' } },
  ],
} as unknown as Feature;

describe('getMissingMembers', () => {
  it('returns members not resolved in memberFeatures', () => {
    expect(getMissingMembers(area)).toEqual([
      { type: 'way', ref: 642609760, role: '' },
      { type: 'node', ref: 14383407511, role: '' },
    ]);
  });

  it('returns nothing when all members are resolved', () => {
    expect(getMissingMembers({ ...area, members: [area.members[0]] })).toEqual(
      [],
    );
  });
});

describe('fetchMissingMemberFeatures', () => {
  beforeEach(() => jest.clearAllMocks());

  it('skips Overpass when nothing is missing', async () => {
    expect(await fetchMissingMemberFeatures([])).toEqual([]);
    expect(fetchOverpass).not.toHaveBeenCalled();
  });

  it('fetches missing members by id and keeps their role and center', async () => {
    fetchOverpass.mockResolvedValue({
      elements: [
        {
          type: 'node',
          id: 14383407511,
          lat: -41.24,
          lon: -71.73,
          tags: { amenity: 'parking' },
        },
        {
          type: 'way',
          id: 642609760,
          center: { lat: -41.25, lon: -71.74 },
          tags: { highway: 'path' },
        },
      ],
    });

    const features = await fetchMissingMemberFeatures([
      { type: 'way', ref: 642609760, role: '' },
      { type: 'node', ref: 14383407511, role: 'parking' },
    ]);

    expect(fetchOverpass).toHaveBeenCalledWith(
      '[out:json];(node(id:14383407511);way(id:642609760););out center qt;',
    );
    expect(
      features.map(({ osmMeta, center }) => [osmMeta.id, osmMeta.role, center]),
    ).toEqual([
      [642609760, '', [-71.74, -41.25]],
      [14383407511, 'parking', [-71.73, -41.24]],
    ]);
  });

  it('fetches all missing members in batches, not only the first 100', async () => {
    fetchOverpass.mockImplementation(async (query: string) => ({
      elements: query
        .match(/\d+/g)
        .map(Number)
        .filter((id) => id >= 1000)
        .map((id) => ({ type: 'node', id, lat: 1, lon: 2, tags: {} })),
    }));
    const members = Array.from({ length: 250 }, (_, i) => ({
      type: 'node' as const,
      ref: 1000 + i,
      role: '',
    }));

    const features = await fetchMissingMemberFeatures(members);

    expect(fetchOverpass).toHaveBeenCalledTimes(3);
    expect(features).toHaveLength(250);
    expect(features.at(-1).osmMeta.id).toBe(1249);
  });
});
