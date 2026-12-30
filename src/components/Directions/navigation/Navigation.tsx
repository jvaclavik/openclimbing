import React, { useEffect, useState } from 'react';
import { Box, GlobalStyles, Stack } from '@mui/material';
import { Drawer } from '../../utils/Drawer';
import { Snap } from '../../utils/drawerSnap';
import { FEATURE_PANEL_WIDTH_CSS } from '../../utils/featurePanelWidth';
import {
  MAP_ATTRIBUTION_CLASS,
  MAP_BUTTONS_CLASS,
  MAP_CREDITS_CLASS,
  MAP_LEGEND_CLASS,
  MAPTILER_LOGO_CLASS,
  useMapChrome,
} from '../../utils/mapChromeRegistry';
import { PanelScrollbars, PanelWrapper } from '../../utils/PanelHelpers';
import { Card } from '../Card';
import {
  NAVIGATION_CREDITS_HEIGHT,
  NAVIGATION_INSET,
  NAVIGATION_PEEK_HEIGHT,
} from '../consts';
import { ElevationCard } from '../ElevationCard';
import { playChime } from './chime';
import { ManeuverBanner } from './ManeuverBanner';
import { NavigationControls, RecenterButton } from './NavigationControls';
import { stopSpeaking } from './speech';
import { Speed } from './Speed';
import { RouteProgress, StatusBar } from './StatusBar';
import { UpcomingSteps } from './UpcomingSteps';
import { useNavigation } from './useNavigation';
import { getNextSound, useNavigationSound } from './useNavigationSound';
import { useNavigationView } from './useNavigationView';
import { useWakeLock } from './useWakeLock';

/** The arrow replaces the location dot, and the rest only distracts the driver. */
const HIDE_MAP_CHROME = (
  <GlobalStyles
    styles={{
      '.maplibregl-user-location-dot, .maplibregl-user-location-accuracy-circle, .user-location-heading':
        { display: 'none' },
      [`.${MAPTILER_LOGO_CLASS} img`]: { width: 54, height: 16 },
      [`.${MAP_BUTTONS_CLASS}, .maplibregl-ctrl-scale`]: { display: 'none' },
    }}
  />
);

const DRAWER_Z = 1200;

/** One tiny line just above the collapsed drawer, an open one covers it. */
const TINY_CREDITS = (
  <GlobalStyles
    styles={{
      [`.${MAP_LEGEND_CLASS}`]: { display: 'none' },
      // doubled to be stronger than their own styles
      [`.${MAP_CREDITS_CLASS}.${MAP_CREDITS_CLASS}`]: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: NAVIGATION_CREDITS_HEIGHT,
        padding: '0 8px',
      },
      [`.${MAP_ATTRIBUTION_CLASS}.${MAP_ATTRIBUTION_CLASS} > *`]: {
        fontSize: 9,
        lineHeight: '12px',
        whiteSpace: 'nowrap',
      },
    }}
  />
);

/** The banner stays visible above the fully open drawer. */
const DRAWER_TOP = 84;

const OVERLAY_Z = 1101; // over the map and its controls

type LayoutProps = {
  navigation: ReturnType<typeof useNavigation>;
  /** buttons without the layout-specific direction */
  controls: Omit<React.ComponentProps<typeof NavigationControls>, 'isRow'>;
};

const MobileNavigation = ({ navigation, controls }: LayoutProps) => {
  const { status, progress, maneuvers, routeLength, speed, end } = navigation;
  const { following, recenter } = controls;
  const [snapRequest, setSnapRequest] = useState<{ snap: Snap }>();
  const { drawerSnap } = useMapChrome();
  const isOpen = drawerSnap === 'half' || drawerSnap === 'full';

  const { refollow, showPlace } = navigation;
  // the drawer must not cover the user
  useEffect(() => refollow(), [drawerSnap, refollow]);

  return (
    <>
      {TINY_CREDITS}
      <Box
        sx={{
          position: 'absolute',
          top: 'calc(8px + env(safe-area-inset-top, 0px))',
          left: 8,
          right: 8,
          zIndex: OVERLAY_Z,
        }}
      >
        <ManeuverBanner
          isCompact
          status={status}
          progress={progress}
          maneuvers={maneuvers}
          onPreview={navigation.preview}
          isExpanded={isOpen}
          onToggle={() => setSnapRequest({ snap: isOpen ? 'quarter' : 'half' })}
        />
      </Box>

      <Box
        sx={{
          position: 'absolute',
          right: 8,
          bottom: NAVIGATION_INSET,
          zIndex: OVERLAY_Z,
          pointerEvents: 'none',
        }}
      >
        <NavigationControls {...controls} />
      </Box>

      <Stack
        sx={{
          position: 'absolute',
          left: 8,
          bottom: NAVIGATION_PEEK_HEIGHT + NAVIGATION_CREDITS_HEIGHT + 4,
          zIndex: OVERLAY_Z,
          pointerEvents: 'none',
          gap: 1.5,
          alignItems: 'flex-start',
        }}
      >
        <Speed speed={speed} />
        {!following && (
          <Box sx={{ pointerEvents: 'auto' }}>
            <RecenterButton onClick={recenter} />
          </Box>
        )}
      </Stack>

      <Drawer
        className="navigationDrawer"
        topOffset={DRAWER_TOP}
        peekHeight={NAVIGATION_PEEK_HEIGHT}
        snapRequest={snapRequest}
      >
        <StatusBar
          isCompact
          progress={progress}
          routeLength={routeLength}
          onEnd={end}
        />
        <Stack sx={{ gap: 1.5, px: 1.5, pt: 2, pb: 4 }}>
          <UpcomingSteps
            maneuvers={maneuvers}
            progress={progress}
            isOpenByDefault={false}
            onSelect={(place) => {
              showPlace(place);
              setSnapRequest({ snap: 'quarter' });
            }}
          />
          <ElevationCard userAlong={routeLength - progress.remainingDistance} />
        </Stack>
      </Drawer>

      <Box
        sx={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: DRAWER_Z + 1,
          pointerEvents: 'none',
        }}
      >
        <RouteProgress progress={progress} routeLength={routeLength} />
      </Box>
    </>
  );
};

const DesktopNavigation = ({ navigation, controls }: LayoutProps) => {
  const { status, progress, maneuvers, routeLength, speed, end } = navigation;

  return (
    <>
      <PanelWrapper>
        <PanelScrollbars>
          <Stack sx={{ gap: 2, p: 2 }}>
            <ManeuverBanner
              status={status}
              progress={progress}
              maneuvers={maneuvers}
              onPreview={navigation.preview}
            />
            <Card $padding="0" style={{ overflow: 'hidden' }}>
              <StatusBar
                progress={progress}
                routeLength={routeLength}
                onEnd={end}
              />
            </Card>
            <NavigationControls {...controls} isRow />
            <UpcomingSteps
              maneuvers={maneuvers}
              progress={progress}
              isOpenByDefault
              onSelect={navigation.showPlace}
            />
            <ElevationCard
              userAlong={routeLength - progress.remainingDistance}
            />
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
  const [sound, setSound] = useNavigationSound();
  const view = useNavigationView();
  const navigation = useNavigation(sound, view);
  useWakeLock();

  const { showOverview, following, recenter, sayNext } = navigation;

  const changeSound = () => {
    const newSound = getNextSound(sound);
    stopSpeaking();
    // a sample of the sound, iOS also allows it only when started by a click
    if (newSound === 'voice') sayNext();
    if (newSound === 'chime') playChime();
    setSound(newSound);
  };

  const Layout = isMobileMode ? MobileNavigation : DesktopNavigation;
  return (
    <>
      {HIDE_MAP_CHROME}
      <Layout
        navigation={navigation}
        controls={{
          view,
          sound,
          changeSound,
          showOverview,
          following,
          recenter,
        }}
      />
    </>
  );
};
