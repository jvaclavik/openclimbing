import React from 'react';
import { Skeleton, Stack, Typography } from '@mui/material';
import { t, Translation } from '../../services/intl';
import { useUserSettingsContext } from '../utils/userSettings/UserSettingsContext';
import { Card } from './Card';
import { useDirectionsContext } from './DirectionsContext';
import { getArrivalTime, toHumanDistance, toHumanTime } from './helpers';
import { Stats } from './Stats';
import { StartNavigationButton } from './navigation/StartNavigationButton';
import { RoutingResult } from './routing/types';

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
