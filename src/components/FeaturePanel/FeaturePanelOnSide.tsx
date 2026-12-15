import styled from '@emotion/styled';
import Router from 'next/router';
import React, { Ref } from 'react';

import { setLastFeature } from '../../services/lastFeatureStorage';
import { ClosePanelButton } from '../utils/ClosePanelButton';
import { useFeatureContext } from '../utils/FeatureContext';
import { PanelScrollbars, PanelWrapper } from '../utils/PanelHelpers';
import { FeaturePanel } from './FeaturePanel';
import { FeaturePanelErrorBoundary } from './FeaturePanelErrorBoundary';

const PanelFrame = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
`;

type FeaturePanelOnSideProps = {
  scrollRef: Ref<HTMLDivElement>;
};

const useOnClosePanel = () => {
  const { setFeature } = useFeatureContext();

  return () => {
    setFeature(null);
    Router.push(`/${window.location.hash}`);
    setLastFeature(null);
  };
};

export const FeaturePanelOnSide = ({ scrollRef }: FeaturePanelOnSideProps) => {
  const onClosePanel = useOnClosePanel();

  return (
    <PanelWrapper>
      <PanelFrame>
        <PanelScrollbars scrollRef={scrollRef}>
          <FeaturePanelErrorBoundary>
            <FeaturePanel />
          </FeaturePanelErrorBoundary>
        </PanelScrollbars>
        <ClosePanelButton right onClick={onClosePanel} />
      </PanelFrame>
    </PanelWrapper>
  );
};
