import React from 'react';
import { Box, Button, LinearProgress, Stack } from '@mui/material';
import { t } from '../../../services/intl';
import { useUserSettingsContext } from '../../utils/userSettings/UserSettingsContext';
import { getArrivalTime, toHumanDistance, toHumanTime } from '../helpers';
import { Stats } from '../Stats';
import { Progress } from './track';

type RouteProgressProps = {
  progress: Progress;
  routeLength: number;
};

export const RouteProgress = ({
  progress,
  routeLength,
}: RouteProgressProps) => {
  const done = routeLength ? 1 - progress.remainingDistance / routeLength : 0;
  return (
    <LinearProgress
      variant="determinate"
      value={done * 100}
      aria-hidden
      sx={{ height: 4 }}
    />
  );
};

type Props = {
  /** the progress line is not included */
  isCompact?: boolean;
  progress: Progress;
  routeLength: number;
  onEnd: () => void;
};

export const StatusBar = ({
  progress,
  routeLength,
  onEnd,
  isCompact,
}: Props) => {
  const { isImperial } = useUserSettingsContext().userSettings;
  const { remainingTime, remainingDistance } = progress;

  return (
    <div>
      {!isCompact && (
        <RouteProgress progress={progress} routeLength={routeLength} />
      )}
      <Stack
        direction="row"
        spacing={2}
        sx={{
          pl: isCompact ? 1.5 : 2,
          pr: isCompact ? 1 : 2,
          height: isCompact ? 55 : 84,
          alignItems: 'center',
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stats
            isLarge={!isCompact}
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
          onClick={onEnd}
          sx={{
            borderRadius: isCompact ? '12px' : '14px',
            px: 2,
            height: isCompact ? 40 : 52,
            flexShrink: 0,
          }}
        >
          {t('directions.navigation.end')}
        </Button>
      </Stack>
    </div>
  );
};
