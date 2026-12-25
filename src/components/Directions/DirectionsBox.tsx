import React from 'react';
import { GlobalStyles } from '@mui/material';
import { isMobileMode as isMobileModeQuery, useMobileMode } from '../helpers';
import { useDirectionsContext } from './DirectionsContext';
import { DirectionsPanel } from './DirectionsPanel';
import { MapClickMenu } from './MapClickMenu';
import { Navigation } from './navigation/Navigation';
import { RouteLineDrag } from './RouteLineDrag';
import { RouteMarkers } from './RouteMarkers';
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

export const DirectionsBox = () => {
  const isMobileMode = useMobileMode();
  const { result, setResult, navigating } = useDirectionsContext();
  useReactToUrl(setResult);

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
