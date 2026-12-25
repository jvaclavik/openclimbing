import React, { useEffect, useMemo, useState } from 'react';
import styled from '@emotion/styled';
import { Stack, Typography } from '@mui/material';
import { getGlobalMap } from '../../services/mapStorage';
import { t } from '../../services/intl';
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
import { RoutingResult } from './routing/types';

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

type Props = { track: Track; profile: ElevationProfile };

const Profile = ({ track, profile }: Props) => {
  const { isImperial } = useUserSettingsContext().userSettings;
  const path = useMemo(() => getProfilePath(profile), [profile]);
  /** pointed part of the route, 0–1 */
  const [ratio, setRatio] = useState<number | null>(null);
  useRouteDot(track, ratio);

  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setRatio(Math.min(1, Math.max(0, (event.clientX - left) / width)));
  };
  const hide = () => setRatio(null);
  const toElevation = (meters: number) => toHumanElevation(isImperial, meters);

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
            : `${toHumanDistance(isImperial, ratio * track.length)} · ${toElevation(getElevationAt(profile, ratio))}`}
        </Typography>
      </Stack>
      <Chart
        onPointerDown={point}
        onPointerMove={point}
        onPointerLeave={hide}
        onPointerCancel={hide}
      >
        <Area viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d={path} />
        </Area>
        {ratio !== null && <Cursor style={{ left: `${ratio * 100}%` }} />}
      </Chart>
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
export const ElevationCard = () => {
  const { result, loading } = useDirectionsContext();
  const props = useMemo(() => getProfileProps(result), [result]);
  if (!props) return null;

  return (
    <Card style={{ opacity: loading ? 0.5 : 1, transition: 'opacity 0.2s' }}>
      <Profile {...props} />
    </Card>
  );
};
