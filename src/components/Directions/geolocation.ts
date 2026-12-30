import { LonLat } from '../../services/types';

export const getMyLocation = () =>
  new Promise<LonLat>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.longitude, coords.latitude]),
      reject,
      { timeout: 10000, maximumAge: 30000, enableHighAccuracy: true },
    );
  });

/** Only if the user has already allowed it, never shows the browser prompt. */
export const getGrantedLocation = async (): Promise<LonLat | undefined> => {
  try {
    const { state } = await navigator.permissions.query({
      name: 'geolocation',
    });
    return state === 'granted' ? await getMyLocation() : undefined;
  } catch {
    return undefined;
  }
};
