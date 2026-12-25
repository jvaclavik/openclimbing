import { LonLat } from '../../services/types';
import { encodeUrl } from '../../helpers/utils';
import { intl } from '../../services/intl';
import { Option } from '../SearchBox/types';
import { getDirectionsCoordsOption } from '../SearchBox/options/coords';
import { getOptionToLonLat } from '../SearchBox/getOptionToLonLat';
import { getOptionLabel } from '../SearchBox/getOptionLabel';

export const splitByFirstTilda = (str: string) => {
  if (!str) {
    return [undefined, undefined];
  }
  const index = str.indexOf('~');
  if (index === -1) {
    return [str, undefined];
  }
  return [str.slice(0, index), str.slice(index + 1)];
};

const getOptionToUrl = (point: Option) => {
  const lonLat = getOptionToLonLat(point);
  return `${lonLat.join(',')}~${getOptionLabel(point)}`;
};

export const buildUrl = (mode: 'car' | 'bike' | 'walk', points: Option[]) => {
  const urlParts = points.map(getOptionToUrl).join('/');
  return encodeUrl`/directions/${mode}/${urlParts}`;
};

const urlCoordsToLonLat = (coords: string) =>
  coords.split(',').map(Number) as LonLat;

export const parseUrlParts = (urlParts: string[]): Option[] =>
  urlParts.map((urlPart) => {
    const [coords, label] = splitByFirstTilda(urlPart);
    return getDirectionsCoordsOption(urlCoordsToLonLat(coords), label);
  });

const toDecimal = (value: number) =>
  value.toLocaleString(intl.lang || undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

const getHumanMetric = (meters: number) => {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${toDecimal(meters / 1000)} km`;
};

const getHumanImperial = (meters: number) => {
  const miles = meters * 0.000621371192;
  if (miles < 1) {
    return `${Math.round(miles * 5280)} ft`;
  }
  return `${toDecimal(miles)} mi`;
};

export const toHumanDistance = (isImperial: boolean, meters: number) =>
  isImperial ? getHumanImperial(meters) : getHumanMetric(meters);

/** Always in the small units, a mountain is not 1.2 km high. */
export const toHumanElevation = (isImperial: boolean, meters: number) =>
  isImperial ? `${Math.round(meters / 0.3048)} ft` : `${Math.round(meters)} m`;

export const toHumanTime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const minutesStr = minutes < 10 ? `0${minutes}` : minutes;
  return hours > 0 ? `${hours}:${minutesStr} h` : `${minutes} min`;
};

export const getArrivalTime = (seconds: number) =>
  new Date(Date.now() + seconds * 1000).toLocaleTimeString(
    intl.lang || undefined,
    { hour: 'numeric', minute: '2-digit' },
  );
