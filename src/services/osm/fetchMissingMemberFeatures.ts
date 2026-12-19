import { getShortId } from '../helpers';
import { fetchOverpass } from '../overpass/fetchOverpass';
import { fetchSchemaTranslations } from '../tagging/translations';
import { Feature, RelationMember } from '../types';
import { getItemsMap, getMemberFeatures } from './helpers';

// an area can list dozens of paths – don't build a huge Overpass query
const MAX_MISSING_MEMBERS = 100;

const memberKey = ({ type, ref }: RelationMember) =>
  getShortId({ type, id: ref });

// The climbing-tiles DB stores only climbing features, so members like
// parking, toilets or approach paths are absent from `memberFeatures` when
// the feature was loaded from it (see fetchFeatureFromTiles()).
export const getMissingMembers = (feature: Feature): RelationMember[] => {
  const resolved = new Set(
    (feature.memberFeatures ?? []).map(({ osmMeta }) => getShortId(osmMeta)),
  );
  return (feature.members ?? [])
    .filter((member) => !resolved.has(memberKey(member)))
    .slice(0, MAX_MISSING_MEMBERS);
};

const OVERPASS_SET = { node: 'node', way: 'way', relation: 'rel' } as const;

const getIdsQuery = (members: RelationMember[]) =>
  (['node', 'way', 'relation'] as const)
    .map((type) => {
      const ids = members.filter((m) => m.type === type).map((m) => m.ref);
      return ids.length ? `${OVERPASS_SET[type]}(id:${ids.join(',')});` : '';
    })
    .join('');

export const fetchMissingMemberFeatures = async (
  members: RelationMember[],
): Promise<Feature[]> => {
  if (!members.length) {
    return [];
  }

  const query = `[out:json];(${getIdsQuery(members)});out center qt;`;
  const [overpass] = await Promise.all([
    fetchOverpass(query),
    fetchSchemaTranslations(), // needed by addSchemaToFeature()
  ]);

  return getMemberFeatures(members, getItemsMap(overpass.elements));
};
