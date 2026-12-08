import { getChangeEditor } from '../../services/recent-changes/classifyChange';
import { matchesEditors } from '../../services/recent-changes/filters';
import { hasErrors } from '../../services/recent-changes/validateTags';
import type {
  CountEntry,
  RankingEntry,
  PeriodStats,
  RecentChange,
  StatsBucket,
  StatsPeriod,
} from '../../services/recent-changes/types';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const PERIOD_CONFIG: Record<StatsPeriod, { duration: number; bucket: number }> =
  {
    '24h': { duration: DAY, bucket: HOUR },
    '7d': { duration: 7 * DAY, bucket: DAY },
    '30d': { duration: 30 * DAY, bucket: DAY },
    '60d': { duration: 60 * DAY, bucket: DAY },
  };

export const getPeriodStart = (period: StatsPeriod, now: number) =>
  now - PERIOD_CONFIG[period].duration;

const top = (counts: Map<string, number>, limit: number): CountEntry[] =>
  [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);

const increment = (counts: Map<string, number>, key: string) =>
  counts.set(key, (counts.get(key) ?? 0) + 1);

const TOP_LIMIT = 5;
const RANKING_LIMIT = 100;

const createRouteCounts = () => ({
  topo: new Map<string, Set<string>>(),
  added: new Map<string, number>(),
});
type RouteCounts = ReturnType<typeof createRouteCounts>;

const countRoutes = (
  counts: RouteCounts,
  key: string,
  change: RecentChange,
) => {
  if (change.kind !== 'route' || change.action === 'delete') return;
  if (change.action === 'create') increment(counts.added, key);
  if (change.hasTopo) {
    const routes = counts.topo.get(key) ?? new Set<string>();
    routes.add(`${change.osmType}/${change.osmId}`);
    counts.topo.set(key, routes);
  }
};

const toRanking = (
  counts: Map<string, number>,
  routes: RouteCounts,
): RankingEntry[] =>
  top(counts, RANKING_LIMIT).map((entry) => ({
    ...entry,
    topoRoutes: routes.topo.get(entry.name)?.size ?? 0,
    newRoutes: routes.added.get(entry.name) ?? 0,
  }));

export const computePeriodStats = (
  changes: RecentChange[],
  period: StatsPeriod,
  editorsFilter: string[],
  now: number,
): PeriodStats => {
  const { duration, bucket } = PERIOD_CONFIG[period];
  const end = Math.floor(now / bucket) * bucket + bucket;
  const bucketCount = Math.round(duration / bucket);
  const firstBucket = end - bucketCount * bucket;
  const since = new Date(now - duration).toISOString();

  const buckets: StatsBucket[] = Array.from(
    { length: bucketCount },
    (_, i) => ({
      start: new Date(firstBucket + i * bucket).toISOString(),
      total: 0,
      openclimbing: 0,
    }),
  );

  const changesets = new Set<number>();
  const mappers = new Map<string, number>();
  const mapperRoutes = createRouteCounts();
  const countryRoutes = createRouteCounts();
  const countries = new Map<string, number>();
  const editors = new Map<string, number>();
  const photos = new Set<string>();
  const stats: PeriodStats = {
    edits: 0,
    changesets: 0,
    mappers: 0,
    created: 0,
    modified: 0,
    deleted: 0,
    newRoutes: 0,
    newCrags: 0,
    topos: 0,
    photos: 0,
    withProblems: 0,
    openclimbingEdits: 0,
    allEdits: 0,
    topMappers: [],
    topCountries: [],
    editors: [],
    buckets,
  };

  for (const change of changes) {
    if (change.timestamp < since) break;

    stats.allEdits += 1;
    if (change.isOpenClimbing) stats.openclimbingEdits += 1;

    const time = new Date(change.timestamp).getTime();
    const bucketIndex = Math.floor((time - firstBucket) / bucket);
    if (buckets[bucketIndex]) {
      buckets[bucketIndex].total += 1;
      if (change.isOpenClimbing) buckets[bucketIndex].openclimbing += 1;
    }

    if (!matchesEditors(change, editorsFilter)) continue; // eslint-disable-line no-continue

    stats.edits += 1;
    changesets.add(change.changeset);
    increment(mappers, change.user);
    increment(editors, getChangeEditor(change));
    if (change.countryCode) increment(countries, change.countryCode);

    if (change.action === 'create') stats.created += 1;
    if (change.action === 'modify') stats.modified += 1;
    if (change.action === 'delete') stats.deleted += 1;

    if (change.action === 'create') {
      if (change.kind === 'route') stats.newRoutes += 1;
      if (['crag', 'area', 'boulder'].includes(change.kind))
        stats.newCrags += 1;
    }
    if (change.action !== 'delete' && change.hasTopo) stats.topos += 1;
    countRoutes(mapperRoutes, change.user, change);
    if (change.countryCode) {
      countRoutes(countryRoutes, change.countryCode, change);
    }
    change.photos.forEach((photo) => photos.add(photo.file));
    if (hasErrors(change.problems)) stats.withProblems += 1;
  }

  stats.changesets = changesets.size;
  stats.mappers = mappers.size;
  stats.photos = photos.size;
  stats.topMappers = toRanking(mappers, mapperRoutes);
  stats.topCountries = toRanking(countries, countryRoutes);
  stats.editors = top(editors, TOP_LIMIT);
  return stats;
};

export const getAllMappers = (
  changes: RecentChange[],
  editorsFilter: string[],
): CountEntry[] => {
  const mappers = new Map<string, number>();
  changes
    .filter((change) => matchesEditors(change, editorsFilter))
    .forEach((change) => increment(mappers, change.user));
  return top(mappers, 500);
};

export const getAllEditors = (changes: RecentChange[]): CountEntry[] => {
  const editors = new Map<string, number>();
  changes.forEach((change) => increment(editors, getChangeEditor(change)));
  return top(editors, 100);
};
