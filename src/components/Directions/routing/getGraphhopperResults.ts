import { Profile, RouterResponse } from './types';
import { LonLat } from '../../../services/types';
import { fetchJson } from '../../../services/fetch';
import { intl } from '../../../services/intl';

const API_KEY = process.env.NEXT_PUBLIC_API_KEY_GRAPHHOPPER;

export const profiles: Record<Profile, string> = {
  car: 'car',
  bike: 'bike',
  walk: 'foot',
};

export const getGraphhopperResults = async (
  mode: Profile,
  points: LonLat[],
): Promise<RouterResponse> => {
  const profile = profiles[mode];
  const graphhopperPoints = points.map((point) => point.toReversed().join(','));
  const urlPoints = graphhopperPoints
    .map((point) => `point=${point}&`)
    .join('');

  const url = `https://graphhopper.com/api/1/route?${urlPoints}vehicle=${profile}&key=${API_KEY}&type=json&points_encoded=false&elevation=true&snap_prevention=ferry&locale=${intl.lang || 'en'}`;

  const data = await fetchJson(url);

  // "bbox":[11.588883,49.926107,11.812509,50.35675], or 6 numbers with elevation
  const { bbox } = data.paths[0];
  const [w, n, e, s] = bbox.filter(
    (_: number, i: number) => bbox.length === 4 || i % 3 !== 2,
  );

  return {
    time: data.paths[0].time / 1000,
    distance: data.paths[0].distance,
    totalAscent: data.paths[0].ascend,
    totalDescent: data.paths[0].descend,
    router: 'GraphHopper',
    link: 'https://graphhopper.com/',
    bbox: { w, s, e, n },
    geojson: data.paths[0].points,
    instructions: data.paths[0].instructions,
  };
};
