import { useState, useRef, useEffect } from 'react';
import * as maplibregl from 'maplibre-gl';
import { emptyStyle } from '../styles/emptyStyle';
import { setGlobalMap } from '../../../services/mapStorage';
import { COMPASS_TOOLTIP } from '../useAddTopRightControls';
import { installMapFeatureStateGuard } from './safeMapFeatureState';
import '../maplibreSetup';

// There are plenty of errors like this:
//   Image "office_11" could not be loaded. Please make sure you have added the image with map.addImage() or a "sprite" property in your style. You can provide missing images by listening for the "styleimagemissing" map event.
// As we don't have the icons yet, lets filter everything out. There is no way to turn it off.
const filterConsoleLog = () => {
  const original = console.warn; // eslint-disable-line no-console

  // eslint-disable-next-line no-console
  console.warn = (message: any, ...optionalParams: any[]) => {
    if (
      typeof message === 'string' &&
      !message.includes(
        'Please make sure you have added the image with map.addImage',
      ) &&
      !message.includes(
        'READ-usage buffer was written, then fenced, but written again',
      )
    ) {
      original.apply(console, [message, ...optionalParams]);
    }
  };
};

// const renderAllMissingIconsRed = (map: maplibregl.Map) => {
//   map.on('styleimagemissing', (e) => {
//     const width = 12;
//     const data = new Uint8Array(width * width * 4);
//     for (let x = 0; x < width; x++) {
//       for (let y = 0; y < width; y++) {
//         const offset = (y * width + x) * 4;
//         data[offset + 0] = 255;
//         data[offset + 1] = 0;
//         data[offset + 2] = 0;
//         data[offset + 3] = 255; // alpha
//       }
//     }
//     map.addImage(e.id, { width, height: width, data });
//   });
// };

type InitMapOptions = Pick<
  maplibregl.MapOptions,
  'cooperativeGestures' | 'locale'
>;

export const useInitMap = (options?: InitMapOptions) => {
  const optionsRef = useRef(options);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapInState, setMapInState] = useState<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    filterConsoleLog();

    const map = new maplibregl.Map({
      container: containerRef.current,
      // real style is set right after by useUpdateStyle() - starting with
      // basicStyle here made the map fetch it, then immediately abort it
      style: emptyStyle,
      attributionControl: false,
      refreshExpiredTiles: false,
      ...optionsRef.current,
      locale: {
        'NavigationControl.ResetBearing': COMPASS_TOOLTIP,
        ...optionsRef.current?.locale,
      },
    });

    setGlobalMap(map);
    setMapInState(map);
    mapRef.current = map;
    installMapFeatureStateGuard(map);

    map.scrollZoom.setWheelZoomRate(1 / 200);

    return () => {
      setGlobalMap(null);
      mapRef.current = null;
      map.remove();
    };
  }, []);

  return [mapInState, containerRef, mapRef] as const;
};
