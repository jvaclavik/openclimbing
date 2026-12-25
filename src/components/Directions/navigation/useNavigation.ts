import { useEffect, useRef, useState } from 'react';
import { t } from '../../../services/intl';
import { LonLat } from '../../../services/types';
import { getDistance } from '../../../helpers/getDistance';
import { useSnackbar } from '../../utils/SnackbarContext';
import { useUserSettingsContext } from '../../utils/userSettings/UserSettingsContext';
import { toHumanDistance } from '../helpers';
import { useDirectionsContext } from '../DirectionsContext';
import { handleRouting } from '../routing/handleRouting';
import { Profile, RoutingResult } from '../routing/types';
import { getAnnouncement, roundDistance } from './announcements';
import { speak, stopSpeaking } from './speech';
import {
  createTrack,
  getPassedViaCount,
  getProgress,
  getTrackBearing,
  isFinish,
  Progress,
  snapToTrack,
  Track,
} from './track';
import { useFollowCamera } from './useFollowCamera';

/** meters from the route, GPS accuracy is added */
const TOLERANCE: Record<Profile, number> = { car: 40, bike: 35, walk: 30 };
const ARRIVAL_DISTANCE: Record<Profile, number> = {
  car: 30,
  bike: 20,
  walk: 15,
};
const OFF_ROUTE_FIXES = 3;
const REROUTE_INTERVAL = 15_000;
const REROUTE_MIN_MOVE = 40;

export type NavigationStatus = 'waiting' | 'onRoute' | 'offRoute' | 'arrived';

type Session = {
  result: RoutingResult;
  track: Track;
  along: number;
  wasOnRoute: boolean;
  offRouteFixes: number;
  bearing: number;
  spoken: Set<string>;
  isRerouting: boolean;
  lastReroute?: { time: number; position: LonLat };
  arrived: boolean;
};

const createSession = (result: RoutingResult): Session => ({
  result,
  track: createTrack(result),
  along: 0,
  wasOnRoute: false,
  offRouteFixes: 0,
  bearing: 0,
  spoken: new Set(),
  isRerouting: false,
  arrived: false,
});

const shouldReroute = (session: Session, position: LonLat) => {
  const { isRerouting, wasOnRoute, offRouteFixes, lastReroute } = session;
  if (isRerouting) return false;
  if (wasOnRoute && offRouteFixes < OFF_ROUTE_FIXES) return false; // GPS glitch
  if (!lastReroute) return true;
  // off the road network a new route may not lead through the user's position
  return (
    Date.now() - lastReroute.time > REROUTE_INTERVAL &&
    getDistance(lastReroute.position, position) > REROUTE_MIN_MOVE
  );
};

const useAnnounce = (muted: boolean) => {
  const { userSettings } = useUserSettingsContext();
  const settingsRef = useRef({ muted, isImperial: userSettings.isImperial });
  settingsRef.current = { muted, isImperial: userSettings.isImperial };

  return (mode: Profile, speed: number, progress: Progress, spoken) => {
    const kind = getAnnouncement(mode, speed, progress, spoken);
    // the arrival is announced on its own
    if (!kind || settingsRef.current.muted) return;
    if (kind === 'near' && isFinish(progress.next)) return;
    const { text } = progress.next;
    speak(
      kind === 'near'
        ? text
        : t('directions.navigation.in_distance', {
            distance: toHumanDistance(
              settingsRef.current.isImperial,
              roundDistance(progress.distanceToNext),
            ),
            instruction: text,
          }),
    );
  };
};

export const useNavigation = (muted: boolean) => {
  const { result, setResult, setNavigating } = useDirectionsContext();
  const { showToast } = useSnackbar();
  const { mode } = result;
  const sessionRef = useRef<Session>(null);
  sessionRef.current ??= createSession(result);
  const [status, setStatus] = useState<NavigationStatus>('waiting');
  const [progress, setProgress] = useState<Progress>(() =>
    getProgress(sessionRef.current.track, 0),
  );
  const camera = useFollowCamera(mode);
  const announce = useAnnounce(muted);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const reroute = async (position: LonLat) => {
    const session = sessionRef.current;
    const { track, along, result: old } = session;
    const rest = old.points.slice(1 + getPassedViaCount(track, along));
    session.isRerouting = true;
    session.lastReroute = { time: Date.now(), position };
    try {
      const newResult = await handleRouting(mode, [position, ...rest], {
        fitMap: false,
      });
      if (!newResult) return;
      sessionRef.current = {
        ...createSession(newResult),
        bearing: session.bearing,
        lastReroute: session.lastReroute,
      };
      setResult(newResult);
      setProgress(getProgress(sessionRef.current.track, 0));
    } catch {
      // eg. no signal, next positions will try it again
    } finally {
      session.isRerouting = false;
    }
  };

  const onPosition = ({ coords }: GeolocationPosition) => {
    const session = sessionRef.current;
    const { track } = session;
    const position: LonLat = [coords.longitude, coords.latitude];
    const speed = coords.speed || 0;
    const tolerance = TOLERANCE[mode] + Math.min(coords.accuracy, 100);
    const snap = snapToTrack(track, position, session.along, tolerance);

    if (snap.offset > tolerance) {
      session.offRouteFixes += 1;
      session.bearing = coords.heading || session.bearing;
      camera.moveTo({ center: position, bearing: session.bearing, speed });
      if (session.arrived) return;
      if (!session.wasOnRoute || session.offRouteFixes >= OFF_ROUTE_FIXES) {
        setStatus('offRoute');
      }
      if (shouldReroute(session, position)) reroute(position);
      return;
    }

    session.along = snap.along;
    session.wasOnRoute = true;
    session.offRouteFixes = 0;
    session.bearing = getTrackBearing(track, snap.along);
    camera.moveTo({ center: snap.point, bearing: session.bearing, speed });
    if (session.arrived) return;

    const newProgress = getProgress(track, snap.along);
    setProgress(newProgress);
    if (newProgress.remainingDistance <= ARRIVAL_DISTANCE[mode]) {
      session.arrived = true;
      setStatus('arrived');
      if (!mutedRef.current) speak(t('directions.navigation.arrived'));
      return;
    }
    setStatus('onRoute');
    announce(mode, speed, newProgress, session.spoken);
  };
  const onPositionRef = useRef(onPosition);
  onPositionRef.current = onPosition;

  useEffect(() => {
    const onError = (error: GeolocationPositionError) => {
      if (error.code !== error.PERMISSION_DENIED) return; // signal may return
      showToast(t('directions.geolocation_error'), 'error');
      setNavigating(false);
    };
    const watchId = navigator.geolocation?.watchPosition(
      (position) => onPositionRef.current(position),
      onError,
      { enableHighAccuracy: true, maximumAge: 1000 },
    );
    return () => {
      navigator.geolocation?.clearWatch(watchId);
      stopSpeaking();
    };
  }, [setNavigating, showToast]);

  const { following, recenter } = camera;
  return { status, progress, following, recenter };
};
