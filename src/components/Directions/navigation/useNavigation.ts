import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getCompassHeading,
  subscribeCompass,
} from '../../../services/compass/compass';
import { t } from '../../../services/intl';
import { LonLat } from '../../../services/types';
import { getDistance } from '../../../helpers/getDistance';
import { useSnackbar } from '../../utils/SnackbarContext';
import { useUserSettingsContext } from '../../utils/userSettings/UserSettingsContext';
import { toHumanDistance } from '../helpers';
import { useDirectionsContext } from '../DirectionsContext';
import {
  handleRouting,
  setRouteLook,
  showRoute,
} from '../routing/handleRouting';
import { Profile, RoutingResult } from '../routing/types';
import { getAnnouncement, roundDistance, shouldChime } from './announcements';
import { Astray, updateAstray } from './astray';
import { playChime } from './chime';
import { speak, stopSpeaking } from './speech';
import {
  createTrack,
  getApproachBearing,
  getPassedViaCount,
  getPointAt,
  getProgress,
  getTrackBearing,
  isFinish,
  Maneuver,
  Progress,
  snapToTrack,
  Track,
} from './track';
import { UserPlace, useFollowCamera } from './useFollowCamera';
import { getGlideDuration, movePoint } from './glide';
import { NavigationSound } from './useNavigationSound';
import { NavigationView } from './useNavigationView';
import { getCourse, getUserBearing, isCompassUsed } from './userBearing';

/** meters from the route, GPS accuracy is added */
const TOLERANCE: Record<Profile, number> = { car: 40, bike: 35, walk: 30 };
const ARRIVAL_DISTANCE: Record<Profile, number> = {
  car: 30,
  bike: 20,
  walk: 15,
};
/** Inaccurate GPS must not prevent the arrival. */
const MAX_ARRIVAL_ACCURACY = 30;
const OFF_ROUTE_FIXES = 3;
const WRONG_WAY_CHIMES = 3;
const REROUTE_INTERVAL = 15_000;
const REROUTE_MIN_MOVE = 40;

export type NavigationStatus = 'waiting' | 'onRoute' | 'offRoute' | 'arrived';

type Session = {
  result: RoutingResult;
  track: Track;
  along: number;
  wasOnRoute: boolean;
  offRouteFixes: number;
  bearing: number | null;
  course: number | null;
  speed: number;
  lastPositionAt: number | null;
  astray: Astray | null;
  spoken: Set<string>;
  /** set while a new route is being looked for */
  rerouting?: AbortController;
  lastReroute?: { time: number; position: LonLat; hasFailed?: boolean };
  arrived: boolean;
};

const createSession = (result: RoutingResult): Session => ({
  result,
  track: createTrack(result),
  along: 0,
  wasOnRoute: false,
  offRouteFixes: 0,
  bearing: null,
  course: null,
  speed: 0,
  lastPositionAt: null,
  astray: null,
  spoken: new Set(),
  arrived: false,
});

const shouldReroute = (session: Session, position: LonLat) => {
  const { rerouting, wasOnRoute, offRouteFixes, lastReroute } = session;
  if (rerouting) return false;
  if (wasOnRoute && offRouteFixes < OFF_ROUTE_FIXES) return false; // GPS glitch
  if (!lastReroute) return true;
  if (Date.now() - lastReroute.time <= REROUTE_INTERVAL) return false;
  // off the road network a new route may not lead through the user's position
  return (
    lastReroute.hasFailed ||
    getDistance(lastReroute.position, position) > REROUTE_MIN_MOVE
  );
};

const isArrived = (
  { result, track }: Session,
  { remainingDistance }: Progress,
  position: LonLat,
  accuracy: number,
) => {
  const limit = ARRIVAL_DISTANCE[result.mode];
  const end = track.coords[track.coords.length - 1];
  return (
    remainingDistance <= limit &&
    getDistance(position, end) <=
      limit + Math.min(accuracy, MAX_ARRIVAL_ACCURACY)
  );
};

/**
 * Where the user will be when the next position comes. The arrow gets there
 * just in time, instead of being always one position late.
 */
const getPlaceAhead = (
  { track, bearing, course, speed }: Session,
  position: LonLat,
  along: number | null,
  duration: number,
): UserPlace => {
  const meters = (speed * duration) / 1000;
  if (along === null) {
    return {
      center: movePoint(position, course, meters),
      bearing,
      course,
      speed,
    };
  }
  const ahead = Math.min(track.length, along + meters);
  const route = getTrackBearing(track, along);
  const routeAhead = getTrackBearing(track, ahead);
  return {
    center: getPointAt(track, ahead),
    route: { track, along: ahead },
    // turns together with the route
    bearing: bearing === route ? routeAhead : bearing,
    course: course === route ? routeAhead : course,
    speed,
  };
};

const getTextWithDistance = (
  { next, distanceToNext }: Progress,
  isImperial: boolean,
) =>
  t('directions.navigation.in_distance', {
    distance: toHumanDistance(isImperial, roundDistance(distanceToNext)),
    instruction: next.text,
  });

const useAnnounce = (sound: NavigationSound) => {
  const { userSettings } = useUserSettingsContext();
  const settingsRef = useRef({ sound, isImperial: userSettings.isImperial });
  settingsRef.current = { sound, isImperial: userSettings.isImperial };

  return (mode: Profile, speed: number, progress: Progress, spoken) => {
    // a silent turn must not be marked as spoken
    if (settingsRef.current.sound === 'off') return;
    if (settingsRef.current.sound === 'chime') {
      if (shouldChime(mode, speed, progress, spoken)) playChime();
      return;
    }
    const kind = getAnnouncement(mode, speed, progress, spoken);
    // the arrival is announced on its own
    if (!kind) return;
    if (kind === 'near' && isFinish(progress.next)) return;
    speak(
      kind === 'near'
        ? progress.next.text
        : getTextWithDistance(progress, settingsRef.current.isImperial),
    );
  };
};

export const useNavigation = (sound: NavigationSound, view: NavigationView) => {
  const { result, setResult, setNavigating } = useDirectionsContext();
  const { showToast } = useSnackbar();
  const { isImperial } = useUserSettingsContext().userSettings;
  const { mode } = result;
  const sessionRef = useRef<Session>(null);
  sessionRef.current ??= createSession(result);
  const plannedResultRef = useRef(result);
  const [status, setStatus] = useState<NavigationStatus>('waiting');
  const [progress, setProgress] = useState<Progress>(() =>
    getProgress(sessionRef.current.track, 0),
  );
  const [speed, setSpeed] = useState<number | null>(null);
  const [isAstray, setIsAstray] = useState(false);
  const camera = useFollowCamera(mode, view);
  const announce = useAnnounce(sound);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const reroute = async (position: LonLat) => {
    const session = sessionRef.current;
    const { track, along, result: old } = session;
    const rest = old.points.slice(1 + getPassedViaCount(track, along));
    const controller = new AbortController();
    session.rerouting = controller;
    session.lastReroute = { time: Date.now(), position };
    try {
      const newResult = await handleRouting(mode, [position, ...rest], {
        fitMap: false,
        signal: controller.signal,
      });
      if (!newResult) return;
      sessionRef.current = {
        ...createSession(newResult),
        bearing: session.bearing,
        course: session.course,
        speed: session.speed,
        lastPositionAt: session.lastPositionAt,
        astray: session.astray,
        lastReroute: session.lastReroute,
      };
      setResult(newResult);
      setProgress(getProgress(sessionRef.current.track, 0));
    } catch {
      // eg. no signal, next positions will try it again
      session.lastReroute.hasFailed = true;
    } finally {
      session.rerouting = undefined;
    }
  };

  const checkAstray = (speed: number | null, along: number | null) => {
    const session = sessionRef.current;
    const wasWarned = !!session.astray?.isWarned;
    const now = Date.now();
    session.astray = updateAstray(session.astray, { mode, now, speed, along });
    const isWarned = !!session.astray?.isWarned;
    setIsAstray(isWarned);
    if (isWarned && !wasWarned && soundRef.current === 'chime') {
      playChime(WRONG_WAY_CHIMES);
    }
  };

  const onPosition = ({ coords }: GeolocationPosition) => {
    const session = sessionRef.current;
    const { track } = session;
    const position: LonLat = [coords.longitude, coords.latitude];
    const speed = coords.speed || 0;
    const tolerance = TOLERANCE[mode] + Math.min(coords.accuracy, 100);
    const snap = snapToTrack(track, position, session.along, tolerance);
    const isOffRoute = snap.offset > tolerance;
    session.speed = speed;
    setSpeed(coords.speed ?? null);
    const direction = {
      mode,
      speed,
      gps: coords.heading,
      route: isOffRoute ? null : getTrackBearing(track, snap.along),
    };
    session.bearing = getUserBearing({
      ...direction,
      compass: getCompassHeading(),
      last: session.bearing,
    });
    session.course = getCourse({ ...direction, last: session.course });
    const now = Date.now();
    const { lastPositionAt } = session;
    const duration = getGlideDuration(lastPositionAt && now - lastPositionAt);
    session.lastPositionAt = now;
    camera.moveTo(
      getPlaceAhead(
        session,
        position,
        isOffRoute ? null : snap.along,
        duration,
      ),
      duration,
    );

    if (isOffRoute) {
      session.offRouteFixes += 1;
      if (session.arrived) return;
      if (!session.wasOnRoute || session.offRouteFixes >= OFF_ROUTE_FIXES) {
        setStatus('offRoute');
        checkAstray(coords.speed, null);
      }
      if (shouldReroute(session, position)) reroute(position);
      return;
    }

    session.rerouting?.abort(); // the user has returned
    session.along = snap.along;
    session.wasOnRoute = true;
    session.offRouteFixes = 0;
    if (session.arrived) return;

    const newProgress = getProgress(track, snap.along);
    setProgress(newProgress);
    if (isArrived(session, newProgress, position, coords.accuracy)) {
      session.arrived = true;
      setStatus('arrived');
      if (soundRef.current === 'voice')
        speak(t('directions.navigation.arrived'));
      return;
    }
    setStatus('onRoute');
    checkAstray(coords.speed, snap.along);
    announce(mode, speed, newProgress, session.spoken);
  };
  const onPositionRef = useRef(onPosition);
  onPositionRef.current = onPosition;

  const isWrongWay =
    status === 'offRoute' || (isAstray && status !== 'arrived');
  useEffect(() => {
    setRouteLook({ isWrongWay });
    return () => setRouteLook({ isWrongWay: false });
  }, [isWrongWay]);

  /** The planner shows the planned points again, so show their route as well. */
  const end = useCallback(() => {
    sessionRef.current.rerouting?.abort();
    const plannedResult = plannedResultRef.current;
    if (sessionRef.current.result !== plannedResult) {
      showRoute(plannedResult);
      setResult(plannedResult);
    }
    setNavigating(false);
  }, [setNavigating, setResult]);

  useEffect(() => {
    const onError = (error: GeolocationPositionError) => {
      if (error.code !== error.PERMISSION_DENIED) return; // signal may return
      showToast(t('directions.geolocation_error'), 'error');
      end();
    };
    const watchId = navigator.geolocation?.watchPosition(
      (position) => onPositionRef.current(position),
      onError,
      // starts by the last known place, a standing phone may not send a new one
      { enableHighAccuracy: true, maximumAge: 15_000 },
    );
    return () => {
      navigator.geolocation?.clearWatch(watchId);
      sessionRef.current.rerouting?.abort();
      stopSpeaking();
    };
  }, [end, showToast]);

  const { following, recenter, turnTo, preview, showOverview } = camera;
  useEffect(
    () =>
      subscribeCompass((heading) => {
        const session = sessionRef.current;
        if (!isCompassUsed(mode, session.speed)) return;
        session.bearing = heading;
        turnTo(heading);
      }),
    [mode, turnTo],
  );

  const previewManeuver = useCallback(
    (maneuver: Maneuver | null) =>
      preview(
        maneuver && {
          center: maneuver.point,
          course: getApproachBearing(sessionRef.current.track, maneuver),
        },
      ),
    [preview],
  );

  return {
    sayNext: () => speak(getTextWithDistance(progress, isImperial)),
    end,
    status,
    progress,
    /** m/s, null when unknown */
    speed,
    maneuvers: sessionRef.current.track.maneuvers,
    routeLength: sessionRef.current.track.length,
    following,
    recenter,
    refollow: camera.refollow,
    showPlace: camera.showPlace,
    preview: previewManeuver,
    showOverview: () => showOverview(result),
  };
};
