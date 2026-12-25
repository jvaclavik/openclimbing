import React, { useEffect, useRef, useState } from 'react';
import styled from '@emotion/styled';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GpsNotFixedIcon from '@mui/icons-material/GpsNotFixed';
import SportsScoreIcon from '@mui/icons-material/SportsScore';
import SyncIcon from '@mui/icons-material/Sync';
import { t } from '../../../services/intl';
import { useUserSettingsContext } from '../../utils/userSettings/UserSettingsContext';
import { LonLat } from '../../../services/types';
import { toHumanDistance } from '../helpers';
import { icon } from '../routing/instructions';
import { roundDistance } from './announcements';
import { getDistanceTo, Maneuver, Progress } from './track';
import { NavigationStatus } from './useNavigation';

/** Meters between two turns, when it is good to know about both of them. */
const THEN_DISTANCE = 250;
const MAX_SLIDES = 30;
const MAX_DOTS = 6;
/** Waits for the end of the swipe. */
const PREVIEW_DELAY = 150;
/** The driver must not be left with a wrong instruction. */
const RETURN_AFTER = 10_000;

// always dark, so it can be read in the sun and does not blind at night
const COLORS: Record<NavigationStatus, string> = {
  waiting: '#3b4256',
  onRoute: '#1c2541',
  offRoute: '#8a4600',
  arrived: '#17693a',
};

const Banner = styled.div<{ $status: NavigationStatus }>`
  position: relative;
  border-radius: 16px;
  overflow: hidden;
  color: #fff;
  background: ${({ $status }) => COLORS[$status]};
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  transition: background 0.3s;
`;

/** Swiping is a native scroll, so it feels as anywhere else in the phone. */
const Slides = styled.div`
  display: flex;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
`;

const Slide = styled.button`
  all: unset;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 0 0 100%;
  min-width: 0;
  scroll-snap-align: start;
  scroll-snap-stop: always;
  -webkit-tap-highlight-color: transparent;

  &:not(:disabled) {
    cursor: pointer;
  }
  &:focus-visible {
    outline: 3px solid #7ab0ff;
    outline-offset: -3px;
    border-radius: 16px;
  }
`;

const Main = styled.span<{ $isCompact: boolean }>`
  display: flex;
  flex: 1;
  align-items: center;
  gap: ${({ $isCompact }) => ($isCompact ? 10 : 16)}px;
  padding: ${({ $isCompact }) => ($isCompact ? '8px 12px 10px' : '16px')};
`;

const Texts = styled.span`
  flex: 1;
  min-width: 0;
`;

const Distance = styled.span<{ $isCompact: boolean }>`
  display: block;
  margin-bottom: ${({ $isCompact }) => ($isCompact ? 2 : 4)}px;
  font-size: ${({ $isCompact }) => ($isCompact ? 24 : 34)}px;
  line-height: 1;
  font-weight: 800;
`;

const Street = styled.span<{ $isCompact: boolean }>`
  display: -webkit-box;
  -webkit-line-clamp: ${({ $isCompact }) => ($isCompact ? 1 : 2)};
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: ${({ $isCompact }) => ($isCompact ? 16 : 19)}px;
  line-height: 1.25;
  font-weight: 600;
`;

const Then = styled.span`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.12);
  font-weight: 600;
`;

/** Only an icon next to the instruction, to save the height. */
const CompactThen = styled.span`
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  align-self: stretch;
  justify-content: center;
  gap: 2px;
  padding-left: 12px;
  border-left: 1px solid rgba(255, 255, 255, 0.25);
  font-size: 12px;
  line-height: 1.2;
  font-weight: 600;
`;

const ThenStreet = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Dots = styled.div<{ $isCompact: boolean }>`
  display: flex;
  justify-content: center;
  gap: 6px;
  padding: 6px 0 8px;

  ${({ $isCompact }) =>
    $isCompact
      ? `
    position: absolute;
    left: 0;
    right: 0;
    bottom: 3px;
    padding: 0;
    pointer-events: none;
    zoom: 0.6;
  `
      : ''}
`;

const Dot = styled.span<{ $isActive: boolean }>`
  width: ${({ $isActive }) => ($isActive ? 16 : 6)}px;
  height: 6px;
  border-radius: 3px;
  background: #fff;
  opacity: ${({ $isActive }) => ($isActive ? 0.95 : 0.35)};
  transition: width 0.2s;
`;

const getMessage = (status: Exclude<NavigationStatus, 'onRoute'>) => {
  const messages = {
    waiting: [GpsNotFixedIcon, t('directions.navigation.waiting_for_gps')],
    offRoute: [SyncIcon, t('directions.navigation.rerouting')],
    arrived: [SportsScoreIcon, t('directions.navigation.arrived')],
  } as const;
  return messages[status];
};

type MessageProps = { status: NavigationStatus; isCompact: boolean };

const Message = ({ status, isCompact }: MessageProps) => {
  if (status === 'onRoute') return null;
  const [Icon, text] = getMessage(status);
  return (
    <Banner $status={status} role="status">
      <Main $isCompact={isCompact}>
        <Icon sx={{ fontSize: isCompact ? 28 : 40 }} />
        <Texts>
          <Street $isCompact={isCompact}>{text}</Street>
        </Texts>
      </Main>
    </Banner>
  );
};

/** The first slide is the current maneuver, so it's possible to swipe only to
 * the following ones and back. */
const useSlides = (nextIndex: number) => {
  const slidesRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number>();
  const [active, setActive] = useState(0);

  // the user passed a turn, so show them the current one
  useEffect(() => {
    if (slidesRef.current) slidesRef.current.scrollLeft = 0;
    setActive(0);
  }, [nextIndex]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const onScroll = () => {
    const { scrollLeft, clientWidth } = slidesRef.current;
    setActive(Math.round(scrollLeft / clientWidth));
    window.clearTimeout(timerRef.current);
    if (scrollLeft === 0) return;
    timerRef.current = window.setTimeout(() => {
      slidesRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
    }, RETURN_AFTER);
  };

  return { slidesRef, active, onScroll };
};

type OnPreview = (place: LonLat | null) => void;

/** Shows the place of the swiped instruction in the map. */
const usePreview = (onPreview: OnPreview, place: LonLat | null) => {
  const wasShownRef = useRef(false);

  useEffect(() => {
    if (!place && !wasShownRef.current) return undefined;
    const timer = window.setTimeout(() => {
      wasShownRef.current = !!place;
      onPreview(place);
    }, PREVIEW_DELAY);
    return () => window.clearTimeout(timer);
  }, [onPreview, place]);

  // eg. the user went off the route
  useEffect(() => () => onPreview(null), [onPreview]);
};

type Props = {
  onPreview: OnPreview;
  status: NavigationStatus;
  progress: Progress;
  maneuvers: Maneuver[];
  /** for a small screen */
  isCompact?: boolean;
  isExpanded?: boolean;
  /** without it the banner is not clickable */
  onToggle?: () => void;
};

const Maneuvers = (props: Omit<Props, 'status'>) => {
  const { progress, maneuvers, isExpanded, onToggle, isCompact, onPreview } =
    props;
  const { isImperial } = useUserSettingsContext().userSettings;
  const { nextIndex } = progress;
  const { slidesRef, active, onScroll } = useSlides(nextIndex);
  usePreview(
    onPreview,
    active > 0 ? (maneuvers[nextIndex + active]?.point ?? null) : null,
  );
  const slides = maneuvers.slice(nextIndex, nextIndex + MAX_SLIDES);
  const ExpandIcon = isExpanded ? ExpandLessIcon : ExpandMoreIcon;

  return (
    <Banner $status="onRoute">
      <Slides ref={slidesRef} onScroll={onScroll}>
        {slides.map((maneuver, i) => {
          const Icon = icon(maneuver.sign);
          const following = maneuvers[nextIndex + i + 1];
          const showThen =
            following && following.along - maneuver.along < THEN_DISTANCE;
          const ThenIcon = showThen ? icon(following.sign) : null;
          return (
            <Slide
              key={nextIndex + i}
              type="button"
              disabled={!onToggle}
              onClick={onToggle}
              aria-expanded={onToggle ? isExpanded : undefined}
              tabIndex={i === active ? 0 : -1}
            >
              <Main $isCompact={isCompact}>
                <Icon sx={{ fontSize: isCompact ? 42 : 60, ml: -0.5 }} />
                <Texts>
                  <Distance $isCompact={isCompact}>
                    {toHumanDistance(
                      isImperial,
                      roundDistance(getDistanceTo(progress, maneuver)),
                    )}
                  </Distance>
                  <Street $isCompact={isCompact}>
                    {maneuver.street || maneuver.text}
                  </Street>
                </Texts>
                {showThen && isCompact && (
                  <CompactThen>
                    {t('directions.navigation.then')}
                    <ThenIcon sx={{ fontSize: 24 }} />
                  </CompactThen>
                )}
                {onToggle && <ExpandIcon sx={{ opacity: 0.7 }} />}
              </Main>
              {showThen && !isCompact && (
                <Then>
                  {t('directions.navigation.then')}
                  <ThenIcon sx={{ fontSize: 24 }} />
                  <ThenStreet>{following.street || following.text}</ThenStreet>
                </Then>
              )}
            </Slide>
          );
        })}
      </Slides>
      {slides.length > 1 && (
        <Dots $isCompact={isCompact} aria-hidden>
          {slides.slice(0, MAX_DOTS).map((_, i) => (
            <Dot key={i} $isActive={i === Math.min(active, MAX_DOTS - 1)} />
          ))}
        </Dots>
      )}
    </Banner>
  );
};

export const ManeuverBanner = ({
  status,
  isCompact = false,
  ...props
}: Props) =>
  status === 'onRoute' ? (
    <Maneuvers
      onPreview={props.onPreview}
      isCompact={isCompact}
      progress={props.progress}
      maneuvers={props.maneuvers}
      isExpanded={props.isExpanded}
      onToggle={props.onToggle}
    />
  ) : (
    <Message status={status} isCompact={isCompact} />
  );
