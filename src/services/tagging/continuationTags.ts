import { FeatureTags } from '../types';

// OSM caps every tag value at 255 characters. A longer value continues in
// numbered keys `key#2`, `key#3`, … (proposed for `wikimedia_commons:path` at
// https://wiki.openstreetmap.org/wiki/Key:wikimedia_commons:path, but the
// pattern is generic – e.g. `description` could use it too).
//
// A value is split only on `separator` (between "atoms" – points of a path,
// words of a text), never inside an atom. Every part therefore stands on its
// own and joining the parts with `separator` gives back the original value.
export const OSM_TAG_VALUE_MAX_LENGTH = 255;

export type ContinuationOptions = {
  separator: string;
  max?: number;
};

const CONTINUATION_KEY = /^(.+)#(\d+)$/;

/** `description#3` → `{ baseKey: 'description', index: 3 }`, otherwise null. */
export const parseContinuationKey = (key: string) => {
  const match = key.match(CONTINUATION_KEY);
  if (!match) return null;
  const index = parseInt(match[2], 10);
  return index >= 2 ? { baseKey: match[1], index } : null;
};

export const getContinuationKey = (baseKey: string, index: number) =>
  index <= 1 ? baseKey : `${baseKey}#${index}`;

/** Existing `${baseKey}#N` keys (N ≥ 2), sorted by N. */
export const getContinuationKeys = (
  tags: FeatureTags,
  baseKey: string,
): string[] =>
  Object.keys(tags)
    .map((key) => [key, parseContinuationKey(key)] as const)
    .filter(([, parsed]) => parsed?.baseKey === baseKey)
    .sort(([, a], [, b]) => a.index - b.index)
    .map(([key]) => key);

const trimPart = (value: string | undefined, separator: string) => {
  let part = (value ?? '').trim();
  if (!separator.trim()) return part;
  while (part.startsWith(separator)) part = part.slice(separator.length);
  while (part.endsWith(separator)) part = part.slice(0, -separator.length);
  return part.trim();
};

/**
 * The whole value: `baseKey` followed by its `#2`, `#3`… continuations, joined
 * with `separator`. Gaps in numbering are tolerated; continuations without the
 * base key are ignored. Values without continuations are returned unchanged
 * (trimmed), so it is a drop-in replacement for `tags[baseKey]`.
 */
export const getJoinedTag = (
  tags: FeatureTags,
  baseKey: string,
  { separator }: ContinuationOptions,
): string | undefined => {
  const base = trimPart(tags[baseKey], separator);
  if (!base) return undefined;

  return [
    base,
    ...getContinuationKeys(tags, baseKey).map((key) =>
      trimPart(tags[key], separator),
    ),
  ]
    .filter(Boolean)
    .join(separator);
};

/**
 * Splits `value` into parts of at most `max` chars, only between atoms.
 * An atom longer than `max` is kept whole (never corrupted) in its own part.
 */
export const splitTagValue = (
  value: string,
  { separator, max = OSM_TAG_VALUE_MAX_LENGTH }: ContinuationOptions,
): string[] => {
  const parts: string[] = [];
  let current = '';

  value
    .split(separator)
    .map((atom) => atom.trim())
    .filter(Boolean)
    .forEach((atom) => {
      if (!current) {
        current = atom;
      } else if (current.length + separator.length + atom.length <= max) {
        current += `${separator}${atom}`;
      } else {
        parts.push(current);
        current = atom;
      }
    });

  if (current) parts.push(current);
  return parts;
};

/** `{ key: part1, 'key#2': part2, … }` for the split value (`{}` when empty). */
export const getSplitTags = (
  baseKey: string,
  value: string | undefined,
  options: ContinuationOptions,
): FeatureTags =>
  Object.fromEntries(
    (value ? splitTagValue(value, options) : []).map((part, i) => [
      getContinuationKey(baseKey, i + 1),
      part,
    ]),
  );

/**
 * Tags to merge into `tags` so that `baseKey` holds `value`: the base key, its
 * continuations, and `''` (= delete) for continuations of `tags` that are no
 * longer needed. The base key is `undefined` (= delete) when `value` is empty.
 * A value that fits into `max` produces just the base key, as before.
 */
export const getContinuedTagsPatch = (
  tags: FeatureTags,
  baseKey: string,
  value: string | undefined,
  options: ContinuationOptions,
): FeatureTags => {
  const patch: FeatureTags = {
    [baseKey]: undefined,
    ...getSplitTags(baseKey, value, options),
  };

  getContinuationKeys(tags, baseKey)
    .filter((key) => !(key in patch))
    .forEach((key) => {
      patch[key] = '';
    });

  return patch;
};
