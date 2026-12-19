import { fetchJson } from '../fetch';
import type { Polygon } from 'geojson';
import { LineString } from '../types';
import { OsmResponse } from './types';
import { getOsmFullUrl } from './urls';

export type WayGeometry = LineString | Polygon;

const cache = new Map<number, Promise<WayGeometry | undefined>>();

const toGeometry = (
  wayId: number,
  { elements }: OsmResponse,
): WayGeometry | undefined => {
  const way = elements.find((e) => e.type === 'way' && e.id === wayId) as
    | { nodes?: number[] }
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
  return isClosed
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
