import styled from '@emotion/styled';
import React, { useCallback } from 'react';
import { Stack } from '@mui/material';
import { Result } from './Result';
import { RoutingResult } from './routing/types';
import { isTabletResolution, useBoolState, useMobileMode } from '../helpers';
import { DirectionsForm } from './DirectionsForm';
import { useDirectionsContext } from './DirectionsContext';
import { Navigation } from './navigation/Navigation';
import { RouteMarkers } from './RouteMarkers';
import { MapClickMenu } from './MapClickMenu';
import { SEARCH_BOX_HEIGHT } from '../SearchBox/consts';

const Wrapper = styled(Stack, {
  shouldForwardProp: (prop) => !prop.startsWith('$'),
})<{ $isMobileMode: boolean }>`
  position: absolute;
  // Below TopBar (z-index 1200) — same offset as FeaturePanel
  top: ${SEARCH_BOX_HEIGHT + 8}px;
  left: 8px;
  right: 8px;
  z-index: 1101; // over the LayerSwitcherButton and FeaturePanel
  max-height: calc(100vh - ${SEARCH_BOX_HEIGHT + 16}px);

  @media ${isTabletResolution} {
    max-width: 394px;
  }
`;

export const DirectionsBox = () => {
  const isMobileMode = useMobileMode();
  const { setResult, result, navigating } = useDirectionsContext();

  const [revealed, revealForm, hide] = useBoolState(true); // mobile only
  const hideForm = navigating || (isMobileMode && result && !revealed);

  const setResultAndHide = useCallback(
    (result: RoutingResult | null) => {
      setResult(result);
      if (result) hide();
    },
    [hide, setResult],
  );

  return (
    <Wrapper spacing={1} $isMobileMode={isMobileMode}>
      <DirectionsForm setResult={setResultAndHide} hideForm={hideForm} />
      {navigating ? (
        <Navigation />
      ) : (
        result && <Result revealForm={!revealed && revealForm} />
      )}
      <RouteMarkers />
      <MapClickMenu />
    </Wrapper>
  );
};
