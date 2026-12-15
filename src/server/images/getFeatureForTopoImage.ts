import { fetchWithMemberFeatures } from '../../services/osm/fetchWithMemberFeatures';
import { Feature, OsmId } from '../../services/types';
import { getClimbingFeature } from '../climbing-tiles/getClimbingFeature';

/**
 * Feature used both to decide which routes sit on which photo and to render
 * that photo. Callers address a photo by its index in `imageDefs`, so they
 * must share this loader — otherwise a stale OSM copy and a newer tiles
 * snapshot point the same index at different pictures.
 *
 * Default is the climbing-tiles DB. `nocache` skips it and reads OSM directly
 * (the share dialog's refresh button).
 */
export const getFeatureForTopoImage = async (
  osmId: OsmId,
  nocache: boolean,
): Promise<Feature> => {
  if (!nocache) {
    try {
      return (await getClimbingFeature(
        osmId.type,
        osmId.id,
      )) as unknown as Feature;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.log(
        'topo image: climbing-tiles miss, falling back to OSM:',
        e instanceof Error ? e.message : e,
      );
    }
  }
  return fetchWithMemberFeatures(osmId, { nocache });
};
