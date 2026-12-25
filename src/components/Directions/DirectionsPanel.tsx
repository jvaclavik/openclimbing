import React, { useState } from 'react';
import Router, { useRouter } from 'next/router';
import { GlobalStyles, LinearProgress, Stack } from '@mui/material';
import { ClosePanelButton } from '../utils/ClosePanelButton';
import { Drawer } from '../utils/Drawer';
import { Snap } from '../utils/drawerSnap';
import { getFeaturePanelWidth } from '../utils/featurePanelWidth';
import { DRAWER_TOP_OFFSET } from '../utils/MobilePageDrawer';
import { PanelScrollbars, PanelWrapper } from '../utils/PanelHelpers';
import { Card } from './Card';
import { EMPTY_PEEK_HEIGHT, RESULT_PEEK_HEIGHT } from './consts';
import { useDirectionsContext } from './DirectionsContext';
import { DirectionsForm } from './DirectionsForm';
import { ElevationCard } from './ElevationCard';
import { ModeToggler } from './ModeToggler';
import { RouteActions } from './RouteActions';
import { StepsCard } from './StepsCard';
import { PoweredBy, Summary } from './Summary';
import { usePointsActions } from './useGetOnSubmit';

const DRAWER_CLASS = 'directionsDrawer';

// the cards need a darker background than the other drawers have
const DRAWER_BACKGROUND = (
  <GlobalStyles
    styles={(theme) => ({
      [`div.${DRAWER_CLASS}`]: {
        backgroundColor: theme.palette.background.default,
      },
    })}
  />
);

const Header = () => {
  const { mode, loading } = useDirectionsContext();
  const { changeMode } = usePointsActions();
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ position: 'relative', alignItems: 'center' }}
    >
      <ModeToggler value={mode} onChange={changeMode} />
      <ClosePanelButton onClick={() => Router.push('/')} />
      {loading && (
        <LinearProgress
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: -8,
            height: 3,
            borderRadius: 2,
          }}
        />
      )}
    </Stack>
  );
};

const DirectionsDrawer = () => {
  const { result, loading } = useDirectionsContext();
  const [snapRequest, setSnapRequest] = useState<{ snap: Snap }>();
  const hasSummary = !!result || loading;
  // a shared link opens with the route visible, later only the user moves it
  const isRouteInUrl = useRouter().query.all?.length > 1;

  return (
    <>
      {DRAWER_BACKGROUND}
      <Drawer
        topOffset={DRAWER_TOP_OFFSET}
        className={DRAWER_CLASS}
        defaultSnap={hasSummary || isRouteInUrl ? 'quarter' : 'half'}
        peekHeight={hasSummary ? RESULT_PEEK_HEIGHT : EMPTY_PEEK_HEIGHT}
        snapRequest={snapRequest}
      >
        <Stack sx={{ gap: 1.5, px: 1.5, pt: 1, pb: 4 }}>
          <Header />
          <Summary />
          {/* visible together with the map in a half-open drawer */}
          <ElevationCard />
          <Card>
            <DirectionsForm />
          </Card>
          {result && <RouteActions result={result} />}
          {result && (
            <>
              <StepsCard
                offsetX={0}
                onSelect={() => setSnapRequest({ snap: 'quarter' })}
              />
              <PoweredBy result={result} />
            </>
          )}
        </Stack>
      </Drawer>
    </>
  );
};

const DirectionsSidePanel = () => {
  const { result } = useDirectionsContext();
  return (
    <PanelWrapper>
      <PanelScrollbars>
        <Stack sx={{ gap: 2, p: 2 }}>
          <Header />
          <Card>
            <DirectionsForm />
          </Card>
          {result && <RouteActions result={result} />}
          <Summary />
          {result && (
            <>
              <ElevationCard />
              <StepsCard offsetX={getFeaturePanelWidth() / 2} />
              <PoweredBy result={result} />
            </>
          )}
        </Stack>
      </PanelScrollbars>
    </PanelWrapper>
  );
};

export const DirectionsPanel = ({ isMobileMode }: { isMobileMode: boolean }) =>
  isMobileMode ? <DirectionsDrawer /> : <DirectionsSidePanel />;
