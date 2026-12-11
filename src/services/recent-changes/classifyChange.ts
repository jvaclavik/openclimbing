import type { ChangeKind, ChangePhoto, RecentChange } from './types';
import { getJoinedPathTag } from '../images/pathTags';

type Tags = Record<string, string>;

const ROUTE_VALUES = ['route', 'route_bottom', 'route_top'];
const GYM_LEISURE = ['sports_centre', 'sports_hall', 'pitch'];

export const getChangeKind = (tags: Tags): ChangeKind => {
  const { climbing } = tags;
  if (ROUTE_VALUES.includes(climbing)) return 'route';
  if (climbing === 'boulder') return 'boulder';
  if (climbing === 'crag') return 'crag';
  if (climbing === 'area') return 'area';
  if (
    GYM_LEISURE.includes(tags.leisure) ||
    tags['tower:type'] === 'climbing' ||
    tags.indoor === 'yes'
  ) {
    return 'gym';
  }
  return 'other';
};

export const TOPO_PATH_KEY = /^wikimedia_commons(\d*|:\d+):path$/;

export const hasTopoPath = (tags: Tags) =>
  Object.keys(tags).some((key) => TOPO_PATH_KEY.test(key));

const PHOTO_KEY = /^(wikimedia_commons|image)(\d*|:\d+)$/;
const naturalCompare = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true });

const MAX_PHOTOS = 6;

export const getChangePhotos = (tags: Tags): ChangePhoto[] =>
  Object.keys(tags)
    .filter((key) => PHOTO_KEY.test(key) && tags[key].startsWith('File:'))
    .sort(naturalCompare)
    .slice(0, MAX_PHOTOS)
    .map((key) => {
      const path = getJoinedPathTag(tags, `${key}:path`);
      return path ? { file: tags[key], path } : { file: tags[key] };
    });

export const isOpenClimbingChange = (createdBy: string, comment: string) =>
  /^openclimbing\b/i.test(createdBy ?? '') ||
  /#openclimbing/i.test(comment ?? '');

const EDITOR_ALIASES: [RegExp, string][] = [
  [/^osmand/i, 'OsmAnd'],
  [/^every door/i, 'Every Door'],
  [/^organic maps/i, 'Organic Maps'],
  [/^go map!!/i, 'Go Map!!'],
];

const isVersion = (word: string) => /^v?\d/i.test(word);

export const getEditorName = (createdBy: string) => {
  const raw = (createdBy ?? '').trim();
  const alias = EDITOR_ALIASES.find(([pattern]) => pattern.test(raw));
  if (alias) return alias[1];
  if (/^https?:\/\//.test(raw)) {
    return raw.replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0];
  }

  const words = raw.split(/[/;(]/)[0].trim().split(/\s+/);
  const versionAt = words.findIndex(isVersion);
  const name = words
    .slice(0, versionAt < 0 ? 3 : Math.min(versionAt, 3))
    .join(' ');
  return name || '?';
};

export const OPENCLIMBING_EDITOR = 'OpenClimbing';

export const getChangeEditor = (
  change: Pick<RecentChange, 'isOpenClimbing' | 'createdBy'>,
) =>
  change.isOpenClimbing ? OPENCLIMBING_EDITOR : getEditorName(change.createdBy);
