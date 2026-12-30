/**
 * OSM login leaves the page (full-page redirect), which would throw away any
 * unsaved work. Editors register a collector here; their state is stored right
 * before the redirect and picked up again once the user is back.
 */
const STORAGE_KEY = 'osmLoginDrafts';
const MAX_AGE = 30 * 60 * 1000;

export type LoginDraftKey = 'editDialog' | 'climbingRoutes';

type CollectedDraft = {
  data: unknown;
  returnPath?: string; // when the edited feature is not reflected in the URL
};
type Collector = () => CollectedDraft | undefined;

type StoredDrafts = {
  path: string;
  ts: number;
  drafts: Partial<Record<LoginDraftKey, unknown>>;
};

const collectors = new Map<LoginDraftKey, Collector>();

export const registerLoginDraft = (
  key: LoginDraftKey,
  collector: Collector,
) => {
  collectors.set(key, collector);
  return () => {
    if (collectors.get(key) === collector) collectors.delete(key);
  };
};

export const clearLoginDrafts = () => {
  window.localStorage.removeItem(STORAGE_KEY);
};

/** Stores all drafts and returns the URL which restores them. May throw (quota). */
export const saveLoginDrafts = (): string => {
  clearLoginDrafts();
  const returnUrl = new URL(window.location.href);
  const drafts: StoredDrafts['drafts'] = {};

  collectors.forEach((collect, key) => {
    const draft = collect();
    if (!draft) return;
    drafts[key] = draft.data;
    if (draft.returnPath) returnUrl.pathname = draft.returnPath;
  });

  if (Object.keys(drafts).length > 0) {
    const stored: StoredDrafts = {
      path: returnUrl.pathname,
      ts: Date.now(),
      drafts,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  }
  return returnUrl.href;
};

const readDrafts = (): StoredDrafts | undefined => {
  try {
    const stored: StoredDrafts | null = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? 'null',
    );
    if (!stored?.drafts) return undefined;
    if (Date.now() - stored.ts > MAX_AGE) {
      clearLoginDrafts();
      return undefined;
    }
    return stored.path === window.location.pathname ? stored : undefined;
  } catch {
    return undefined;
  }
};

export const hasLoginDraft = (key: LoginDraftKey) =>
  readDrafts()?.drafts[key] !== undefined;

export const consumeLoginDraft = <T>(key: LoginDraftKey): T | undefined => {
  const stored = readDrafts();
  if (stored?.drafts[key] === undefined) return undefined;

  const { [key]: data, ...rest } = stored.drafts;
  if (Object.keys(rest).length > 0) {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...stored, drafts: rest }),
    );
  } else {
    clearLoginDrafts();
  }
  return data as T;
};
