import { useMobileMode } from '../helpers';
import { useFeatureContext } from '../utils/FeatureContext';
import { FeaturePanelInDrawer } from './FeaturePanelInDrawer';
import { FeaturePanelOnSide } from './FeaturePanelOnSide';
import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { getFeaturePanelWidth } from '../utils/featurePanelWidth';
import { useUpdateViewFromFeature } from './useUpdateViewFromFeature';

const getPanelWidth = () =>
  window.innerWidth > 700 ? getFeaturePanelWidth() : 0;

const useScrollToTopWhenRouteChanged = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const routeChangeComplete = () => {
      scrollRef.current?.scrollTo(0, 0);
    };
    router.events.on('routeChangeComplete', routeChangeComplete);

    return () => {
      router.events.off('routeChangeComplete', routeChangeComplete);
    };
  }, [router.events]);

  return scrollRef;
};

// TODO this is temporary refactoring, ultimate goal is extract PanelWrapper outside and use it for all panels including here

export const ResponsiveFeaturePanel = () => {
  const isMobileMode = useMobileMode();
  const { featureShown } = useFeatureContext();
  const scrollRef = useScrollToTopWhenRouteChanged();
  useUpdateViewFromFeature(getPanelWidth);

  if (!featureShown) {
    return null;
  }

  return isMobileMode ? (
    <FeaturePanelInDrawer scrollRef={scrollRef} />
  ) : (
    <FeaturePanelOnSide scrollRef={scrollRef} />
  );
};
