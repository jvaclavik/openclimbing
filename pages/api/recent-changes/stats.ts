import type { NextApiRequest, NextApiResponse } from 'next';
import {
  getChangesWindow,
  refreshWindow,
} from '../../../src/server/recent-changes/recentChanges';
import {
  computePeriodStats,
  getAllEditors,
  getAllMappers,
  getPeriodStart,
} from '../../../src/server/recent-changes/computeStats';
import {
  fillCountryCodes,
  toRecentChange,
} from '../../../src/server/recent-changes/toRecentChange';
import { parseEditors } from '../../../src/services/recent-changes/filters';
import {
  RecentChangesStatsResponse,
  STATS_PERIODS,
} from '../../../src/services/recent-changes/types';

const MAX_UPSTREAM_PAGES = 80;
const CACHE_MS = 60_000;

const MAX_CACHED = 50;
const cache = new Map<
  string,
  { at: number; data: RecentChangesStatsResponse }
>();

const buildStats = async (
  editors: string[],
): Promise<RecentChangesStatsResponse> => {
  const window = getChangesWindow();
  await refreshWindow(window);

  const now = Date.now();
  const longest = STATS_PERIODS[STATS_PERIODS.length - 1];
  const since = new Date(getPeriodStart(longest, now)).toISOString();
  await window.ensureSince(since, MAX_UPSTREAM_PAGES);

  const changes = window.getItems().map(toRecentChange);
  await fillCountryCodes(changes);
  const periods = Object.fromEntries(
    STATS_PERIODS.map((period) => [
      period,
      computePeriodStats(changes, period, editors, now),
    ]),
  ) as RecentChangesStatsResponse['periods'];

  return {
    updatedAt: new Date(now).toISOString(),
    coveredSince: window.getOldestTimestamp(),
    periods,
    mappers: getAllMappers(changes, editors),
    editors: getAllEditors(changes),
  };
};

export default async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== 'GET') {
    res.status(405).setHeader('Allow', 'GET').end();
    return;
  }

  const editorsParam = req.query.editors;
  const editors = parseEditors(
    Array.isArray(editorsParam) ? editorsParam[0] : editorsParam,
  );
  const key = [...editors].sort().join(',');
  try {
    const cached = cache.get(key);
    const data =
      cached && Date.now() - cached.at < CACHE_MS
        ? cached.data
        : await buildStats(editors);
    if (cached?.data !== data) {
      if (cache.size >= MAX_CACHED) cache.clear();
      cache.set(key, { at: Date.now(), data });
    }

    res.setHeader('Cache-Control', 'public, max-age=60');
    res.status(200).json(data);
  } catch (err) {
    console.error(err); // eslint-disable-line no-console
    res.status(502).json({ error: 'Stats are not available now.' });
  }
};
