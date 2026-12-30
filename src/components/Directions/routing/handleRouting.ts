import { getGlobalMap, mapIdlePromise } from '../../../services/mapStorage';
import * as maplibregl from 'maplibre-gl';
import { LonLat } from '../../../services/types';
import { Profile, RouterResponse, RoutingResult } from './types';
import { getGraphhopperResults } from './getGraphhopperResults';
import { isMobileModeVanilla } from '../../helpers';
import { getFeaturePanelWidth } from '../../utils/featurePanelWidth';
import { HALF_RATIO } from '../../utils/drawerSnap';
import { getDrawerSnap } from '../../utils/mapChromeRegistry';
import { RESULT_PEEK_HEIGHT } from '../consts';
import {
  addLayers,
  hasLayers,
  removeLayers,
  RouteLook,
  updateLook,
} from './routeLayers';

let restoreLayers: (() => void) | undefined;
let drawnMode: Profile | undefined;
let look: RouteLook = { isWrongWay: false, slopes: null };

const removeFromMap = (map: maplibregl.Map) => {
  if (restoreLayers) map.off('styledata', restoreLayers);
  restoreLayers = undefined;
  removeLayers(map);
};

const renderOnMap = (
  map: maplibregl.Map,
  result: RouterResponse,
  mode: Profile,
) => {
  removeFromMap(map);
  drawnMode = mode;
  // setStyle() (map start, another basemap or theme) drops the route layers
  restoreLayers = () => {
    if (hasLayers(map)) return;
    try {
      addLayers(map, result, mode, look);
    } catch {
      // the style is still loading, another styledata event will follow
    }
  };
  restoreLayers();
  map.on('styledata', restoreLayers);
};

let lastRequestId = 0;

/** Colors of the route line, also of the routes drawn later. */
export const setRouteLook = (change: Partial<RouteLook>) => {
  look = { ...look, ...change };
  const map = getGlobalMap();
  if (map && drawnMode) updateLook(map, drawnMode, look);
};

/** Draws a route which has already been found. */
export const showRoute = (result: RoutingResult) => {
  const map = getGlobalMap();
  if (map) renderOnMap(map, result, result.mode);
};

/** Removes the route and ignores the pending request, if any. */
export const destroyRouting = () => {
  lastRequestId += 1;
  const map = getGlobalMap();
  if (map) removeFromMap(map);
};

const LAST_MODE_STORAGE_KEY = 'last-directions-mode';
export const getLastMode = () =>
  window.localStorage?.getItem(LAST_MODE_STORAGE_KEY) as Profile;

/** A fully opened drawer hides the map, so expect it to be lowered to a half. */
const getDrawerHeight = () => {
  const snap = getDrawerSnap();
  return snap === 'half' || snap === 'full'
    ? window.innerHeight * HALF_RATIO
    : RESULT_PEEK_HEIGHT;
};

const getPlanningPadding = () =>
  isMobileModeVanilla()
    ? { left: 40, right: 40, top: 50, bottom: getDrawerHeight() + 30 }
    : { left: getFeaturePanelWidth() + 50, right: 60, top: 110, bottom: 50 };

export const showWholeRoute = (
  { bbox }: Pick<RouterResponse, 'bbox'>,
  options: maplibregl.FitBoundsOptions = {},
) => {
  const { w, s, e, n } = bbox;
  const bounds = new maplibregl.LngLatBounds([w, s], [e, n]);
  getGlobalMap()?.fitBounds(bounds, {
    padding: getPlanningPadding(),
    maxZoom: 17,
    ...options,
  });
};

/** Does not move the map when the user already sees the whole route. */
const fitToResult = (map: maplibregl.Map, result: RouterResponse) => {
  const { w, s, e, n } = result.bbox;
  const { left, right, top, bottom } = getPlanningPadding();
  const { clientWidth, clientHeight } = map.getContainer();
  const corners: LonLat[] = [
    [w, s],
    [w, n],
    [e, s],
    [e, n],
  ];
  const isVisible = corners.every((corner) => {
    const { x, y } = map.project(corner);
    return (
      x >= left - 30 &&
      x <= clientWidth - right + 30 &&
      y >= top - 30 &&
      y <= clientHeight - bottom + 20
    );
  });
  if (!isVisible) showWholeRoute(result);
};

type Options = { fitMap?: boolean; signal?: AbortSignal };

/**
 * Returns undefined when a newer request (or destroyRouting) took over, or when
 * it was aborted by the signal.
 */
export const handleRouting = async (
  mode: Profile,
  points: LonLat[],
  { fitMap = true, signal }: Options = {},
): Promise<RoutingResult | undefined> => {
  if (!mode || !points || points.length < 2) {
    return undefined;
  }
  window.localStorage?.setItem(LAST_MODE_STORAGE_KEY, mode);

  lastRequestId += 1;
  const requestId = lastRequestId;
  const isObsolete = () => requestId !== lastRequestId || signal?.aborted;
  try {
    const response = await getGraphhopperResults(mode, points);
    const map = await mapIdlePromise;
    if (isObsolete()) return undefined;

    renderOnMap(map, response, mode);
    if (fitMap) fitToResult(map, response);
    return { ...response, mode, points };
  } catch (error) {
    if (isObsolete()) return undefined;
    throw error;
  }
};
