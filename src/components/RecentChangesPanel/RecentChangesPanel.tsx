import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Collapse,
  Fab,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Router from 'next/router';
import React, { useEffect, useMemo, useRef } from 'react';
import { t } from '../../services/intl';
import { PROJECT_ID } from '../../services/project';
import { ClientOnly, useMobileMode } from '../helpers';
import { ClosePanelButton } from '../utils/ClosePanelButton';
import { useFeatureContext } from '../utils/FeatureContext';
import { MobilePageDrawer } from '../utils/MobilePageDrawer';
import {
  PanelContent,
  PanelScrollbars,
  PanelSidePadding,
} from '../utils/PanelHelpers';
import { SectionHeading } from '../utils/panelUi';
import { BetawatchInfoButton, BetawatchKudos } from './BetawatchKudos';
import { ChangesetCard } from './ChangesetCard';
import { FocusedChangeProvider } from './FocusedChange';
import { groupChanges } from './groupChanges';
import { formatDayLabel } from './helpers';
import { RecentChangesFiltersBar } from './RecentChangesFiltersBar';
import { RecentChangesStats } from './RecentChangesStats';
import {
  useFeedQueryString,
  useNewChangesAvailable,
  useRecentChangesFeed,
  useRecentChangesSettings,
  useRecentChangesStats,
} from './useRecentChanges';
import { MapActions, RecentChangesMap } from './RecentChangesMap';

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(46, 125, 50, 0.55); }
  70% { box-shadow: 0 0 0 7px rgba(46, 125, 50, 0); }
  100% { box-shadow: 0 0 0 0 rgba(46, 125, 50, 0); }
`;

const LiveBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 9px 2px 7px;
  border-radius: 99px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #2e7d32;
  background: rgba(46, 125, 50, 0.12);
  vertical-align: middle;

  &::before {
    content: '';
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #2e7d32;
    animation: ${pulse} 2s infinite;
  }
`;

const DayHeading = styled.h3`
  position: sticky;
  top: 0;
  z-index: 2;
  margin: 18px -4px 8px;
  padding: 6px 4px;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.02em;

  &::first-letter {
    text-transform: uppercase;
  }
  background: ${({ theme }) => theme.palette.background.default};
`;

const NewChangesPill = styled.div`
  position: sticky;
  top: 8px;
  z-index: 3;
  display: flex;
  justify-content: center;
  height: 0;
  overflow: visible;
`;

// `resetKey` re-attaches the observer after each page, so a sentinel that is
// still in view (a short page) asks for the next one again
const useInfiniteScroll = (
  onReach: () => void,
  enabled: boolean,
  resetKey: number,
) => {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onReach);
  callback.current = onReach;

  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) callback.current();
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, resetKey]);

  return ref;
};

const FeedSkeleton = () => (
  <Stack spacing={1.5} sx={{ mt: 2 }}>
    {[0, 1, 2].map((i) => (
      <Skeleton
        key={i}
        variant="rounded"
        height={150}
        sx={{ borderRadius: 3.5 }}
      />
    ))}
  </Stack>
);

const RecentChangesBody = () => {
  const { settings, update, resetFilters } = useRecentChangesSettings();
  const queryString = useFeedQueryString(settings);
  const feed = useRecentChangesFeed(queryString);
  const stats = useRecentChangesStats(settings.editors);
  const { hasNew, showNew } = useNewChangesAvailable(
    queryString,
    feed.changes[0]?.key,
  );
  const { setPreview } = useFeatureContext();
  const topRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => setPreview(null), [setPreview]);

  const days = useMemo(() => groupChanges(feed.changes), [feed.changes]);
  const sentinelRef = useInfiniteScroll(
    () => {
      if (feed.hasNextPage && !feed.isFetchingNextPage) feed.fetchNextPage();
    },
    Boolean(feed.hasNextPage) && !feed.isFetchingNextPage,
    feed.data?.pages.length ?? 0,
  );

  const filterByUser = (user: string) => {
    update({ user });
    filtersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isElnappo = settings.user.trim().toLowerCase() === 'elnappo';
  const isInitialLoading = feed.isLoading && !feed.data;

  return (
    <FocusedChangeProvider>
      <PanelSidePadding>
        <ClosePanelButton right onClick={() => Router.push('/')} />
        <RecentChangesMap
          changes={feed.changes}
          hideOtherFeatures={settings.hideMapFeatures}
        />
        <Box ref={topRef} />
        <Stack
          direction="row"
          spacing={1.25}
          sx={{ alignItems: 'center', mt: 2, mb: 2 }}
        >
          <Typography variant="h5" component="h1" sx={{ fontWeight: 800 }}>
            {t('recent_changes.title')}
          </Typography>
          <Tooltip title={t('recent_changes.live_tooltip')}>
            <LiveBadge>{t('recent_changes.live')}</LiveBadge>
          </Tooltip>
          <BetawatchInfoButton />
        </Stack>

        <Box
          component="button"
          type="button"
          onClick={() => update({ statsOpen: !settings.statsOpen })}
          sx={{
            all: 'unset',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <SectionHeading>{t('recent_changes.stats_title')}</SectionHeading>
          <Box sx={{ flex: 1 }} />
          <ExpandMoreIcon
            fontSize="small"
            sx={{
              color: 'text.secondary',
              mb: 1.5,
              transform: settings.statsOpen ? 'rotate(180deg)' : undefined,
              transition: 'transform 0.2s',
            }}
          />
        </Box>
        <Collapse in={settings.statsOpen}>
          <Box sx={{ mb: 3 }}>
            {stats.isError ? (
              <Alert severity="warning" variant="outlined">
                {t('recent_changes.load_error')}
              </Alert>
            ) : (
              <RecentChangesStats
                data={stats.data}
                period={settings.statsPeriod}
                filters={settings}
                onFilter={update}
                onPeriodChange={(statsPeriod) => update({ statsPeriod })}
                onUserClick={(user) => update({ user })}
                mapperSort={settings.mapperSort}
                onMapperSortChange={(mapperSort) => update({ mapperSort })}
                countrySort={settings.countrySort}
                onCountrySortChange={(countrySort) => update({ countrySort })}
              />
            )}
          </Box>
        </Collapse>

        <Box ref={filtersRef} sx={{ scrollMarginTop: 56 }} />
        <RecentChangesFiltersBar
          settings={settings}
          update={update}
          resetFilters={resetFilters}
          mappers={stats.data?.mappers ?? []}
          editorOptions={stats.data?.editors ?? []}
          actions={
            <MapActions
              changes={feed.changes}
              loading={
                feed.isFetching && !feed.isFetchingNextPage && !isInitialLoading
              }
              hideOtherFeatures={settings.hideMapFeatures}
              onToggleHide={() =>
                update({ hideMapFeatures: !settings.hideMapFeatures })
              }
            />
          }
        />

        {isElnappo && (
          <Box sx={{ mt: 2 }}>
            <BetawatchKudos />
          </Box>
        )}

        {hasNew && (
          <NewChangesPill>
            <Fab
              variant="extended"
              size="small"
              color="primary"
              onClick={() => {
                showNew();
                topRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              sx={{ textTransform: 'none', fontWeight: 700, boxShadow: 3 }}
            >
              <ArrowUpwardIcon fontSize="small" sx={{ mr: 0.5 }} />
              {t('recent_changes.new_changes')}
            </Fab>
          </NewChangesPill>
        )}

        {isInitialLoading && <FeedSkeleton />}

        {feed.isError && !feed.data && (
          <Alert
            severity="error"
            variant="outlined"
            sx={{ mt: 2 }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => feed.refetch()}
              >
                {t('recent_changes.retry')}
              </Button>
            }
          >
            {t('recent_changes.load_error')}
          </Alert>
        )}

        {feed.data && feed.changes.length === 0 && !feed.hasNextPage && (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography sx={{ fontSize: 40 }}>🧗‍♀️</Typography>
            <Typography sx={{ color: 'text.secondary', mb: 1 }}>
              {t('recent_changes.empty')}
            </Typography>
            {settings.editors.length > 0 && (
              <Button onClick={() => update({ editors: [] })}>
                {t('recent_changes.empty_try_all')}
              </Button>
            )}
          </Box>
        )}

        {days.map((day) => (
          <section key={day.dayKey}>
            <DayHeading>{formatDayLabel(day.timestamp)}</DayHeading>
            <Stack spacing={1.25}>
              {day.changesets.map((group) => (
                <ChangesetCard
                  key={group.key}
                  group={group}
                  onUserClick={filterByUser}
                />
              ))}
            </Stack>
          </section>
        ))}

        <Box ref={sentinelRef} sx={{ height: 1 }} />
        {feed.isFetchingNextPage && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={24} color="secondary" />
          </Box>
        )}
        {feed.hasNextPage && !feed.isFetchingNextPage && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <Button onClick={() => feed.fetchNextPage()}>
              {t('recent_changes.load_more')}
            </Button>
          </Box>
        )}
        {feed.data && !feed.hasNextPage && feed.changes.length > 0 && (
          <Typography
            variant="body2"
            sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}
          >
            {t('recent_changes.end')}
          </Typography>
        )}

        <Box sx={{ height: 24 }} />
      </PanelSidePadding>
    </FocusedChangeProvider>
  );
};

export const RecentChangesPanel = () => {
  const isMobileMode = useMobileMode();

  const body =
    PROJECT_ID === 'openclimbing' ? (
      <RecentChangesBody />
    ) : (
      <PanelSidePadding>
        <ClosePanelButton right onClick={() => Router.push('/')} />
        <Typography variant="body1" sx={{ mt: 2 }}>
          {t('user_profile.unavailable_project')}
        </Typography>
      </PanelSidePadding>
    );

  return (
    <ClientOnly>
      <MobilePageDrawer className="recent-changes-drawer">
        <PanelContent $grow={isMobileMode}>
          {isMobileMode ? body : <PanelScrollbars>{body}</PanelScrollbars>}
        </PanelContent>
      </MobilePageDrawer>
    </ClientOnly>
  );
};
