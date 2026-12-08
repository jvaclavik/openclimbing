import type { OsmType } from '../types';

export type ChangeAction = 'create' | 'modify' | 'delete';

export type ChangeKind =
  | 'route'
  | 'boulder'
  | 'crag'
  | 'area'
  | 'gym'
  | 'other';

export const CHANGE_KINDS: ChangeKind[] = [
  'route',
  'boulder',
  'crag',
  'area',
  'gym',
  'other',
];

export const CHANGE_ACTIONS: ChangeAction[] = ['create', 'modify', 'delete'];

export type ProblemSeverity = 'error' | 'warning';

export type ProblemId =
  | 'invalid_value'
  | 'deprecated_tag'
  | 'invalid_topo_path'
  | 'topo_path_without_photo'
  | 'invalid_commons_value'
  | 'style_count_on_route'
  | 'pitches_in_multipitch'
  | 'gym_tagged_boulder'
  | 'leisure_on_climbing_feature'
  | 'area_not_relation'
  | 'grade_without_style'
  | 'missing_name'
  | 'route_missing_grade';

export type ChangeProblem = {
  id: ProblemId;
  severity: ProblemSeverity;
  key?: string;
  value?: string;
};

export type ChangePhoto = {
  file: string;
  path?: string;
};

export type ChangeParent = {
  osmType: OsmType;
  osmId: number;
  name: string;
};

export type RecentChange = {
  key: string;
  action: ChangeAction;
  osmType: OsmType;
  osmId: number;
  version: number;
  timestamp: string;
  user: string;
  uid: number;
  changeset: number;
  createdBy: string;
  comment: string;
  name?: string;
  tags: Record<string, string>;
  kind: ChangeKind;
  hasTopo: boolean;
  photos: ChangePhoto[];
  isOpenClimbing: boolean;
  problems: ChangeProblem[];
  lon?: number;
  lat?: number;
  countryCode?: string;
  parents?: ChangeParent[];
};

export type TopoFilter = 'any' | 'with' | 'without';

export type RecentChangesFilters = {
  editors: string[];
  user: string;
  country: string;
  kinds: ChangeKind[];
  actions: ChangeAction[];
  topo: TopoFilter;
  withPhoto: boolean;
  onlyProblems: boolean;
};

export const DEFAULT_RECENT_CHANGES_FILTERS: RecentChangesFilters = {
  editors: ['OpenClimbing'],
  user: '',
  country: '',
  kinds: [],
  actions: [],
  topo: 'any',
  withPhoto: false,
  onlyProblems: false,
};

export type LonLatBbox = [number, number, number, number];

export type RecentChangesResponse = {
  changes: RecentChange[];
  nextCursor: string | null;
};

export type StatsPeriod = '24h' | '7d' | '30d' | '60d';
export const STATS_PERIODS: StatsPeriod[] = ['24h', '7d', '30d', '60d'];

export type StatsBucket = {
  start: string;
  total: number;
  openclimbing: number;
};

export type CountEntry = { name: string; count: number };
export type RankingEntry = CountEntry & {
  topoRoutes: number;
  newRoutes: number;
};

export const RANKING_SORTS = ['edits', 'topoRoutes', 'newRoutes'] as const;
export type RankingSort = (typeof RANKING_SORTS)[number];

export type PeriodStats = {
  edits: number;
  changesets: number;
  mappers: number;
  created: number;
  modified: number;
  deleted: number;
  newRoutes: number;
  newCrags: number;
  topos: number;
  photos: number;
  withProblems: number;
  openclimbingEdits: number;
  allEdits: number;
  topMappers: RankingEntry[];
  topCountries: RankingEntry[];
  editors: CountEntry[];
  buckets: StatsBucket[];
};

export type RecentChangesStatsResponse = {
  updatedAt: string;
  coveredSince: string | null;
  periods: Record<StatsPeriod, PeriodStats>;
  mappers: CountEntry[];
  editors: CountEntry[];
};

export type ChangeDiffResponse = {
  found: boolean;
  tags?: Record<string, string>;
  lat?: number;
  lon?: number;
};
