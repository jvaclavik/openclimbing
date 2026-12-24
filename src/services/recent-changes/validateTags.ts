import type { OsmType } from '../types';
import { getChangeKind, TOPO_PATH_KEY } from './classifyChange';
import type { ChangeProblem } from './types';

type Tags = Record<string, string>;

const STYLE_KEYS = [
  'climbing:sport',
  'climbing:trad',
  'climbing:boulder',
  'climbing:toprope',
  'climbing:ice',
  'climbing:mixed',
  'climbing:dry',
  'climbing:aid',
  'climbing:deepwater',
  'climbing:speed',
  'climbing:multipitch',
];

const YES_NO = /^(yes|no)$/;
const POSITIVE_INT = /^[1-9]\d*$/;
const LENGTH = /^\d+(\.\d+)?\s*(m|')?$/;
const URL = /^https?:\/\/\S+$/;

const font = '(?:[1-9][A-C]\\+?|[1-5]\\+?-?)';
const range = (single: string) => new RegExp(`^${single}(?:/${single})?$`);

const GRADE_PATTERNS: Record<string, RegExp> = {
  'climbing:grade:aid': /^A[0-5]$/,
  'climbing:grade:dry': range('D(?:1[0-9]|[1-9])[+\\-]?'),
  'climbing:grade:ewbank': range('(?:[1-4][0-9]|[1-9])'),
  'climbing:grade:fb': range(font),
  'climbing:grade:font': range(font),
  'climbing:grade:french': range('(?:[1-3]|[4-9][a-c]\\+?)'),
  'climbing:grade:hueco': range('(?:VB[\\|\\-]?|V0[+\\-]?|V[1-9]\\d?\\+?)'),
  'climbing:grade:ice': range('WI[1-7][+\\-]?'),
  'climbing:grade:mixed': range('M(?:1[0-9]|[1-9])[+\\-]?'),
  'climbing:grade:uiaa': range(
    '(?:(?:1[0-3]|[1-9]|XI{0,2}|IX|VI{0,3}|IV|I{1,3})[+\\-]?|\\?)',
  ),
  'climbing:grade:yds_class':
    /^(?:[34]|5\.(?:1[0-5][a-d]?[+\-]?|[0-9][+\-]?))(?:\/(?:1[0-5][a-d]?|[\/a-d]))?$/,
};

const VALUE_PATTERNS: Record<string, RegExp> = {
  'climbing:bolts': /^(\d+|yes|no)$/,
  'climbing:bolted': /^(\d+|yes|no|mixed)$/,
  'climbing:pitches': POSITIVE_INT,
  'climbing:routes': POSITIVE_INT,
  'climbing:start': /^(?:[Ss][Tt][Aa][Nn][Dd]|[Ss][Ii][Tt]|[Jj][Uu][Mm][Pp])$/,
  'climbing:quality': /^(solid|fragile|medium|mixed)$/,
  'climbing:length': LENGTH,
  'climbing:length:min': LENGTH,
  'climbing:length:max': LENGTH,
  url: URL,
  website: URL,
};

const YES_NO_KEYS = [
  'climbing:beginner_friendly',
  'climbing:chipped',
  'climbing:family_friendly',
  'climbing:kids',
  'climbing:summit_log',
];

const isYesNoKey = (key: string) =>
  YES_NO_KEYS.includes(key) ||
  key.startsWith('climbing:hazard:') ||
  key.startsWith('climbing:inclination:');

const getValuePattern = (key: string): RegExp | undefined => {
  if (VALUE_PATTERNS[key]) return VALUE_PATTERNS[key];
  if (key.startsWith('climbing:url:')) return URL;
  if (isYesNoKey(key)) return YES_NO;
  const gradeKey = key.replace(/:(min|max|mean)$/, '');
  return GRADE_PATTERNS[gradeKey];
};

/**
 * The HTML `pattern` attribute source for a known tag value, or undefined when
 * the tag has no client-side validation rule. HTML patterns match the whole
 * value, so the anchors of the server-side RegExp are dropped.
 */
export const getTagValuePattern = (key: string): string | undefined => {
  const pattern = getValuePattern(key);
  if (!pattern) return undefined;
  return pattern.source.replace(/^\^/, '').replace(/\$$/, '');
};

const DEPRECATED_KEYS = [
  'climbing:adventure',
  'climbing:area',
  'climbing:bottomrope',
  'climbing:boulder_stones',
  'climbing:boulder_wall',
  'climbing:bouldering',
  'climbing:boulders',
  'climbing:chains',
  'climbing:descent',
  'climbing:fee',
  'climbing:grade',
  'climbing:grade:fontainebleau',
  'climbing:indoor',
  'climbing:lower_off',
  'climbing:mountainproject',
  'climbing:name',
  'climbing:route',
  'climbing:route_bottom',
  'climbing:route_top',
  'climbing:safety_rope',
  'climbing:sector',
  'climbing:stone',
  'climbing:top_level',
  'climbing:topo',
  'climbing:traditional',
  'climbing:unknown',
  'climbing:url',
  'climbing:via_ferrata',
  'climbing:wall:type',
  'climbing:wall_height',
  'climbing:wall_routes',
  'climbing_crag',
  'climbing_style',
  'climbing_type',
  'climbing_wall',
  'name:climbing',
  'site_climbing',
];

const DEPRECATED_TAGS: Tags = {
  'climbing:feature': 'summit_log',
  'climbing:length': '0',
  'climbing:outdoor': 'yes',
  'climbing:restriction': 'null',
  'climbing:style': 'sport',
  leisure: 'climbing',
  site: 'climbing_area',
};

const CLIMBING_VALUES = [
  'route',
  'route_bottom',
  'route_top',
  'boulder',
  'crag',
  'area',
  'anchor',
];

// continuation of a long line: `wikimedia_commons:path#2`, `wikimedia_commons:2:path#3`
const TOPO_PATH_CONTINUATION_KEY = /^(wikimedia_commons(\d*|:\d+):path)#\d+$/;

const isValidTopoPath = (value: string) =>
  value.split('|').every((point) => {
    const [x, y] = point.split(',');
    const nx = parseFloat(x);
    const ny = parseFloat(y);
    return (
      y !== undefined &&
      Number.isFinite(nx) &&
      Number.isFinite(ny) &&
      nx >= 0 &&
      nx <= 1 &&
      ny >= 0 &&
      ny <= 1
    );
  });

const GRADE_STYLE: [string, string][] = [
  ['climbing:grade:ice', 'climbing:ice'],
  ['climbing:grade:dry', 'climbing:dry'],
  ['climbing:grade:mixed', 'climbing:mixed'],
  ['climbing:grade:font', 'climbing:boulder'],
  ['climbing:grade:fb', 'climbing:boulder'],
];

const checkValues = (tags: Tags, isRoute: boolean): ChangeProblem[] => {
  const problems: ChangeProblem[] = [];
  const add = (id: ChangeProblem['id'], key: string, severity = 'error') =>
    problems.push({
      id,
      key,
      value: tags[key],
      severity: severity as ChangeProblem['severity'],
    });

  Object.entries(tags).forEach(([key, value]) => {
    const trimmed = value.trim();

    if (STYLE_KEYS.includes(key)) {
      if (isRoute && key === 'climbing:multipitch' && /^\d+$/.test(trimmed)) {
        add('pitches_in_multipitch', key);
      } else if (isRoute && !YES_NO.test(trimmed)) {
        add('style_count_on_route', key);
      } else if (!/^(yes|no|limited|[1-9]\d*)$/.test(trimmed)) {
        add('invalid_value', key);
      }
      return;
    }

    // every part holds whole points only, so it is valid on its own
    const continuation = key.match(TOPO_PATH_CONTINUATION_KEY);
    if (continuation) {
      const hasBase = Boolean(tags[continuation[1]]?.trim());
      if (!hasBase || !isValidTopoPath(trimmed)) add('invalid_topo_path', key);
      return;
    }

    if (TOPO_PATH_KEY.test(key)) {
      if (!isValidTopoPath(trimmed)) add('invalid_topo_path', key);
      const photoKey = key.replace(/:path$/, '');
      if (!tags[photoKey]) add('topo_path_without_photo', key);
      return;
    }

    if (/^wikimedia_commons(\d*|:\d+)$/.test(key)) {
      if (!/^(File|Category):/.test(trimmed)) add('invalid_commons_value', key);
      return;
    }

    if (key === 'climbing') {
      if (!CLIMBING_VALUES.includes(trimmed)) add('invalid_value', key);
      return;
    }

    if (DEPRECATED_KEYS.includes(key) || DEPRECATED_TAGS[key] === trimmed) {
      add('deprecated_tag', key);
      return;
    }

    if (
      key === 'sport' &&
      /(boulder|ice_climbing|rock_climbing)$/.test(trimmed)
    ) {
      add('deprecated_tag', key);
      return;
    }

    const pattern = getValuePattern(key);
    if (pattern && !pattern.test(trimmed)) {
      add('invalid_value', key);
    }
  });

  return problems;
};

const checkStructure = (tags: Tags, osmType: OsmType): ChangeProblem[] => {
  const problems: ChangeProblem[] = [];
  const kind = getChangeKind(tags);
  const { climbing } = tags;

  if (
    ['sports_centre', 'sports_hall', 'pitch'].includes(tags.leisure) &&
    tags.sport === 'climbing' &&
    climbing === 'boulder'
  ) {
    problems.push({
      id: 'gym_tagged_boulder',
      key: 'climbing',
      severity: 'error',
    });
  }

  if (
    ['route', 'route_bottom', 'crag', 'area', 'boulder'].includes(climbing) &&
    tags.leisure
  ) {
    problems.push({
      id: 'leisure_on_climbing_feature',
      key: 'leisure',
      value: tags.leisure,
      severity: 'warning',
    });
  }

  if (climbing === 'area' && osmType !== 'relation') {
    problems.push({
      id: 'area_not_relation',
      key: 'climbing',
      severity: 'warning',
    });
  }

  GRADE_STYLE.forEach(([gradeKey, styleKey]) => {
    if (tags[gradeKey] !== undefined && tags[styleKey] !== 'yes') {
      problems.push({
        id: 'grade_without_style',
        key: styleKey,
        value: gradeKey,
        severity: 'warning',
      });
    }
  });

  if (
    ['route', 'boulder', 'crag', 'area'].includes(kind) &&
    !tags.name?.trim()
  ) {
    problems.push({ id: 'missing_name', key: 'name', severity: 'warning' });
  }

  if (
    kind === 'route' &&
    !Object.keys(tags).some((key) => key.startsWith('climbing:grade:'))
  ) {
    problems.push({ id: 'route_missing_grade', severity: 'warning' });
  }

  return problems;
};

const severityOrder = { error: 0, warning: 1 };

export const validateTags = (tags: Tags, osmType: OsmType): ChangeProblem[] => {
  const isRoute = getChangeKind(tags) === 'route';
  return [...checkValues(tags, isRoute), ...checkStructure(tags, osmType)].sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity],
  );
};

export const hasErrors = (problems: ChangeProblem[]) =>
  problems.some((problem) => problem.severity === 'error');
