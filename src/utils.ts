import {
  Feature,
  FeatureTags,
  LonLat,
  LonLatRounded,
  LonLatBoth,
} from './services/types';

// Accuracy = 1m, see https://gis.stackexchange.com/questions/8650/measuring-accuracy-of-latitude-and-longitude
export const roundDeg = (deg) => (deg.toFixed ? deg.toFixed(5) : deg);

export const positionToDeg = ([lon, lat]: LonLatBoth) =>
  `${roundDeg(lat)}° ${roundDeg(lon)}°`;

export const positionToDegUrl = ([lon, lat]: LonLatBoth) =>
  `${roundDeg(lat)},${roundDeg(lon)}`;

// Degrees and Minutes
const toDM = (x) =>
  `${Math.floor(x)}° ${((x - Math.floor(x)) * 60).toFixed(3)}'`;

export const positionToDM = ([lat, lon]: LonLatBoth) =>
  `${toDM(lat)} ${toDM(lon)}`;

// https://wiki.openstreetmap.org/wiki/Zoom_levels
// https://medium.com/techtrument/how-many-miles-are-in-a-pixel-a0baf4611fff
// const metersPerPxOnEquator = 156543.03392
// const mPerPx = metersPerPxOnEquator * Math.cos(lat * Math.PI / 180) / Math.pow(2, zoom)
export const getRoundedPosition = (
  [lon, lat]: LonLat,
  zoom: number,
): LonLatRounded => {
  const degPerPx = Math.cos((lat * Math.PI) / 180) / 2 ** zoom;
  const exp = Math.round(Math.log10(degPerPx)) * -1;
  return [lon.toFixed(exp), lat.toFixed(exp)];
};

export const roundedToDegUrl = ([lon, lat]: LonLatRounded) => `${lat},${lon}`;
export const roundedToDeg = ([lon, lat]: LonLatRounded) => `${lat}° ${lon}°`;

export const getUtfStrikethrough = (text: string) =>
  text
    .split('')
    .map((char) => `${char}\u0336`)
    .join('');

export const join = (a, sep, b) => `${a || ''}${a && b ? sep : ''}${b || ''}`;

// osm-auth's xhr() rejects with the raw XHR ProgressEvent on network failures,
// which has no .message/.responseText and stringifies to "[object ...Event]".
export const getErrorMessage = (err: any) => {
  if (err instanceof Event) {
    return 'Network error, please check your connection and try again.';
  }
  return err?.responseText ?? err?.message ?? String(err);
};

export const publishDbgObject = (key, value) => {
  if (typeof window !== 'undefined') {
    // @ts-ignore
    if (!window.dbg) window.dbg = {};
    // @ts-ignore
    window.dbg[key] = value;
    // @ts-ignore
    if (!window.d) window.d = {};
    // @ts-ignore
    window.d[key] = value;
  }
};

export const not =
  <T>(predicate: (item: T) => boolean) =>
  (item: T) =>
    !predicate(item);

export const isClimbingRoute = (tags: FeatureTags) =>
  ['route_bottom', 'route_top', 'route'].includes(tags.climbing);

const hasClimbingTag = (tags: FeatureTags) =>
  tags.sport === 'climbing' ||
  Object.keys(tags).some(
    (key) => key === 'climbing' || key.startsWith('climbing:'),
  );

const isTowerOrCliff = (tags: FeatureTags) =>
  tags.natural === 'peak' || tags.natural === 'cliff';

// Destinations in an area list: crag/boulder/peak/stone/… with climbing tags.
// `climbing=route_bottom` on a peak/cliff is often just the access node.
export const isClimbingCragLike = (tags: FeatureTags) => {
  if (!tags || tags.climbing === 'area') return false;
  if (tags.climbing === 'gym' || tags.climbing === 'ferrata') return false;
  if (isClimbingRoute(tags) && !isTowerOrCliff(tags)) return false;
  return hasClimbingTag(tags);
};

// Members of a climbing area/crag that aren't climbing themselves – parking,
// toilets, drinking water, info boards, approach paths… Untagged members
// (geometry-only nodes) aren't places.
export const isClimbingRelatedPlace = (tags: FeatureTags = {}) =>
  Object.keys(tags).length > 0 &&
  !hasClimbingTag(tags) &&
  !isTowerOrCliff(tags);

export const isClimbingCragOrArea = (tags: FeatureTags) =>
  tags.climbing === 'crag' || tags.climbing === 'area';

// decides whether to fetch memberFeatures
export const isClimbingRelation = (feature: Feature) =>
  feature.osmMeta.type === 'relation' && isClimbingCragOrArea(feature.tags);

export const isClimbingCrag = (feature: Feature) =>
  feature.osmMeta.type === 'relation' && feature.tags.climbing === 'crag';

export const isFeatureClimbingRoute = (feature: Feature) =>
  isClimbingRoute(feature?.tags) && !isClimbingCragLike(feature?.tags);

export const isRouteMaster = ({
  tags,
  osmMeta,
}: WithTags & { osmMeta: { type: string } }) =>
  tags.type === 'route_master' && osmMeta.type === 'relation';

type WithTags = {
  tags: Feature['tags'];
};

export const isPublictransportStop = ({ tags }: WithTags) =>
  Object.keys(tags).includes('public_transport') ||
  tags.railway === 'station' ||
  tags.railway === 'halt';

export const isPublictransportRoute = ({ tags }: WithTags) =>
  tags.type === 'route';
