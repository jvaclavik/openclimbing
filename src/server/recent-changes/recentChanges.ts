import { matchesFilters } from '../../services/recent-changes/filters';
import type {
  LonLatBbox,
  RecentChange,
  RecentChangesFilters,
  RecentChangesResponse,
} from '../../services/recent-changes/types';
import { fetchBetawatchChanges, getBetawatchKey } from './betawatchApi';
import { ChangesWindow, createChangesWindow } from './changesWindow';
import { fillCountryCodes, toRecentChange } from './toRecentChange';

// survives Next.js HMR in development, like the DB connection
const globalStore = global as unknown as {
  recentChangesWindow?: ChangesWindow;
};

export const getChangesWindow = () => {
  globalStore.recentChangesWindow ??= createChangesWindow({
    fetchPage: fetchBetawatchChanges,
  });
  return globalStore.recentChangesWindow;
};

export const refreshWindow = async (window: ChangesWindow) => {
  try {
    await window.refreshHead();
  } catch (e) {
    if (!window.getItems().length) throw e;
    console.warn('recent-changes: BetaWatch refresh failed', e); // eslint-disable-line no-console
  }
};

const MAX_LIMIT = 100;
const MAX_UPSTREAM_PAGES_PER_REQUEST = 3;

type Params = {
  filters: RecentChangesFilters;
  bbox?: LonLatBbox;
  cursor?: string;
  limit: number;
};

const scanRecentChanges = async (
  window: ChangesWindow,
  { filters, bbox, cursor, limit }: Params,
): Promise<RecentChangesResponse> => {
  await refreshWindow(window);
  const pageSize = Math.min(Math.max(limit, 1), MAX_LIMIT);

  const findStart = (afterKey?: string) => {
    if (!afterKey) return 0;
    const index = window
      .getItems()
      .findIndex((item) => getBetawatchKey(item) === afterKey);
    return index < 0 ? -1 : index + 1;
  };

  let index = findStart(cursor);
  if (index < 0) {
    return { changes: [], nextCursor: null };
  }

  const changes: RecentChange[] = [];
  let lastScanned = cursor;
  let upstreamPages = 0;

  for (;;) {
    const items = window.getItems();
    while (index < items.length && changes.length < pageSize) {
      const change = toRecentChange(items[index]);
      lastScanned = change.key;
      index += 1;
      if (filters.country && change.countryCode === undefined) {
        await fillCountryCodes([change]); // eslint-disable-line no-await-in-loop
      }
      if (matchesFilters(change, filters, bbox)) changes.push(change);
    }

    if (changes.length >= pageSize) {
      return { changes, nextCursor: lastScanned ?? null };
    }
    if (!window.canExtend()) {
      return { changes, nextCursor: null };
    }
    if (upstreamPages >= MAX_UPSTREAM_PAGES_PER_REQUEST) {
      return { changes, nextCursor: lastScanned ?? null };
    }

    upstreamPages += 1;
    const extended = await window.extendTail(); // eslint-disable-line no-await-in-loop
    if (!extended) {
      return { changes, nextCursor: null };
    }
    index = findStart(lastScanned);
    if (index < 0) return { changes, nextCursor: null };
  }
};

export const queryRecentChanges = async (
  window: ChangesWindow,
  params: Params,
): Promise<RecentChangesResponse> => {
  const result = await scanRecentChanges(window, params);
  await fillCountryCodes(result.changes);
  return result;
};
