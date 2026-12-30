import { useMemo } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from 'react-query';
import { fetchJson } from '../../services/fetch';
import { filtersToQuery } from '../../services/recent-changes/filters';
import {
  DEFAULT_RECENT_CHANGES_FILTERS,
  LonLatBbox,
  RecentChange,
  RecentChangesFilters,
  RecentChangesResponse,
  RANKING_SORTS,
  RankingSort,
  RecentChangesStatsResponse,
  StatsPeriod,
} from '../../services/recent-changes/types';
import { usePersistedState } from '../utils/usePersistedState';
import { Bbox, useMapStateContext } from '../utils/MapStateContext';

const PAGE_SIZE = 30;
const LIVE_INTERVAL = 60_000;

export type RecentChangesSettings = RecentChangesFilters & {
  viewport: boolean;
  statsPeriod: StatsPeriod;
  statsOpen: boolean;
  hideMapFeatures: boolean;
  mapperSort: RankingSort;
  countrySort: RankingSort;
};

const DEFAULT_SETTINGS: RecentChangesSettings = {
  ...DEFAULT_RECENT_CHANGES_FILTERS,
  viewport: false,
  statsPeriod: '24h',
  statsOpen: true,
  hideMapFeatures: false,
  mapperSort: 'edits',
  countrySort: 'edits',
};

type StoredSettings = RecentChangesSettings & {
  source?: 'openclimbing' | 'all';
};

const migrate = ({ source, ...stored }: StoredSettings) => ({
  ...DEFAULT_SETTINGS,
  ...(source === 'all' && { editors: [] }),
  ...stored,
  ...(!RANKING_SORTS.includes(stored.mapperSort) && {
    mapperSort: 'edits' as const,
  }),
  ...(!RANKING_SORTS.includes(stored.countrySort) && {
    countrySort: 'edits' as const,
  }),
});

export const useRecentChangesSettings = () => {
  const [settings, setSettings] = usePersistedState<RecentChangesSettings>(
    'recentChanges.settings',
    DEFAULT_SETTINGS,
    migrate,
  );
  const update = (patch: Partial<RecentChangesSettings>) =>
    setSettings((prev) => ({ ...prev, ...patch }));
  const resetFilters = () =>
    setSettings((prev) => ({
      ...DEFAULT_RECENT_CHANGES_FILTERS,
      viewport: false,
      statsPeriod: prev.statsPeriod,
      statsOpen: prev.statsOpen,
      hideMapFeatures: prev.hideMapFeatures,
      mapperSort: prev.mapperSort,
      countrySort: prev.countrySort,
    }));
  return { settings, update, resetFilters };
};

// MapStateContext bbox is [west, north, east, south]; rounded so that small
// pans don't refetch the feed
const toLonLatBbox = (bbox: Bbox | undefined): LonLatBbox | undefined => {
  if (!bbox) return undefined;
  const [west, north, east, south] = bbox.map((n) => Math.round(n * 100) / 100);
  return [west, south, east, north];
};

export const useFeedQueryString = (settings: RecentChangesSettings) => {
  const { bbox } = useMapStateContext();
  const lonLatBbox = settings.viewport ? toLonLatBbox(bbox) : undefined;
  const bboxKey = lonLatBbox?.join(',');
  const editorsKey = settings.editors.join();
  const kindsKey = settings.kinds.join();
  const actionsKey = settings.actions.join();
  return useMemo(
    () => filtersToQuery(settings, lonLatBbox).toString(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      editorsKey,
      settings.user,
      settings.country,
      kindsKey,
      actionsKey,
      settings.topo,
      settings.withPhoto,
      settings.onlyProblems,
      bboxKey,
    ],
  );
};

const fetchPage = (queryString: string, limit: number, cursor?: string) =>
  fetchJson<RecentChangesResponse>(
    `/api/recent-changes?${queryString}&limit=${limit}${
      cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
    }`,
    { nocache: true },
  );

export const useRecentChangesFeed = (queryString: string) => {
  const query = useInfiniteQuery(
    ['recent-changes', queryString],
    ({ pageParam }) => fetchPage(queryString, PAGE_SIZE, pageParam),
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      keepPreviousData: true,
      staleTime: LIVE_INTERVAL,
      refetchOnWindowFocus: false,
      // would download all the pages again whenever a flaky connection recovers
      refetchOnReconnect: false,
    },
  );

  const changes = useMemo(() => {
    const seen = new Set<string>();
    const result: RecentChange[] = [];
    query.data?.pages.forEach((page) =>
      page.changes.forEach((change) => {
        if (!seen.has(change.key)) {
          seen.add(change.key);
          result.push(change);
        }
      }),
    );
    return result;
  }, [query.data]);

  return { ...query, changes };
};

export const useNewChangesAvailable = (
  queryString: string,
  newestKey: string | undefined,
) => {
  const queryClient = useQueryClient();
  const { data } = useQuery(
    ['recent-changes-head', queryString],
    () => fetchPage(queryString, 5),
    {
      enabled: Boolean(newestKey),
      refetchInterval: LIVE_INTERVAL,
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: true,
    },
  );

  const headKey = data?.changes[0]?.key;
  const hasNew =
    Boolean(headKey && newestKey) &&
    headKey !== newestKey &&
    headKey > newestKey; // keys start with the ISO timestamp

  const showNew = () => {
    queryClient.resetQueries(['recent-changes', queryString]);
    queryClient.invalidateQueries(['recent-changes-stats']);
  };

  return { hasNew, showNew };
};

export const useRecentChangesStats = (editors: string[]) =>
  useQuery(
    ['recent-changes-stats', [...editors].sort().join(',')],
    () =>
      fetchJson<RecentChangesStatsResponse>(
        `/api/recent-changes/stats?${new URLSearchParams({
          editors: editors.join(','),
        })}`,
        { nocache: true },
      ),
    {
      staleTime: LIVE_INTERVAL,
      refetchInterval: 5 * LIVE_INTERVAL,
      refetchOnWindowFocus: false,
      keepPreviousData: true,
    },
  );
