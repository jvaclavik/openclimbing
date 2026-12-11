import { FeatureTags } from '../../../../services/types';
import { PathPoints } from '../types';
import { getWikimediaCommonsPhotoTags, removeFilePrefix } from './photo';
import { parsePathString, stringifyPath } from './pathUtils';
import {
  getJoinedPathTag,
  getPathTagsPatch,
} from '../../../../services/images/pathTags';

export const protectionPathKey = (wikimediaFileKey: string) =>
  `${wikimediaFileKey}:protection_path`;

// Feature flag: standalone protection points are still experimental, so we do
// not push their `:protection_path` tags to OSM yet. Parsing/displaying them
// stays enabled – flip this to `true` once we want to persist them again.
export const SAVE_PROTECTION_PATHS_TO_OSM = false;

export const parseProtectionPointsByPhoto = (
  tags: FeatureTags,
): Record<string, PathPoints> => {
  const result: Record<string, PathPoints> = {};
  getWikimediaCommonsPhotoTags(tags).forEach(([fileKey, fileValue]) => {
    const photoPathname = removeFilePrefix(fileValue);
    const raw = getJoinedPathTag(tags, protectionPathKey(fileKey));
    const points = parsePathString(raw);
    if (points.length) {
      result[photoPathname] = points;
    }
  });
  return result;
};

export const getCragProtectionTagPatch = (
  cragTags: FeatureTags,
  protectionByPhoto: Record<string, PathPoints>,
): FeatureTags => {
  if (!SAVE_PROTECTION_PATHS_TO_OSM) {
    return {};
  }

  const patch: FeatureTags = {};
  getWikimediaCommonsPhotoTags(cragTags).forEach(([fileKey, fileValue]) => {
    const photoPathname = removeFilePrefix(fileValue);
    const pts = protectionByPhoto[photoPathname] ?? [];
    const tagKey = protectionPathKey(fileKey);
    const next = pts.length ? stringifyPath(pts) : undefined;
    // long values continue in `…#2`, `…#3`; send only keys that really change
    Object.entries(getPathTagsPatch(cragTags, tagKey, next)).forEach(
      ([key, value = '']) => {
        if (value !== (cragTags[key] ?? '')) {
          patch[key] = value;
        }
      },
    );
  });
  return patch;
};
