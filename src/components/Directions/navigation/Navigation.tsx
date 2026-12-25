import React, { useState } from 'react';
import { Box, GlobalStyles, Stack } from '@mui/material';
import { FEATURE_PANEL_WIDTH_CSS } from '../../utils/featurePanelWidth';
import {
  MAP_ATTRIBUTION_CLASS,
  MAP_BUTTONS_CLASS,
  MAP_LEGEND_CLASS,
  MAPTILER_LOGO_CLASS,
} from '../../utils/mapChromeRegistry';
import { PanelScrollbars, PanelWrapper } from '../../utils/PanelHelpers';
import { Card } from '../Card';
import {
  STATUS_BAR_BOTTOM,
  STATUS_BAR_HEIGHT,
  STATUS_BAR_INSET,
  STATUS_BAR_MARGIN,
} from '../consts';
import { playChime } from './chime';
import { ManeuverBanner } from './ManeuverBanner';
import { NavigationControls, RecenterButton } from './NavigationControls';
import { stopSpeaking } from './speech';
import { Speed } from './Speed';
import { StatusBar } from './StatusBar';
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

/** The licenses require the attribution, so it fits below the status bar. */
const TINY_ATTRIBUTION = (
  <GlobalStyles
    styles={{
      [`.${MAP_LEGEND_CLASS}`]: { display: 'none' },
      // the buttons may cover it
      [`.${MAPTILER_LOGO_CLASS}`]: {
        position: 'absolute',
        left: STATUS_BAR_MARGIN + 4,
        bottom: STATUS_BAR_INSET - 4,
      },
      // doubled to be stronger than its own styles
      [`.${MAP_ATTRIBUTION_CLASS}.${MAP_ATTRIBUTION_CLASS}`]: {
        marginLeft: STATUS_BAR_MARGIN,
        opacity: 0.6,
        '& > *': { fontSize: 8, lineHeight: '8px', whiteSpace: 'nowrap' },
      },
    }}
  />
);

const OVERLAY_Z = 1101; // over the map and its controls

type LayoutProps = {
  navigation: ReturnType<typeof useNavigation>;
  /** buttons without the layout-specific direction */
  controls: Omit<React.ComponentProps<typeof NavigationControls>, 'isRow'>;
};

const MobileNavigation = ({ navigation, controls }: LayoutProps) => {
  const { status, progress, maneuvers, routeLength, speed, end } = navigation;
  const { following, recenter } = controls;
  const [showSteps, setShowSteps] = useState(false);

  return (
    <>
      {TINY_ATTRIBUTION}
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
          isCompact
          status={status}
          progress={progress}
          maneuvers={maneuvers}
          onPreview={navigation.preview}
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
            bottom: STATUS_BAR_INSET,
            zIndex: OVERLAY_Z,
            pointerEvents: 'none',
          }}
        >
          <NavigationControls {...controls} />
        </Box>
      )}

      <Stack
        sx={{
          position: 'absolute',
          left: 8,
          bottom: STATUS_BAR_INSET,
          zIndex: OVERLAY_Z,
          pointerEvents: 'none',
          gap: 1.5,
          alignItems: 'flex-start',
        }}
      >
        <Speed speed={speed} />
        {!following && !showSteps && (
          <Box sx={{ pointerEvents: 'auto' }}>
            <RecenterButton onClick={recenter} />
          </Box>
        )}
      </Stack>

      <Box
        sx={{
          position: 'absolute',
          left: STATUS_BAR_MARGIN,
          right: STATUS_BAR_MARGIN,
          bottom: STATUS_BAR_BOTTOM,
          height: STATUS_BAR_HEIGHT,
          zIndex: 1200,
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)',
          backgroundColor: 'background.paper',
        }}
      >
        <StatusBar
          isCompact
          progress={progress}
          routeLength={routeLength}
          onEnd={end}
        />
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
