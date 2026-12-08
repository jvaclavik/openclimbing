import { useEffect, useState } from 'react';
import { getGlobalMap, mapCreatedPromise } from '../../services/mapStorage';

export const useMapInstance = () => {
  const [map, setMap] = useState(getGlobalMap);
  useEffect(() => {
    if (map) return undefined;
    let cancelled = false;
    mapCreatedPromise.then((created) => {
      if (!cancelled) setMap(created);
    });
    return () => {
      cancelled = true;
    };
  }, [map]);
  return map;
};
