import { FeatureTags } from '../types';
import {
  ContinuationOptions,
  getContinuationKeys,
  getContinuedTagsPatch,
  getJoinedTag,
  getSplitTags,
  splitTagValue,
} from '../tagging/continuationTags';

// A route line drawn on a photo (`wikimedia_commons:path`,
// `wikimedia_commons:2:path`, `…:protection_path`) fits only ~15–20 points into
// 255 chars, so longer lines continue in `…:path#2`, `…:path#3`. They are split
// between points (on `|`), never inside a coordinate; the dotted-line marker
// `:` stays at the end of its part, so joining the parts restores the line.
const PATH_OPTIONS: ContinuationOptions = { separator: '|' };

export const getPathContinuationKeys = getContinuationKeys;

export const getJoinedPathTag = (tags: FeatureTags, baseKey: string) =>
  getJoinedTag(tags, baseKey, PATH_OPTIONS);

export const splitPathValue = (value: string) =>
  splitTagValue(value, PATH_OPTIONS);

export const getSplitPathTags = (baseKey: string, value: string | undefined) =>
  getSplitTags(baseKey, value, PATH_OPTIONS);

export const getPathTagsPatch = (
  tags: FeatureTags,
  baseKey: string,
  value: string | undefined,
) => getContinuedTagsPatch(tags, baseKey, value, PATH_OPTIONS);
