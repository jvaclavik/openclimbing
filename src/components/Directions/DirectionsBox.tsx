import React, { useEffect, useRef } from 'react';
import { GlobalStyles } from '@mui/material';
import { isMobileMode as isMobileModeQuery, useMobileMode } from '../helpers';
import { useDirectionsContext } from './DirectionsContext';
import { DirectionsPanel } from './DirectionsPanel';
import { MapClickMenu } from './MapClickMenu';
import { Navigation } from './navigation/Navigation';
import { RouteLineDrag } from './RouteLineDrag';
import { RouteMarkers } from './RouteMarkers';
import { showWholeRoute } from './routing/handleRouting';
import { useReactToUrl } from './useGetOnSubmit';

const HIDE_MOBILE_MAP_CONTROLS = (
  <GlobalStyles
    styles={{
      [`@media ${isMobileModeQuery}`]: {
        '.maplibregl-ctrl-top-right': { display: 'none' },
      },
    }}
  />
);

const SHOW_ROUTE_DURATION = 1000;

/** After the navigation, which resets the camera when it's unmounted. */
const useShowRouteAtEnd = () => {
  const { navigating, result, loading } = useDirectionsContext();
  const wasNavigatingRef = useRef(false);

  useEffect(() => {
    const hasEnded = wasNavigatingRef.current && !navigating;
    wasNavigatingRef.current = navigating;
    // another route which is being loaded will be shown on its own
    if (hasEnded && result && !loading) {
      // the user may be far away from the route
      showWholeRoute(result, { duration: SHOW_ROUTE_DURATION });
    }
  }, [navigating, result, loading]);
};

export const DirectionsBox = () => {
  const isMobileMode = useMobileMode();
  const { result, setResult, navigating } = useDirectionsContext();
  useReactToUrl(setResult);
  useShowRouteAtEnd();

  return (
    <>
      {HIDE_MOBILE_MAP_CONTROLS}
      {navigating && result ? (
        <Navigation isMobileMode={isMobileMode} />
      ) : (
        <DirectionsPanel isMobileMode={isMobileMode} />
      )}
      <RouteMarkers />
      <RouteLineDrag />
      <MapClickMenu />
    </>
  );
};
