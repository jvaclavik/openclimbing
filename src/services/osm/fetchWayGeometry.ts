import { fetchJson } from '../fetch';
import type { Polygon } from 'geojson';
import { FeatureTags, LineString } from '../types';
import { OsmResponse } from './types';
import { getOsmFullUrl } from './urls';

export type WayGeometry = LineString | Polygon;

// Tags of closed ways that are still lines (a loop path, a fence, a cliff …)
// unless tagged `area=yes`.
const LINEAR_KEYS = ['highway', 'barrier', 'railway', 'waterway', 'power'];
const LINEAR_VALUES: Record<string, string[]> = {
  natural: ['cliff', 'ridge', 'arete', 'tree_row', 'coastline'],
  man_made: ['embankment', 'cutline'],
};

export const isAreaWay = (tags: FeatureTags = {}) => {
  if (tags.area === 'yes') return true;
  if (tags.area === 'no') return false;
  if (LINEAR_KEYS.some((key) => tags[key])) return false;
  return !Object.entries(LINEAR_VALUES).some(([key, values]) =>
    values.includes(tags[key]),
  );
};

const cache = new Map<number, Promise<WayGeometry | undefined>>();

const toGeometry = (
  wayId: number,
  { elements }: OsmResponse,
): WayGeometry | undefined => {
  const way = elements.find((e) => e.type === 'way' && e.id === wayId) as
    | { nodes?: number[]; tags?: FeatureTags }
    | undefined;
  const nodes = new Map(
    elements.filter((e) => e.type === 'node').map((n) => [n.id, n]),
  );
  const coordinates = (way?.nodes ?? [])
    .map((id) => nodes.get(id))
    .filter(Boolean)
    .map(({ lon, lat }) => [lon, lat] as [number, number]);

  if (coordinates.length < 2) {
    return undefined;
  }

  const first = way.nodes[0];
  const isClosed = coordinates.length > 3 && first === way.nodes.at(-1);
  return isClosed && isAreaWay(way.tags)
    ? { type: 'Polygon', coordinates: [coordinates] }
    : { type: 'LineString', coordinates };
};

// Way members loaded via `out center` or the climbing-tiles DB carry only a
// center point. The OSM API is used instead of Overpass – it is reliable and
// a single /full request is cheap.
export const fetchWayGeometry = (wayId: number) => {
  if (!cache.has(wayId)) {
    const promise = fetchJson<OsmResponse>(
      getOsmFullUrl({ type: 'way', id: wayId }),
    )
      .then((response) => toGeometry(wayId, response))
      .catch(() => {
        cache.delete(wayId); // allow a retry on the next hover
        return undefined;
      });
    cache.set(wayId, promise);
  }
  return cache.get(wayId);
};
