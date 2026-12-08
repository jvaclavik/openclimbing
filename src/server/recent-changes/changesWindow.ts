import {
  BetawatchChange,
  BetawatchPage,
  getBetawatchKey,
} from './betawatchApi';

type FetchPage = (limit: number, before?: string) => Promise<BetawatchPage>;

type Options = {
  fetchPage: FetchPage;
  now?: () => number;
  maxAgeMs?: number;
  headRefreshMs?: number;
};

const HEAD_PAGE = 200;
const TAIL_PAGE = 1000;
const MAX_HEAD_PAGES = 10;

const DAY = 24 * 60 * 60 * 1000;

export const createChangesWindow = ({
  fetchPage,
  now = Date.now,
  maxAgeMs = 61 * DAY,
  headRefreshMs = 60_000,
}: Options) => {
  let items: BetawatchChange[] = [];
  let keys = new Set<string>();
  let tailCursor: string | undefined;
  let more = true;
  let lastHeadRefresh = 0;
  let headPromise: Promise<void> | null = null;
  let tailPromise: Promise<boolean> | null = null;

  const minTimestamp = () => new Date(now() - maxAgeMs).toISOString();

  const prune = () => {
    const min = minTimestamp();
    if (!items.length || items[items.length - 1].timestamp >= min) return;
    items = items.filter((item) => item.timestamp >= min);
    keys = new Set(items.map(getBetawatchKey));
    more = false;
  };

  const reset = (page: BetawatchChange[], cursor?: string, hasMore = true) => {
    items = page;
    keys = new Set(page.map(getBetawatchKey));
    tailCursor = cursor;
    more = hasMore;
  };

  const doRefreshHead = async () => {
    const fresh: BetawatchChange[] = [];
    let before: string | undefined;
    for (let pageNo = 0; pageNo < MAX_HEAD_PAGES; pageNo += 1) {
      const page = await fetchPage(HEAD_PAGE, before); // eslint-disable-line no-await-in-loop
      const overlapAt = page.changes.findIndex((change) =>
        keys.has(getBetawatchKey(change)),
      );
      if (overlapAt >= 0 || !items.length) {
        fresh.push(
          ...page.changes.slice(0, overlapAt >= 0 ? overlapAt : undefined),
        );
        if (!items.length) {
          reset(fresh, page.oldest_cursor, page.more);
          return;
        }
        items = [...fresh, ...items];
        fresh.forEach((change) => keys.add(getBetawatchKey(change)));
        return;
      }
      fresh.push(...page.changes);
      if (!page.more) break;
      before = page.oldest_cursor;
    }
    reset(fresh, before, true);
  };

  const refreshHead = async () => {
    if (now() - lastHeadRefresh < headRefreshMs) return;
    headPromise ??= doRefreshHead()
      .then(() => {
        lastHeadRefresh = now();
        prune();
      })
      .finally(() => {
        headPromise = null;
      });
    await headPromise;
  };

  const canExtend = () =>
    more &&
    (!items.length || items[items.length - 1].timestamp > minTimestamp());

  const extendTail = async (): Promise<boolean> => {
    if (!canExtend()) return false;
    tailPromise ??= fetchPage(TAIL_PAGE, tailCursor)
      .then((page) => {
        const older = page.changes.filter(
          (change) => !keys.has(getBetawatchKey(change)),
        );
        older.forEach((change) => keys.add(getBetawatchKey(change)));
        items = [...items, ...older];
        tailCursor = page.oldest_cursor ?? tailCursor;
        more = page.more && older.length > 0;
        prune();
        return older.length > 0;
      })
      .finally(() => {
        tailPromise = null;
      });
    return tailPromise;
  };

  const ensureSince = async (sinceIso: string, maxPages: number) => {
    for (let i = 0; i < maxPages; i += 1) {
      const oldest = items[items.length - 1]?.timestamp;
      if (oldest && oldest <= sinceIso) return;
      const extended = await extendTail(); // eslint-disable-line no-await-in-loop
      if (!extended) return;
    }
  };

  return {
    refreshHead,
    extendTail,
    ensureSince,
    canExtend,
    getItems: () => items,
    getOldestTimestamp: () => items[items.length - 1]?.timestamp ?? null,
  };
};

export type ChangesWindow = ReturnType<typeof createChangesWindow>;
