import {
  CHANGE_ACTIONS,
  CHANGE_KINDS,
  ChangeAction,
  ChangeKind,
  DEFAULT_RECENT_CHANGES_FILTERS,
  LonLatBbox,
  RecentChange,
  RecentChangesFilters,
} from './types';
import { getChangeEditor } from './classifyChange';
import { hasErrors } from './validateTags';

export const matchesEditors = (
  change: Pick<RecentChange, 'isOpenClimbing' | 'createdBy'>,
  editors: string[],
) => !editors.length || editors.includes(getChangeEditor(change));

const inBbox = (change: RecentChange, bbox?: LonLatBbox) => {
  if (!bbox) return true;
  if (change.lon === undefined || change.lat === undefined) return false;
  const [west, south, east, north] = bbox;
  return (
    change.lon >= west &&
    change.lon <= east &&
    change.lat >= south &&
    change.lat <= north
  );
};

export const matchesFilters = (
  change: RecentChange,
  filters: RecentChangesFilters,
  bbox?: LonLatBbox,
) =>
  matchesEditors(change, filters.editors) &&
  (!filters.user ||
    change.user.toLowerCase() === filters.user.trim().toLowerCase()) &&
  // the codes come lowercase from the reverse geocoder – be lenient
  (!filters.country ||
    change.countryCode?.toLowerCase() === filters.country.toLowerCase()) &&
  (!filters.kinds.length || filters.kinds.includes(change.kind)) &&
  (!filters.actions.length || filters.actions.includes(change.action)) &&
  (filters.topo === 'any' || (filters.topo === 'with') === change.hasTopo) &&
  (!filters.withPhoto || change.photos.length > 0) &&
  (!filters.onlyProblems || hasErrors(change.problems)) &&
  inBbox(change, bbox);

const pickList = <T extends string>(raw: unknown, allowed: T[]): T[] =>
  String(raw ?? '')
    .split(',')
    .filter((value): value is T => (allowed as string[]).includes(value));

export const filtersToQuery = (
  filters: RecentChangesFilters,
  bbox?: LonLatBbox,
) => {
  const params = new URLSearchParams();
  params.set('editors', filters.editors.join(','));
  if (filters.user.trim()) params.set('user', filters.user.trim());
  if (filters.country) params.set('country', filters.country);
  if (filters.kinds.length) params.set('kinds', filters.kinds.join(','));
  if (filters.actions.length) params.set('actions', filters.actions.join(','));
  if (filters.topo !== 'any') params.set('topo', filters.topo);
  if (filters.withPhoto) params.set('photo', '1');
  if (filters.onlyProblems) params.set('problems', '1');
  if (bbox) params.set('bbox', bbox.map((n) => n.toFixed(4)).join(','));
  return params;
};

const MAX_EDITORS = 30;

export const parseEditors = (raw: string | undefined): string[] =>
  raw === undefined
    ? DEFAULT_RECENT_CHANGES_FILTERS.editors
    : raw
        .split(',')
        .map((editor) => editor.trim().slice(0, 64))
        .filter(Boolean)
        .slice(0, MAX_EDITORS);

const isDefaultEditors = (editors: string[]) =>
  editors.length === DEFAULT_RECENT_CHANGES_FILTERS.editors.length &&
  DEFAULT_RECENT_CHANGES_FILTERS.editors.every((editor) =>
    editors.includes(editor),
  );

type Query = Partial<Record<string, string | string[]>>;
const single = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export const queryToFilters = (
  query: Query,
): { filters: RecentChangesFilters; bbox?: LonLatBbox } => {
  const topo = single(query.topo);
  const bboxParts = single(query.bbox)?.split(',').map(Number);
  const bbox =
    bboxParts?.length === 4 && bboxParts.every(Number.isFinite)
      ? (bboxParts as LonLatBbox)
      : undefined;

  return {
    filters: {
      ...DEFAULT_RECENT_CHANGES_FILTERS,
      editors: parseEditors(single(query.editors)),
      user: (single(query.user) ?? '').slice(0, 256),
      country: /^[a-z]{2}$/i.test(single(query.country) ?? '')
        ? single(query.country).toLowerCase()
        : '',
      kinds: pickList<ChangeKind>(single(query.kinds), CHANGE_KINDS),
      actions: pickList<ChangeAction>(single(query.actions), CHANGE_ACTIONS),
      topo: topo === 'with' || topo === 'without' ? topo : 'any',
      withPhoto: single(query.photo) === '1',
      onlyProblems: single(query.problems) === '1',
    },
    bbox,
  };
};

export const countActiveFilters = (filters: RecentChangesFilters) =>
  [
    !isDefaultEditors(filters.editors),
    filters.user.trim() !== '',
    filters.country !== '',
    filters.kinds.length > 0,
    filters.actions.length > 0,
    filters.topo !== 'any',
    filters.withPhoto,
    filters.onlyProblems,
  ].filter(Boolean).length;
