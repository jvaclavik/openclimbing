import { useMemo } from 'react';
import { useQuery } from 'react-query';
import { getShortId } from '../../../services/helpers';
import {
  fetchMissingMemberFeatures,
  getMissingMembers,
} from '../../../services/osm/fetchMissingMemberFeatures';
import { Feature, RelationMember } from '../../../services/types';
import { isClimbingCragOrArea, isClimbingRelatedPlace } from '../../../utils';

const NO_FEATURES: Feature[] = [];

const memberKey = ({ type, ref }: RelationMember) => `${type[0]}${ref}`;

const uniqueBy = <T>(items: T[], getKey: (item: T) => string): T[] => [
  ...new Map(items.map((item) => [getKey(item), item])).values(),
];

export const isParking = ({ tags, osmMeta }: Feature) =>
  tags.amenity === 'parking' || osmMeta.role === 'parking';

/**
 * Parking, toilets, approach paths… which are members of the given crags/areas.
 *
 * Features loaded from the climbing-tiles DB lack non-climbing members, those
 * are fetched from Overpass. Members loaded from OSM are already complete.
 */
export const useRelatedPlaces = (features: Feature[], enabled = true) => {
  const { loaded, missing } = useMemo(() => {
    const parents = features.filter(({ tags }) => isClimbingCragOrArea(tags));
    return {
      loaded: parents.flatMap(({ memberFeatures }) => memberFeatures ?? []),
      missing: uniqueBy(parents.flatMap(getMissingMembers), memberKey),
    };
  }, [features]);

  const { data: fetched = NO_FEATURES } = useQuery(
    ['relatedPlaces', ...missing.map(memberKey)],
    () => fetchMissingMemberFeatures(missing),
    {
      enabled: enabled && missing.length > 0,
      staleTime: Infinity,
      retry: false, // fetchOverpass() has already tried all the instances
    },
  );

  const places = useMemo(
    () =>
      uniqueBy([...loaded, ...fetched], ({ osmMeta }) =>
        getShortId(osmMeta),
      ).filter(({ tags }) => isClimbingRelatedPlace(tags)),
    [loaded, fetched],
  );

  return places;
};
