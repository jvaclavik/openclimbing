import type {
  ChangeAction,
  ChangeDiffResponse,
} from '../../services/recent-changes/types';

export const BETAWATCH_URL =
  process.env.BETAWATCH_URL ?? 'https://betawatch.nerdpol.io';

const USER_AGENT = 'OpenClimbing recent changes (+https://openclimbing.org)';
const TIMEOUT_MS = 20_000;

export type BetawatchChange = {
  action: ChangeAction;
  type: 'node' | 'way' | 'relation';
  id: number;
  version: number;
  timestamp: string;
  user: string;
  uid: number;
  changeset: number;
  created_by?: string;
  comment?: string;
  name?: string;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;
};

export type BetawatchPage = {
  oldest_cursor?: string;
  more: boolean;
  changes: BetawatchChange[];
};

export const getBetawatchKey = (change: BetawatchChange) =>
  `${change.timestamp}|${change.type[0]}|${change.id}|${change.version}`;

const fetchBetawatch = async <T>(path: string): Promise<T> => {
  const res = await fetch(`${BETAWATCH_URL}${path}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`BetaWatch ${path} responded ${res.status}`);
  }
  return res.json() as Promise<T>;
};

export const fetchBetawatchChanges = (limit: number, before?: string) => {
  const params = new URLSearchParams({ limit: String(limit) });
  if (before) params.set('before', before);
  return fetchBetawatch<BetawatchPage>(`/api/changes?${params}`);
};

export const fetchBetawatchPreviousVersion = (
  type: string,
  id: number,
  version: number,
) =>
  fetchBetawatch<ChangeDiffResponse>(
    `/api/diff?${new URLSearchParams({
      type,
      id: String(id),
      version: String(version),
    })}`,
  );
