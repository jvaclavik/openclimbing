import React, { useEffect, useMemo, useState } from 'react';
import styled from '@emotion/styled';
import {
  Box,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { getGlobalMap } from '../../services/mapStorage';
import { t } from '../../services/intl';
import { usePersistedState } from '../utils/usePersistedState';
import { useUserSettingsContext } from '../utils/userSettings/UserSettingsContext';
import { Card } from './Card';
import { createRouteDot } from './createRouteDot';
import { useDirectionsContext } from './DirectionsContext';
import {
  ElevationProfile,
  getElevationAt,
  getElevationProfile,
  getProfilePath,
} from './elevation';
import { toHumanDistance, toHumanElevation } from './helpers';
import { createTrack, getPointAt, Track } from './navigation/track';
import { setRouteLook } from './routing/handleRouting';
import { RoutingResult } from './routing/types';
import {
  getSlopeAt,
  getSlopeStops,
  MAX_SLOPE,
  SLOPE_COLORS,
  toHumanSlope,
} from './slopes';

const GRADIENT_ID = 'elevation-slopes';

const Chart = styled.div`
  position: relative;
  height: 64px;
  cursor: crosshair;
  touch-action: pan-y; // sliding along the chart, but the panel still scrolls
  color: ${({ theme }) => theme.palette.primary.main};
`;

const Area = styled.svg`
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 8px;
  fill: currentColor;
`;

const Cursor = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  margin-left: -1px;
  pointer-events: none;
  background: ${({ theme }) => theme.palette.text.primary};
`;

/** The same color as the arrow in the map has. */
const UserPosition = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  width: 3px;
  margin-left: -1.5px;
  border-radius: 2px;
  pointer-events: none;
  background: #1a73e8;
  box-shadow: 0 0 0 1.5px #fff;
  transition: left 1s linear;
`;

/** Shows a place of the route in the map, null hides it. */
const useRouteDot = (track: Track, ratio: number | null) => {
  const dot = useMemo(createRouteDot, []);

  useEffect(() => {
    const map = getGlobalMap();
    if (ratio === null || !map) {
      dot.remove();
      return;
    }
    dot.setLngLat(getPointAt(track, ratio * track.length)).addTo(map);
  }, [dot, track, ratio]);

  useEffect(() => () => void dot.remove(), [dot]);
};

type Props = {
  track: Track;
  profile: ElevationProfile;
  /** meters from the start to the user, only in the navigation */
  userAlong?: number;
};

/** Colors for the chart, and the same ones for the line in the map. */
const useSlopes = ({ track, profile }: Props, isOn: boolean) => {
  const slopes = useMemo(
    () => (isOn ? getSlopeStops(track, profile) : null),
    [track, profile, isOn],
  );
  useEffect(() => {
    setRouteLook({ slopes });
    return () => setRouteLook({ slopes: null });
  }, [slopes]);
  return slopes;
};

const LEGEND = SLOPE_COLORS.map(
  (_, i) => MAX_SLOPE * ((2 * i) / (SLOPE_COLORS.length - 1) - 1),
);

/** Every value is below its color. */
const Legend = () => (
  <Box sx={{ mt: 0.5, fontSize: 12, color: 'text.secondary' }}>
    <div
      style={{
        height: 6,
        borderRadius: 3,
        background: `linear-gradient(to right, ${SLOPE_COLORS.join(', ')})`,
      }}
    />
    <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.25 }}>
      {LEGEND.map((slope) => (
        <span key={slope}>{toHumanSlope(slope)}</span>
      ))}
    </Stack>
  </Box>
);

const Profile = (props: Props) => {
  const { track, profile, userAlong } = props;
  const { isImperial } = useUserSettingsContext().userSettings;
  const path = useMemo(() => getProfilePath(profile), [profile]);
  /** pointed part of the route, 0–1 */
  const [ratio, setRatio] = useState<number | null>(null);
  useRouteDot(track, ratio);
  const [areSlopesOn, setAreSlopesOn] = usePersistedState(
    'directions.slopes',
    false,
  );
  const slopes = useSlopes(props, areSlopesOn);

  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setRatio(Math.min(1, Math.max(0, (event.clientX - left) / width)));
  };
  const hide = () => setRatio(null);
  const toElevation = (meters: number) => toHumanElevation(isImperial, meters);
  const getPointedText = () =>
    [
      toHumanDistance(isImperial, ratio * track.length),
      toElevation(getElevationAt(profile, ratio)),
      ...(slopes ? [toHumanSlope(getSlopeAt(track, profile, ratio))] : []),
    ].join(' · ');

  return (
    <>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', gap: 2, mb: 1 }}
      >
        <Typography component="h2" sx={{ fontSize: 14, fontWeight: 700 }}>
          {t('directions.result.elevation_profile')}
        </Typography>
        <Typography color="textSecondary" sx={{ fontSize: 14 }}>
          {ratio === null
            ? `${toElevation(profile.min)} – ${toElevation(profile.max)}`
            : getPointedText()}
        </Typography>
      </Stack>
      <Chart
        onPointerDown={point}
        onPointerMove={point}
        onPointerLeave={hide}
        onPointerCancel={hide}
      >
        <Area viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {slopes && (
            <linearGradient
              id={GRADIENT_ID}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="100"
              y1="0"
              y2="0"
            >
              {slopes.map(({ ratio: offset, color }) => (
                <stop key={offset} offset={offset} stopColor={color} />
              ))}
            </linearGradient>
          )}
          <path d={path} fill={slopes ? `url(#${GRADIENT_ID})` : undefined} />
        </Area>
        {userAlong !== undefined && (
          <UserPosition
            style={{ left: `${(100 * userAlong) / track.length}%` }}
          />
        )}
        {ratio !== null && <Cursor style={{ left: `${ratio * 100}%` }} />}
      </Chart>
      <FormControlLabel
        control={
          <Switch
            size="small"
            checked={areSlopesOn}
            onChange={(_, isChecked) => setAreSlopesOn(isChecked)}
          />
        }
        label={t('directions.result.highlight_slopes')}
        sx={{
          mt: 1,
          ml: -0.5,
          gap: 1,
          '& .MuiFormControlLabel-label': { fontSize: 14 },
        }}
      />
      {slopes && <Legend />}
    </>
  );
};

const getProfileProps = (result: RoutingResult | null): Props | null => {
  if (!result?.instructions?.length) return null;
  const track = createTrack(result);
  const profile = getElevationProfile(track);
  return profile && { track, profile };
};

/** Hills on the whole route, pointing at them shows the place in the map. */
export const ElevationCard = ({ userAlong }: Pick<Props, 'userAlong'>) => {
  const { result, loading } = useDirectionsContext();
  const props = useMemo(() => getProfileProps(result), [result]);
  if (!props) return null;

  return (
    <Card style={{ opacity: loading ? 0.5 : 1, transition: 'opacity 0.2s' }}>
      <Profile {...props} userAlong={userAlong} />
    </Card>
  );
};
