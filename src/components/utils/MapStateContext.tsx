import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { usePersistedState } from './usePersistedState';
import { useBoolState } from '../helpers';
import { Setter } from '../../types';
import { LonLat } from '../../services/types';
import Cookies from 'js-cookie';
import Router from 'next/router';
import { getMapViewFromHash } from '../App/helpers';
import { osmappLayers } from '../LayerSwitcher/osmappLayers';
import { fakeStaticExportSkipDefaultMapView } from '../App/fakeStaticExportHelpers';
import {
  USER_GEOJSON_STORAGE_KEY,
  UserGeojsonLayer,
} from '../../services/userGeojson';

export const ACTIVE_LAYERS_STORAGE_KEY = 'activeLayers';

export type LayerIcon = React.ComponentType<{ fontSize: 'small' }>;

// [b.getWest(), b.getNorth(), b.getEast(), b.getSouth()]
export type Bbox = [number, number, number, number];

export type Layer = {
  type: 'basemap' | 'overlay' | 'user' | 'spacer';
  name?: string;
  secondLine?: string;
  url?: string;
  darkUrl?: string; // optional url for dark mode
  corsProxy?: boolean;
  key?: string;
  Icon?: LayerIcon;
  isSatelite?: boolean;
  attribution?: string[]; // missing in spacer TODO refactor this ugly type
  maxzoom?: number;
  minzoom?: number;
  bboxes?: Bbox[];
  onlyInCzechia?: boolean; // listed only while the map is over Czechia
};

// [z, lat, lon] - string because we use RoundedPosition
export type View = [string, string, string];

export type MapClickOverride =
  | ((coords: LonLat, label: string) => void)
  | undefined;
export type MapClickOverrideRef = React.MutableRefObject<MapClickOverride>;

type MapStateContextType = {
  bbox: Bbox;
  setBbox: Setter<Bbox>;
  view: View;
  setView: Setter<View>;
  viewForMap: View;
  setViewFromMap: Setter<View>;
  activeLayers: string[];
  setActiveLayers: Setter<string[]>;
  userLayers: Layer[];
  setUserLayers: Setter<Layer[]>;
  userGeojsonLayers: UserGeojsonLayer[];
  setUserGeojsonLayers: Setter<UserGeojsonLayer[]>;
  mapClickOverrideRef: MapClickOverrideRef;
  mapLoaded: boolean;
  setMapLoaded: () => void;
  allActiveLayers: Layer[];
};

export const MapStateContext = createContext<MapStateContextType>(undefined);

const usePersistMapView = (view: View, isEmbed: boolean) => {
  useEffect(() => {
    if (isEmbed) return;
    if (fakeStaticExportSkipDefaultMapView(view)) return;

    // replaceState instead of `location.hash = ` – that would add a history
    // entry on every map move and browser back would only rewind the map
    const hash = `#${view.join('/')}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(window.history.state, '', hash);
    }
    Cookies.set('mapView', view.join('/'), { expires: 7, path: '/' }); // TODO find optimal expiration
  }, [view, isEmbed]);
};

const useUpdateViewFromHash = (setView: Setter<View>) => {
  useEffect(() => {
    Router.beforePopState(() => {
      const mapViewFromHash = getMapViewFromHash();
      if (mapViewFromHash) {
        setView(mapViewFromHash);
      }
      return true; // let nextjs handle the route change as well
    });
  }, [setView]);
};

const REMOVED_BASEMAPS = ['outdoor', 'outdoorFaded'];

const migrateRemovedBasemaps = (layers: string[]) =>
  layers.some((key) => REMOVED_BASEMAPS.includes(key))
    ? layers.map((key) => (REMOVED_BASEMAPS.includes(key) ? 'tourist' : key))
    : layers;

const DEFAULT_LAYERS = ['tourist', 'climbing'];

const useActiveLayersState = (isEmbed: boolean) => {
  const persistedState = usePersistedState(
    ACTIVE_LAYERS_STORAGE_KEY,
    DEFAULT_LAYERS,
    migrateRemovedBasemaps,
  );
  const embedState = useState(DEFAULT_LAYERS);
  return isEmbed ? embedState : persistedState;
};

type MapStateProviderProps = {
  initialMapView: View;
  /** the embedded map looks the same to everyone and doesn't persist anything */
  isEmbed?: boolean;
};

export const MapStateProvider: React.FC<MapStateProviderProps> = ({
  children,
  initialMapView,
  isEmbed = false,
}) => {
  const [activeLayers, setActiveLayers] = useActiveLayersState(isEmbed);
  const [bbox, setBbox] = useState<Bbox>();
  const [view, setView] = useState(initialMapView);
  const [viewForMap, setViewForMap] = useState(initialMapView);
  const [userLayers, setUserLayers] = usePersistedState<Layer[]>(
    'userLayerIndex',
    [],
  );
  const [userGeojsonLayers, setUserGeojsonLayers] = usePersistedState<
    UserGeojsonLayer[]
  >(USER_GEOJSON_STORAGE_KEY, []);
  const [allActiveLayers, setAllActiveLayers] = useState<Layer[]>([]);
  const mapClickOverrideRef = useRef<MapClickOverride>();
  const [mapLoaded, setMapLoaded, setNotLoaded] = useBoolState(true);
  useEffect(setNotLoaded, [setNotLoaded]);

  useEffect(() => {
    const activeOsmappLayers = activeLayers
      .map((key) => osmappLayers[key])
      .filter((x) => x);
    const activeUserLayers = userLayers.filter(({ url }) =>
      activeLayers.includes(url),
    );
    setAllActiveLayers([...activeUserLayers, ...activeOsmappLayers]);
  }, [activeLayers, userLayers]);

  const setBothViews: Setter<View> = useCallback((newView) => {
    setView(newView);
    setViewForMap(newView);
  }, []);

  const mapState: MapStateContextType = {
    bbox,
    setBbox,
    view, // always up-to-date (for use in react)
    setView: setBothViews,
    viewForMap, // updated only when map has to be updated
    setViewFromMap: setView,
    activeLayers,
    setActiveLayers,
    userLayers,
    setUserLayers,
    userGeojsonLayers,
    setUserGeojsonLayers,
    mapClickOverrideRef,
    mapLoaded,
    setMapLoaded,
    allActiveLayers,
  };

  usePersistMapView(view, isEmbed);
  useUpdateViewFromHash(setBothViews);

  return (
    <MapStateContext.Provider value={mapState}>
      {children}
    </MapStateContext.Provider>
  );
};

export const useMapStateContext = () => useContext(MapStateContext);
