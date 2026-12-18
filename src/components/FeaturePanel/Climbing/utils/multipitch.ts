import { Feature, FeatureTags } from '../../../../services/types';
import {
  getDifficulty,
  getGradeIndexFromTags,
} from '../../../../services/tagging/climbing/routeGrade';
import { parseClimbingLengthMeters } from '../../../../services/tagging/climbing/parseClimbingLength';
import { getJoinedPathTag } from '../../../../services/images/pathTags';
import { RouteDifficulty } from '../types';
import { parsePathString } from './pathUtils';
import { getWikimediaCommonsPhotoPathKeys } from './photo';
import { parseMultipitchName } from './routeMapDistribution';

// Multi-pitch routes are mapped either as one route with `climbing:pitches=N`
// or as one route per pitch named "<route name> L1", "<route name> L2", …
// Pitches of the second kind are grouped purely on the client by their name –
// no relation, no extra tags.

/** Number of pitches from `climbing:pitches`, only when it is more than one. */
export const getPitchCount = (tags: FeatureTags | undefined): number | null => {
  const raw = tags?.['climbing:pitches']?.trim();
  if (!raw || !/^\d+$/.test(raw)) return null;
  const count = parseInt(raw, 10);
  return count > 1 ? count : null;
};

export type MultipitchPitch = {
  feature: Feature;
  /** Pitch number from the name (L1 → 1). */
  pitch: number;
  /** Index of the feature in the list the groups were built from. */
  index: number;
};

export type MultipitchGroup = {
  /** Lowercase base name, same as multipitchGroupKey(). */
  key: string;
  /** Base name as written on the first pitch, without the "L1" suffix. */
  name: string;
  /** Sorted by pitch number. */
  pitches: MultipitchPitch[];
};

/**
 * Groups routes named "<name> L1", "<name> L2", … in the order the groups
 * first appear. A lone "<name> L2" without a sibling is not a group.
 */
export const getMultipitchGroups = (
  features: Feature[] = [],
): MultipitchGroup[] => {
  const groups = new Map<string, MultipitchGroup>();

  features.forEach((feature, index) => {
    const parsed = parseMultipitchName(feature?.tags?.name ?? '');
    if (!parsed) return;
    const key = parsed.base.toLocaleLowerCase();
    if (!groups.has(key)) {
      groups.set(key, { key, name: parsed.base, pitches: [] });
    }
    groups.get(key).pitches.push({ feature, pitch: parsed.pitch, index });
  });

  return [...groups.values()]
    .filter((group) => group.pitches.length >= 2)
    .map((group) => ({
      ...group,
      pitches: [...group.pitches].sort(
        (a, b) => a.pitch - b.pitch || a.index - b.index,
      ),
    }));
};

/** The group that starts at `index` in list order (its first listed pitch). */
export const getGroupStartingAt = (
  groups: MultipitchGroup[],
  index: number,
): MultipitchGroup | undefined =>
  groups.find(
    (group) => Math.min(...group.pitches.map((pitch) => pitch.index)) === index,
  );

export type MultipitchSummary = {
  pitchCount: number;
  /** Sum of the pitch lengths in metres, null when no pitch has a length. */
  lengthM: number | null;
  /** Grade of the hardest pitch. */
  hardest: RouteDifficulty | undefined;
};

export const getMultipitchSummary = (
  pitches: MultipitchPitch[],
): MultipitchSummary => {
  let lengthM = 0;
  let allLengthsKnown = pitches.length > 0;
  let hardest: RouteDifficulty | undefined;
  let hardestIndex = -1;

  pitches.forEach(({ feature }) => {
    const length = parseClimbingLengthMeters(feature.tags?.['climbing:length']);
    if (length) {
      lengthM += length.max;
    } else {
      allLengthsKnown = false;
    }

    const difficulty = getDifficulty(feature.tags);
    const gradeIndex = getGradeIndexFromTags(feature.tags) ?? -1;
    if (difficulty && (gradeIndex > hardestIndex || !hardest)) {
      hardest = difficulty;
      hardestIndex = Math.max(gradeIndex, hardestIndex);
    }
  });

  return {
    pitchCount: pitches.length,
    // a partial sum would understate the route, so only when every pitch has it
    lengthM: allLengthsKnown ? Math.round(lengthM) : null,
    hardest,
  };
};

/**
 * True when the pitch's line on some photo starts with a dotted segment – the
 * way a walk or traverse without climbing before the pitch is drawn.
 */
export const startsWithTransition = (tags: FeatureTags | undefined) =>
  getWikimediaCommonsPhotoPathKeys(tags ?? {}).some((key) => {
    const points = parsePathString(getJoinedPathTag(tags, key));
    return points[1]?.previousLineType === 'dotted';
  });

/** True when the group's pitches follow each other in the list. */
export const isContiguousGroup = ({ pitches }: MultipitchGroup) => {
  const indexes = pitches.map(({ index }) => index).sort((a, b) => a - b);
  return indexes.every((value, i) => i === 0 || value === indexes[i - 1] + 1);
};

/**
 * Groups a route list shows as one block (header + indented "L1", "L2" rows).
 * Pitches mixed with other routes in the crag's order stay plain rows, because
 * the order can't change (route numbers on photos depend on it).
 */
export const getListMultipitchGroups = (features: Feature[] = []) =>
  getMultipitchGroups(features).filter(isContiguousGroup);

export type PitchInfo = {
  pitch: number;
  pitchCount: number;
  /** Another pitch follows in pitch order. */
  hasNext: boolean;
  /** The group's last row in list order. */
  lastInList: boolean;
};

/** Pitch info for each feature index, undefined for routes outside a group. */
export const getPitchInfoByIndex = (
  features: Feature[],
  groups: MultipitchGroup[] = getMultipitchGroups(features),
): Array<PitchInfo | undefined> => {
  const info: Array<PitchInfo | undefined> = new Array(features.length);
  groups.forEach(({ pitches }) => {
    const lastIndex = Math.max(...pitches.map(({ index }) => index));
    pitches.forEach(({ pitch, index }, position) => {
      info[index] = {
        pitch,
        pitchCount: pitches.length,
        hasNext: position < pitches.length - 1,
        lastInList: index === lastIndex,
      };
    });
  });
  return info;
};

export const MIN_PITCHES_TO_ADD = 2;
export const MAX_PITCHES_TO_ADD = 30;

/**
 * Names for the routes of a new multi-pitch route: "<name> L1" … "<name> LN".
 * Empty when the name is blank or the count is outside the allowed range.
 */
export const getPitchNames = (name: string, count: number): string[] => {
  const base = name.replace(/\s+/g, ' ').trim();
  if (
    !base ||
    !Number.isInteger(count) ||
    count < MIN_PITCHES_TO_ADD ||
    count > MAX_PITCHES_TO_ADD
  ) {
    return [];
  }
  return Array.from({ length: count }, (_, i) => `${base} L${i + 1}`);
};
