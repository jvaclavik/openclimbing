import { Feature, FeatureTags } from '../../../../services/types';
import { getSplitPathTags } from '../../../../services/images/pathTags';
import { osmToClimbingRoutes } from '../contexts/osmToClimbingRoutes';
import {
  getClimbingRouteUpdates,
  getStalePathContinuations,
} from '../useSaveCragFactory';
import { stringifyPath } from '../utils/pathUtils';
import { PathPoints } from '../types';

const PATH = 'wikimedia_commons:path';

const makePoints = (count: number): PathPoints =>
  Array.from({ length: count }, (_, i) => ({
    x: 0.12345 + i * 0.01,
    y: 0.98765 - i * 0.01,
    units: 'percentage',
    type: i % 2 ? 'bolt' : undefined,
  }));

const cragWithRoute = (routeTags: FeatureTags): Feature =>
  ({
    type: 'Feature',
    center: [14, 50],
    osmMeta: { type: 'relation', id: 1 },
    tags: { climbing: 'crag' },
    properties: { class: 'climbing', subclass: 'climbing' },
    memberFeatures: [
      {
        type: 'Feature',
        center: [14, 50],
        osmMeta: { type: 'node', id: 2 },
        tags: { climbing: 'route', ...routeTags },
        properties: { class: 'climbing', subclass: 'climbing' },
      },
    ],
  }) as Feature;

const longTags = {
  wikimedia_commons: 'File:Crag.jpg',
  ...getSplitPathTags(PATH, stringifyPath(makePoints(40))),
};

const loadRoutes = (routeTags: FeatureTags) =>
  osmToClimbingRoutes(cragWithRoute(routeTags));

describe('saving long route lines', () => {
  it('reads `…:path` + `…:path#N` as one line', () => {
    expect(longTags[`${PATH}#2`]).toBeDefined();
    const [route] = loadRoutes(longTags);
    expect(route.paths['Crag.jpg']).toHaveLength(40);
  });

  it('an untouched long line produces no changes', () => {
    expect(getClimbingRouteUpdates(loadRoutes(longTags))).toEqual([]);
  });

  it('an untouched old-style short line produces no changes', () => {
    const tags = {
      wikimedia_commons: 'File:Crag.jpg',
      [PATH]: stringifyPath(makePoints(5)),
    };
    expect(getClimbingRouteUpdates(loadRoutes(tags))).toEqual([]);
  });

  it('extending a short line past 255 chars writes `#2`', () => {
    const routes = loadRoutes({
      wikimedia_commons: 'File:Crag.jpg',
      [PATH]: stringifyPath(makePoints(5)),
    });
    routes[0].paths['Crag.jpg'] = makePoints(25);

    const [{ updatedTags }] = getClimbingRouteUpdates(routes);
    expect(Object.keys(updatedTags)).toEqual([PATH, `${PATH}#2`]);
    expect(updatedTags[PATH].length).toBeLessThanOrEqual(255);
  });

  it('deleting points deletes `#N` keys that are no longer needed', () => {
    const routes = loadRoutes(longTags);
    routes[0].paths['Crag.jpg'] = makePoints(3);

    const [{ updatedTags }] = getClimbingRouteUpdates(routes);
    const continuationKeys = Object.keys(longTags).filter((k) =>
      k.startsWith(`${PATH}#`),
    );
    expect(updatedTags).toEqual({
      [PATH]: stringifyPath(makePoints(3)),
      ...Object.fromEntries(continuationKeys.map((k) => [k, ''])),
    });
  });
});

describe('getStalePathContinuations', () => {
  it('deletes continuations present only in the fresh tags', () => {
    const fresh = { [PATH]: 'a', [`${PATH}#2`]: 'b', [`${PATH}#3`]: 'c' };
    const updated = { [PATH]: 'x', [`${PATH}#2`]: 'y' };
    expect(getStalePathContinuations(fresh, updated)).toEqual({
      [`${PATH}#3`]: '',
    });
  });

  it('leaves other tags alone', () => {
    const fresh = { description: 'a', 'description#2': 'b' };
    expect(getStalePathContinuations(fresh, { [PATH]: 'x' })).toEqual({});
  });
});
