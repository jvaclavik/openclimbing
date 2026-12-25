import React from 'react';
import { Box, Button, LinearProgress, Stack } from '@mui/material';
import { t } from '../../../services/intl';
import { useUserSettingsContext } from '../../utils/userSettings/UserSettingsContext';
import { useDirectionsContext } from '../DirectionsContext';
import { getArrivalTime, toHumanDistance, toHumanTime } from '../helpers';
import { Stats } from '../Stats';
import { Progress } from './track';

type Props = { progress: Progress; routeLength: number };

export const StatusBar = ({ progress, routeLength }: Props) => {
  const { isImperial } = useUserSettingsContext().userSettings;
  const { setNavigating } = useDirectionsContext();
  const { remainingTime, remainingDistance } = progress;
  const done = routeLength ? 1 - remainingDistance / routeLength : 0;

  return (
    <div>
      <LinearProgress
        variant="determinate"
        value={done * 100}
        aria-hidden
        sx={{ height: 4 }}
      />
      <Stack
        direction="row"
        spacing={2}
        sx={{ px: 2, height: 84, alignItems: 'center' }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stats
            isLarge
            stats={[
              [t('directions.result.arrival'), getArrivalTime(remainingTime)],
              [t('directions.result.time'), toHumanTime(remainingTime)],
              [
                t('directions.result.distance'),
                toHumanDistance(isImperial, remainingDistance),
              ],
            ]}
          />
        </Box>
        <Button
          variant="contained"
          color="error"
          onClick={() => setNavigating(false)}
          sx={{ borderRadius: '14px', px: 2.25, height: 52, flexShrink: 0 }}
        >
          {t('directions.navigation.end')}
        </Button>
      </Stack>
    </div>
  );
};
