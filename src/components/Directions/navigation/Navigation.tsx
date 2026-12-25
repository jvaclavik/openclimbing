import React from 'react';
import { Box, Button, IconButton, Stack, Typography } from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import { intl, t } from '../../../services/intl';
import { useUserSettingsContext } from '../../utils/userSettings/UserSettingsContext';
import { useDirectionsContext } from '../DirectionsContext';
import { toHumanDistance, toHumanTime } from '../helpers';
import { StyledPaper } from '../Result';
import { icon } from '../routing/instructions';
import { roundDistance } from './announcements';
import { stopSpeaking } from './speech';
import { Progress } from './track';
import { NavigationStatus, useNavigation } from './useNavigation';
import { useNavigationMuted } from './useNavigationMuted';
import { useWakeLock } from './useWakeLock';

const getArrivalTime = (seconds: number) =>
  new Date(Date.now() + seconds * 1000).toLocaleTimeString(
    intl.lang || undefined,
    { hour: 'numeric', minute: '2-digit' },
  );

type InfoProps = { status: NavigationStatus; progress: Progress };

const NextManeuver = ({ status, progress }: InfoProps) => {
  const { isImperial } = useUserSettingsContext().userSettings;

  if (status !== 'onRoute') {
    const messages = {
      waiting: t('directions.navigation.waiting_for_gps'),
      offRoute: t('directions.navigation.rerouting'),
      arrived: t('directions.navigation.arrived'),
    };
    return (
      <Typography variant="h6" component="div" role="status">
        {messages[status]}
      </Typography>
    );
  }

  const { next, distanceToNext } = progress;
  const Icon = icon(next.sign);
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
      <Icon sx={{ fontSize: 56 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h4" component="div" sx={{ fontWeight: 900 }}>
          {toHumanDistance(isImperial, roundDistance(distanceToNext))}
        </Typography>
        <Typography sx={{ fontWeight: 700, lineHeight: 1.25 }}>
          {next.street || next.text}
        </Typography>
      </Box>
    </Stack>
  );
};

const Remaining = ({ progress }: { progress: Progress }) => {
  const { isImperial } = useUserSettingsContext().userSettings;
  const { remainingDistance, remainingTime } = progress;
  return (
    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
      <Typography sx={{ fontWeight: 700 }} noWrap>
        {toHumanTime(remainingTime)} •{' '}
        {toHumanDistance(isImperial, remainingDistance)}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
        {t('directions.navigation.arrival', {
          time: getArrivalTime(remainingTime),
        })}
      </Typography>
    </Box>
  );
};

export const Navigation = () => {
  const { setNavigating } = useDirectionsContext();
  const [muted, setMuted] = useNavigationMuted();
  const { status, progress, following, recenter } = useNavigation(muted);
  useWakeLock();

  const toggleMuted = () => {
    if (!muted) stopSpeaking();
    setMuted(!muted);
  };
  const muteLabel = muted
    ? t('directions.navigation.unmute')
    : t('directions.navigation.mute');

  return (
    <>
      <StyledPaper elevation={3}>
        <NextManeuver status={status} progress={progress} />
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ mt: 1.5, alignItems: 'center' }}
        >
          <Remaining progress={progress} />
          <IconButton
            onClick={toggleMuted}
            aria-label={muteLabel}
            title={muteLabel}
          >
            {muted ? <VolumeOffIcon /> : <VolumeUpIcon />}
          </IconButton>
          <Button
            variant="contained"
            color="error"
            onClick={() => setNavigating(false)}
          >
            {t('directions.navigation.end')}
          </Button>
        </Stack>
      </StyledPaper>
      {!following && (
        <Button
          variant="contained"
          startIcon={<MyLocationIcon />}
          onClick={recenter}
          sx={{ alignSelf: 'center' }}
        >
          {t('directions.navigation.recenter')}
        </Button>
      )}
    </>
  );
};
