import React from 'react';
import { Button, Skeleton, Stack, Typography } from '@mui/material';
import CropFreeIcon from '@mui/icons-material/CropFree';
import IosShareIcon from '@mui/icons-material/IosShare';
import { t, Translation } from '../../services/intl';
import { useSnackbar } from '../utils/SnackbarContext';
import { useUserSettingsContext } from '../utils/userSettings/UserSettingsContext';
import { Card, CardDivider } from './Card';
import { useDirectionsContext } from './DirectionsContext';
import { getArrivalTime, toHumanDistance, toHumanTime } from './helpers';
import { Stats } from './Stats';
import { StartNavigationButton } from './navigation/StartNavigationButton';
import { showWholeRoute } from './routing/handleRouting';
import { RoutingResult } from './routing/types';

const useShareRoute = () => {
  const { showToast } = useSnackbar();

  return async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(t('sharedialog.copied'), 'success');
    } catch (error) {
      showToast(`${t('error')} – ${error}`, 'error');
    }
  };
};

const Details = ({ result }: { result: RoutingResult }) => {
  const { isImperial } = useUserSettingsContext().userSettings;
  const { time, distance, totalAscent, totalDescent } = result;
  const toDistance = (meters: number) => toHumanDistance(isImperial, meters);

  return (
    <Stats
      stats={[
        [t('directions.result.arrival'), getArrivalTime(time)],
        [t('directions.result.distance'), toDistance(distance)],
        totalAscent > 0 && [
          t('directions.result.ascent'),
          toDistance(totalAscent),
        ],
        totalDescent > 0 && [
          t('directions.result.descent'),
          toDistance(totalDescent),
        ],
      ]}
    />
  );
};

const RouteActions = ({ result }: { result: RoutingResult }) => {
  const share = useShareRoute();

  return (
    <Stack direction="row" sx={{ gap: 1, mb: -1 }}>
      <Button
        fullWidth
        startIcon={<CropFreeIcon />}
        onClick={() => showWholeRoute(result)}
        sx={{ height: 44 }}
      >
        {t('directions.navigation.overview')}
      </Button>
      <Button
        fullWidth
        startIcon={<IosShareIcon />}
        onClick={share}
        sx={{ height: 44 }}
      >
        {t('sharedialog.share')}
      </Button>
    </Stack>
  );
};

export const Summary = () => {
  const { result, loading } = useDirectionsContext();

  if (!result) {
    return loading ? (
      <Card>
        <Skeleton width={110} height={46} />
        <Skeleton width={220} />
      </Card>
    ) : null;
  }

  return (
    <Card style={{ opacity: loading ? 0.5 : 1, transition: 'opacity 0.2s' }}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 1.5,
        }}
      >
        <Typography
          component="div"
          sx={{ fontSize: 32, lineHeight: 1.2, fontWeight: 800 }}
        >
          {toHumanTime(result.time)}
        </Typography>
        <StartNavigationButton />
      </Stack>
      <Details result={result} />
      <CardDivider $margin="16px -16px 8px" />
      <RouteActions result={result} />
    </Card>
  );
};

export const PoweredBy = ({ result }: { result: RoutingResult }) => (
  <Typography
    variant="caption"
    component="div"
    color="textSecondary"
    sx={{ px: 2 }}
  >
    <Translation
      id="directions.powered_by"
      values={{ link: `<a href=${result.link}>${result.router}</a>` }}
    />
  </Typography>
);
