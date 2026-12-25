import React, { useLayoutEffect, useState } from 'react';
import { Box, GlobalStyles, Stack } from '@mui/material';
import { FEATURE_PANEL_WIDTH_CSS } from '../../utils/featurePanelWidth';
import { setDrawerSnap } from '../../utils/mapChromeRegistry';
import { PanelScrollbars, PanelWrapper } from '../../utils/PanelHelpers';
import { Card } from '../Card';
import {
  STATUS_BAR_HEIGHT,
  STATUS_BAR_INSET,
  STATUS_BAR_MARGIN,
} from '../consts';
import { ManeuverBanner } from './ManeuverBanner';
import { NavigationControls } from './NavigationControls';
import { Speed } from './Speed';
import { StatusBar } from './StatusBar';
import { UpcomingSteps } from './UpcomingSteps';
import { useNavigation } from './useNavigation';
import { useNavigationMuted } from './useNavigationMuted';
import { useNavigationView } from './useNavigationView';
import { useWakeLock } from './useWakeLock';

/** the arrow of the navigation replaces the location dot */
const HIDE_LOCATION_DOT = (
  <GlobalStyles
    styles={{
      '.maplibregl-user-location-dot, .maplibregl-user-location-accuracy-circle, .user-location-heading':
        { display: 'none' },
    }}
  />
);

const OVERLAY_Z = 1101; // over the LayerSwitcherButton
const LAYERS_BUTTON_SPACE = 68; // the button in the corner and gaps around it

type LayoutProps = {
  navigation: ReturnType<typeof useNavigation>;
  /** buttons without the layout-specific direction */
  controls: Omit<React.ComponentProps<typeof NavigationControls>, 'isRow'>;
};

/** Lifts the map buttons and the attribution above the status box. */
const useStatusBarInset = () => {
  useLayoutEffect(() => {
    setDrawerSnap('quarter', STATUS_BAR_INSET);
    return () => setDrawerSnap(null);
  }, []);
};

const MobileNavigation = ({ navigation, controls }: LayoutProps) => {
  const { status, progress, maneuvers, routeLength, speed } = navigation;
  const [showSteps, setShowSteps] = useState(false);
  useStatusBarInset();

  return (
    <>
      <Stack
        sx={{
          gap: 1.5,
          position: 'absolute',
          top: 'calc(8px + env(safe-area-inset-top, 0px))',
          left: 8,
          right: 8,
          zIndex: OVERLAY_Z,
        }}
      >
        <ManeuverBanner
          status={status}
          progress={progress}
          maneuvers={maneuvers}
          isExpanded={showSteps}
          onToggle={() => setShowSteps(!showSteps)}
        />
        {showSteps && (
          <Card
            $padding="8px"
            style={{
              maxHeight: '50vh',
              overflow: 'auto',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
            }}
          >
            <UpcomingSteps maneuvers={maneuvers} progress={progress} />
          </Card>
        )}
      </Stack>

      {!showSteps && (
        <Box
          sx={{
            position: 'absolute',
            right: 8,
            bottom: STATUS_BAR_INSET + LAYERS_BUTTON_SPACE,
            zIndex: OVERLAY_Z,
            pointerEvents: 'none',
          }}
        >
          <NavigationControls {...controls} />
        </Box>
      )}

      <Box
        sx={{
          position: 'absolute',
          left: 8,
          bottom: STATUS_BAR_INSET + 32,
          zIndex: OVERLAY_Z,
          pointerEvents: 'none',
        }}
      >
        <Speed speed={speed} />
      </Box>

      <Box
        sx={{
          position: 'absolute',
          left: STATUS_BAR_MARGIN,
          right: STATUS_BAR_MARGIN,
          bottom: STATUS_BAR_MARGIN,
          height: STATUS_BAR_HEIGHT,
          zIndex: 1200,
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
          backgroundColor: 'background.paper',
        }}
      >
        <StatusBar progress={progress} routeLength={routeLength} />
      </Box>
    </>
  );
};

const DesktopNavigation = ({ navigation, controls }: LayoutProps) => {
  const { status, progress, maneuvers, routeLength, speed } = navigation;

  return (
    <>
      <PanelWrapper>
        <PanelScrollbars>
          <Stack sx={{ gap: 2, p: 2 }}>
            <ManeuverBanner
              status={status}
              progress={progress}
              maneuvers={maneuvers}
            />
            <Card $padding="0" style={{ overflow: 'hidden' }}>
              <StatusBar progress={progress} routeLength={routeLength} />
            </Card>
            <NavigationControls {...controls} isRow />
            <Card $padding="8px">
              <UpcomingSteps maneuvers={maneuvers} progress={progress} />
            </Card>
          </Stack>
        </PanelScrollbars>
      </PanelWrapper>
      <Box
        sx={{
          position: 'absolute',
          left: `calc(${FEATURE_PANEL_WIDTH_CSS} + 16px)`,
          bottom: 40,
          zIndex: OVERLAY_Z,
          pointerEvents: 'none',
        }}
      >
        <Speed speed={speed} />
      </Box>
    </>
  );
};

export const Navigation = ({ isMobileMode }: { isMobileMode: boolean }) => {
  const [muted, setMuted] = useNavigationMuted();
  const view = useNavigationView();
  const navigation = useNavigation(muted, view);
  useWakeLock();

  const { showOverview, following, recenter } = navigation;
  const Layout = isMobileMode ? MobileNavigation : DesktopNavigation;
  return (
    <>
      {HIDE_LOCATION_DOT}
      <Layout
        navigation={navigation}
        controls={{ view, muted, setMuted, showOverview, following, recenter }}
      />
    </>
  );
};
