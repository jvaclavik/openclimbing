import { FeatureTags, TranslationId } from '../../types';
import { getClimbingAttributes } from './climbingAttributes';

type GradeSystemDefinition = {
  key: string; // TODO this should be `as const` otherwise it is just string
  category: GradeSystemCategory;
  name: string;
  flags?: string;
  minor: boolean;
  description: string;
  // spelled out next to the name for disciplines nobody recognizes from the scale alone
  styleLabel?: TranslationId;
};

// The order of this array must be the same as CSV in gradeData.ts
export const GRADE_SYSTEMS: GradeSystemDefinition[] = [
  {
    key: 'uiaa',
    category: 'routes',
    name: 'UIAA',
    flags: '🇪🇺',
    minor: false,
    description:
      'Grade system used by the International Climbing and Mountaineering Federation. Widely used in Alps and central Europe.',
  },
  {
    key: 'french',
    category: 'routes',
    name: 'French',
    flags: '🇪🇺',
    minor: false,
    description:
      'The French numerical system (Fontainebleau scale) rates a climb according to the overall technical difficulty and strenuousness of the route. Widely used, mainly in western Europe.',
  },
  {
    key: 'saxon',
    category: 'routes',
    name: 'Saxon',
    flags: '🇩🇪🇨🇿',
    minor: false,
    description:
      'The Saxon grading system was developed in the beginning of the 20th century for the formidable Saxon Switzerland (Germany, Czechia) climbing region with strict ethics.',
  },
  {
    key: 'yds_class',
    category: 'routes',
    name: 'YDS',
    flags: '🇺🇸',
    minor: false,
    description:
      'The Yosemite Decimal System of grading routes of hikes and climbs developed for the Sierra Nevada range (USA).',
  },
  {
    key: 'hueco',
    category: 'boulder',
    name: 'V scale',
    flags: '🇺🇸',
    minor: false,
    description:
      'V scale grading system, created by John Sherman, which is the most widely used system in North America.',
  },
  {
    key: 'british_traditional',
    category: 'routes',
    name: 'British technical',
    flags: '🇬🇧',
    minor: true,
    description: 'The British grading system for traditional climbs.',
  },
  {
    key: 'british_adjectival',
    category: 'routes',
    name: 'British Adjectival',
    flags: '🇬🇧',
    minor: true,
    description:
      'The Adjectival British Scale or the overall assessment scale.',
  },
  {
    key: 'french_british',
    category: 'routes',
    name: 'French British',
    flags: '🇬🇧🇮🇪',
    minor: true,
    description:
      'Sport climbing in Britain and Ireland uses the French grading system.',
  },
  {
    key: 'norwegian',
    category: 'routes',
    name: 'Norwegian',
    flags: '🇳🇴🇸🇪',
    minor: true,
    description: 'Norwegian grading system.',
  },
  {
    key: 'ice',
    category: 'other',
    name: 'WI',
    flags: '🇨🇦',
    minor: true,
    description: 'Waterfall ice rating system as used in the Canadian Rockies.',
    styleLabel: 'grade_system_select.style_ice',
  },
  {
    key: 'mixed',
    category: 'other',
    name: 'M',
    minor: true,
    description:
      'Mixed climbing has its own grading scale that roughly follows the WI rating system.',
    styleLabel: 'grade_system_select.style_mixed',
  },
  {
    key: 'polish',
    category: 'routes',
    name: 'Polish',
    flags: '🇵🇱',
    minor: true,
    description: 'Polish grading system.',
  },
  {
    key: 'font',
    category: 'boulder',
    name: 'Fontainebleau',
    flags: '🇪🇺',
    minor: false,
    description: 'Fontainebleau grading system for bouldering.',
  },
  {
    key: 'finnish',
    category: 'routes',
    name: 'Finnish',
    flags: '🇫🇮',
    minor: true,
    description: 'Finnish grading system.',
  },
  {
    key: 'ewbank',
    category: 'routes',
    name: 'Ewbank',
    flags: '🇦🇺🇳🇿',
    minor: true,
    description:
      'Open-ended numerical system developed by John Ewbank, used in Australia and New Zealand.',
  },
  {
    key: 'brazilian',
    category: 'routes',
    name: 'Brazilian',
    flags: '🇧🇷',
    minor: true,
    description:
      'Brazilian grading system, Roman numerals up to VIsup and numbers with letters above.',
  },
  {
    key: 'south_african',
    category: 'routes',
    name: 'South African',
    flags: '🇿🇦',
    minor: true,
    description:
      'Numerical system used in South Africa, close to Ewbank but slightly higher in the upper grades.',
  },
  {
    key: 'russian',
    category: 'routes',
    name: 'Russian',
    flags: '🇷🇺',
    minor: true,
    description:
      'Russian grading system for whole mountain routes, from 1A to 7B.',
  },
];

export type GradeSystem = (typeof GRADE_SYSTEMS)[number]['key'];

// OSM renamed climbing:grade:fb to climbing:grade:font.
export const LEGACY_GRADE_SYSTEM_KEYS: Record<string, GradeSystem> = {
  fb: 'font',
};

export const normalizeGradeSystemKey = (key: string): string =>
  LEGACY_GRADE_SYSTEM_KEYS[key] ?? key;

export const getGradeSystemName = (gradeSystemKey: GradeSystem) =>
  GRADE_SYSTEMS.find((item) => item.key === gradeSystemKey)?.name;

export const DEFAULT_GRADE_SYSTEM = 'uiaa';

export type GradeSystemCategory = 'boulder' | 'routes' | 'other';

// Grouping follows the climbing style -> grading system table of id-tagging-schema
export const GRADE_SYSTEM_CATEGORIES: {
  key: GradeSystemCategory;
  label: TranslationId;
  climbingTypes: string[];
}[] = [
  {
    key: 'routes',
    label: 'grade_system_select.category_routes',
    climbingTypes: ['sport', 'trad', 'deepwater'],
  },
  {
    key: 'boulder',
    label: 'climbing_badges.boulder_label',
    climbingTypes: ['boulder'],
  },
  {
    key: 'other',
    label: 'grade_system_select.category_other',
    climbingTypes: ['ice', 'mixed'],
  },
];

// Only the feature's own tags - a climbing=crag does not inherit boulder-ness of its routes
export const getGradeSystemCategoriesForTags = (tags: FeatureTags = {}) => {
  const { climbingTypes } = getClimbingAttributes(tags);
  const matches = (category: (typeof GRADE_SYSTEM_CATEGORIES)[number]) =>
    category.climbingTypes.some(
      (type) => type === tags.climbing || climbingTypes.includes(type),
    );

  return [
    ...GRADE_SYSTEM_CATEGORIES.filter(matches),
    ...GRADE_SYSTEM_CATEGORIES.filter((category) => !matches(category)),
  ];
};
