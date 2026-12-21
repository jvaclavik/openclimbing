import fetch from 'isomorphic-unfetch';
import { isServer } from '../components/helpers';
import { Feature, LonLat, OsmId, OsmType } from './types';
import { join, roundedToDegUrl } from '../utils';
import { PROJECT_URL } from './project';
import { getIdFromShortener, getShortenerSlug } from './shortener';
import { intl } from './intl';
import { LANGUAGES } from '../config.mjs';

export const getShortId = ({ id, type }: OsmId): string =>
  `${String(type)[0].toLowerCase()}${id}`;
export const getUrlOsmId = ({ id, type }: OsmId): string => `${type}/${id}`;

export const getReactKey = (feature: Feature) =>
  getUrlOsmId(feature.osmMeta) +
  '_' +
  (feature.point ? feature.center.join(',') : feature.osmMeta.version);

export const getApiId = (shortId: string): OsmId => {
  const t = String(shortId).trim();
  const c = t[0]?.toLowerCase();
  const type = { w: 'way', n: 'node', r: 'relation' }[c] as OsmType;
  const id = parseInt(t.slice(1), 10);
  return { type, id };
};

/** Canonical `n123` / `w1` key for maps (trim + lowercase type prefix). */
export const normalizeOsmShortIdKey = (shortId: string): string => {
  const t = String(shortId).trim();
  if (!t) {
    return t;
  }
  return t[0].toLowerCase() + t.slice(1);
};

export const isValidOsmShortId = (
  shortId: string | null | undefined,
): boolean => {
  if (shortId == null || !String(shortId).trim()) {
    return false;
  }
  const { type, id } = getApiId(String(shortId));
  return Boolean(type) && Number.isFinite(id) && id >= 1;
};

export const getOsmappLink = (feature: Feature | null) => {
  if (!feature.point && feature?.osmMeta?.id)
    return `/${getUrlOsmId(feature.osmMeta)}`;

  if (feature?.roundedCenter)
    return `/${roundedToDegUrl(feature.roundedCenter)}`;

  return '/';
};

export const getFullOsmappLink = (feature: Feature) =>
  `${PROJECT_URL}${getOsmappLink(feature)}`;

// Link previews (WhatsApp, Messenger, Slack…) are fetched without the user's
// lang cookie, so a shared link must carry the language in its path for the
// preview to render in it. English is the fallback, so it needs no prefix.
export const getShareLangPrefix = () =>
  intl.lang && intl.lang !== 'en' ? `/${intl.lang}` : '';

export const getShareUrl = (path: string) =>
  `${PROJECT_URL}${getShareLangPrefix()}${path === '/' ? '' : path}`;

export const getFeatureShareLink = (feature: Feature, short = false) => {
  const slug = short ? getShortenerSlug(feature.osmMeta) : null;
  if (short && slug === null) return null;
  return getShareUrl(short ? `/${slug}` : getOsmappLink(feature));
};

export const prod = process.env.NODE_ENV === 'production';

export const isValidImage = (url): Promise<boolean> => {
  if (isServer()) {
    return fetch(url).then(
      ({ headers }) => !!headers.get('content-type')?.match(/^image\//),
      () => false,
    );
  }

  return new Promise((resolve) => {
    const imgElement = new Image();
    imgElement.onload = () => resolve(true);
    imgElement.onerror = () => resolve(false);
    imgElement.src = url;
  });
};

export type ImageSize = { width: number; height: number } | null;

export const getImageSize = (url): Promise<ImageSize> =>
  new Promise((resolve) => {
    const imgElement = new Image();
    imgElement.onload = () =>
      resolve({ width: imgElement.width, height: imgElement.height });
    imgElement.onerror = () => resolve(null);
    imgElement.src = url;
  });

// TODO better mexico border + add Australia, New Zealand & South Africa
const polygonUsCan = [[-143, 36], [-117, 32], [-96, 25], [-50, 19], [-56, 71], [-175, 70], [-143, 36]]; // prettier-ignore
const isInside = ([x, y]: LonLat, points) => {
  // ray-casting algorithm based on https://wrf.ecse.rpi.edu/Research/Short_Notes/pnpoly.html
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
};
const isNumberFirst = (loc: LonLat) => loc && isInside(loc, polygonUsCan);

export const buildAddress = (
  {
    'addr:place': place,
    'addr:street': street,
    'addr:housenumber': hnum,
    'addr:conscriptionnumber': cnum, // czech/slovak/hungary
    'addr:streetnumber': snum,
    'addr:city': city,
    'addr:state': state,
    'addr:postcode': postcode,
  }: Record<string, string>,
  position?: LonLat,
) => {
  const number = hnum ?? join(cnum, '/', snum);
  const streetPlace = street ?? place;

  return join(
    isNumberFirst(position)
      ? join(number, ' ', streetPlace)
      : join(streetPlace, ' ', number),
    ', ',
    join(join(postcode, ' ', city), ', ', state),
  );
};

export const doShortenerRedirect = (ctx) => {
  const {
    query: { all },
  } = ctx;

  if (all?.length === 1) {
    const apiId = getIdFromShortener(all[0]);

    if (apiId !== null) {
      // keep the locale prefix (/cs/abcn → /cs/node/123) so shared short
      // links render their link preview in the sharer's language
      const localePrefix = LANGUAGES[ctx.locale] ? `/${ctx.locale}` : '';
      const location = `${localePrefix}/${getUrlOsmId(apiId)}`;

      ctx.res.writeHead(301, { location }).end();
      return true;
    }
  }

  return false;
};

export class FetchError extends Error {
  constructor(
    public message: string = '',
    public code: string,
    public data: string = '',
  ) {
    super();
  }

  toString() {
    const suffix = this.data && ` Data: ${this.data.substring(0, 1000)}`;
    return `Fetch: ${this.message}${suffix}`;
  }
}
