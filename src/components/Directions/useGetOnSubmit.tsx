import { useCallback, useEffect, useRef } from 'react';
import Router, { useRouter } from 'next/router';
import * as Sentry from '@sentry/nextjs';
import { Option } from '../SearchBox/types';
import { PointsTooFarError, Profile, RoutingResult } from './routing/types';
import { type ShowToast, useSnackbar } from '../utils/SnackbarContext';
import { buildUrl, parseUrlParts } from './helpers';
import {
  destroyRouting,
  getLastMode,
  handleRouting,
} from './routing/handleRouting';
import { getOptionToLonLat } from '../SearchBox/getOptionToLonLat';
import { getLastFeature } from '../../services/lastFeatureStorage';
import { getDirectionsCoordsOption } from '../SearchBox/options/coords';
import { getLabel } from '../../helpers/featureLabel';
import { t } from '../../services/intl';
import { FetchError } from '../../services/helpers';
import { LonLat } from '../../services/types';
import { mapCreatedPromise } from '../../services/mapStorage';
import { useDirectionsContext } from './DirectionsContext';
import {
  EMPTY_POINTS,
  getFilledPoints,
  getViaIndex,
  insertPoint,
  isRoutable,
  movePoint,
  Points,
  removePoint,
  setPointAt,
} from './pointsHelpers';
import { getGrantedLocation } from './geolocation';

const showRoutingError = (showToast: ShowToast, error: unknown) => {
  if (error instanceof PointsTooFarError) {
    showToast(t('directions.error.too_far'), 'warning');
    return;
  }
  Sentry.captureException(error);
  const detail =
    error instanceof FetchError ? `code ${error.code}` : `– ${error}`;
  showToast(`${t('error')} ${detail}`, 'error');
};

type SetResult = (result: RoutingResult | null) => void;

export const useRoute = (setResult: SetResult) => {
  const { setLoading } = useDirectionsContext();
  const { showToast } = useSnackbar();

  return useCallback(
    async (mode: Profile, points: Option[]) => {
      setLoading(true);
      try {
        const result = await handleRouting(mode, points.map(getOptionToLonLat));
        if (!result) return; // a newer request is running
        setResult(result);
      } catch (error) {
        destroyRouting();
        setResult(null);
        showRoutingError(showToast, error);
      }
      setLoading(false);
    },
    [setLoading, setResult, showToast],
  );
};

export const getMyLocationOption = (lonLat: LonLat) =>
  getDirectionsCoordsOption(lonLat, t('directions.my_location'));

/** The route is always given by the URL, so it can be shared and reloaded. */
export const useReactToUrl = (setResult: SetResult) => {
  const { points, mode, setMode, setPoints, setLoading, setNavigating } =
    useDirectionsContext();
  const currentRef = useRef({ points, mode });
  currentRef.current = { points, mode };
  const route = useRoute(setResult);
  const router = useRouter();
  const urlParts = router.query.all;

  useEffect(() => {
    let cancelled = false;
    const urlPartsArray = Array.isArray(urlParts) ? urlParts : [];
    const [mode, ...rest] = urlPartsArray as [Profile, ...string[]];

    const loadFromUrl = async () => {
      setLoading(true);
      await mapCreatedPromise; // labels are rounded by the map zoom
      if (cancelled) return;
      const options = parseUrlParts(rest.flatMap((str) => str.split('/')));
      setMode(mode);
      setPoints(options);
      route(mode, options);
    };

    const startNew = async () => {
      setResult(null);
      setMode((prev) => getLastMode() || prev);
      const lastFeature = getLastFeature();
      if (!lastFeature) {
        setPoints(EMPTY_POINTS);
        return;
      }
      const destination = getDirectionsCoordsOption(
        lastFeature.center,
        getLabel(lastFeature),
      );
      setPoints([null, destination]);

      const location = await getGrantedLocation();
      const current = currentRef.current;
      const [start, ...others] = current.points;
      const isUntouched =
        !start && others.length === 1 && others[0] === destination;
      if (cancelled || !location || !isUntouched) return;
      // replace, otherwise browser back would only return here again
      Router.replace(
        buildUrl(current.mode, [getMyLocationOption(location), destination]),
      );
    };

    if (mode && rest.flatMap((str) => str.split('/')).length >= 2) {
      loadFromUrl();
    } else {
      startNew();
    }

    return () => {
      cancelled = true;
      setNavigating(false); // it belongs to the previous route
      setLoading(false);
      destroyRouting();
    };
  }, [
    urlParts,
    route,
    setLoading,
    setMode,
    setNavigating,
    setPoints,
    setResult,
  ]);
};

/** All changes of the route points. Complete points are routed right away. */
export const usePointsActions = () => {
  const { points, setPoints, mode, setMode } = useDirectionsContext();
  const { result, setResult, loading, setLoading } = useDirectionsContext();
  const route = useRoute(setResult);

  const submit = (newPoints: Option[], newMode: Profile) => {
    const url = buildUrl(newMode, newPoints);
    if (url !== Router.asPath.split('#')[0]) {
      Router.push(url);
    } else if (!result && !loading) {
      route(newMode, newPoints); // eg. a removed point was returned
    }
  };

  const change = (newPoints: Points) => {
    setPoints(newPoints);
    if (isRoutable(newPoints)) {
      submit(newPoints, mode);
    } else {
      destroyRouting();
      setResult(null);
      setLoading(false);
    }
  };

  return {
    setPoint: (index: number, option: Option | null) =>
      change(setPointAt(points, index, option)),
    removePoint: (index: number) => change(removePoint(points, index)),
    movePoint: (from: number, to: number) =>
      change(movePoint(points, from, to)),
    reverse: () => change([...points].reverse()),
    addEmpty: () => setPoints([...points, null]),
    addVia: (option: Option) => {
      const filled = getFilledPoints(points);
      const index = getViaIndex(filled, getOptionToLonLat(option));
      change(insertPoint(filled, index, option));
    },
    addStopAt: (index: number, option: Option) =>
      change(insertPoint(getFilledPoints(points), index, option)),
    changeMode: (newMode: Profile) => {
      setMode(newMode);
      const filled = getFilledPoints(points);
      if (filled.length >= 2) submit(filled, newMode);
    },
  };
};
