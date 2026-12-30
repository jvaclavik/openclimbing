import { useEffect, useState } from 'react';
import { getCountryCode } from '../../services/osm/getCountryCode';
import { Feature } from '../../services/types';
import { useMapStateContext } from './MapStateContext';

const CZ_BBOX = { west: 12.09, south: 48.55, east: 18.87, north: 51.06 };

const isInCzBbox = (lat: number, lon: number) =>
  lon > CZ_BBOX.west &&
  lon < CZ_BBOX.east &&
  lat > CZ_BBOX.south &&
  lat < CZ_BBOX.north;

/** Whether the centre of the map lies in Czechia – for the data which end there. */
export const useIsInCzechia = () => {
  const { view } = useMapStateContext();
  const lat = parseFloat(view[1]);
  const lon = parseFloat(view[2]);
  const isNear = isInCzBbox(lat, lon);
  // the last known answer is kept while a new one is being resolved
  const [isInside, setIsInside] = useState(false);

  useEffect(() => {
    if (!isNear) {
      setIsInside(false);
      return undefined;
    }
    let active = true;
    getCountryCode({ center: [lon, lat] } as Feature).then((countryCode) => {
      // null means the lookup failed – then the bbox has to do
      if (active) setIsInside(countryCode === null || countryCode === 'cz');
    });
    return () => {
      active = false;
    };
  }, [isNear, lat, lon]);

  return isNear && isInside;
};
