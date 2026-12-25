import * as Sentry from '@sentry/nextjs';
import { hasOsmToken } from '../../../services/osm/auth/user';
import { saveChanges } from '../../../services/osm/auth/osmApiAuth';
import { Feature, FeatureTags, OsmId } from '../../../services/types';
import { Setter } from '../../../types';
import { getErrorMessage } from '../../../utils';
import { useFeatureContext } from '../../utils/FeatureContext';
import { useOsmAuthContext } from '../../utils/OsmAuthContext';
import { useSnackbar } from '../../utils/SnackbarContext';
import { fetchFreshItem } from '../EditDialog/context/itemsHelpers';
import { DataItem } from '../EditDialog/context/types';
import { useClimbingContext } from './contexts/ClimbingContext';
import { ClimbingRoute, PathPoints } from './types';
import { stringifyPath } from './utils/pathUtils';
import {
  getPathContinuationKeys,
  getPathTagsPatch,
} from '../../../services/images/pathTags';
import {
  getNextWikimediaCommonsIndex,
  getWikimediaCommonsKey,
} from './utils/photo';
import { getCragProtectionTagPatch } from './utils/protectionPathTags';

// Long lines are split into `…:path`, `…:path#2`, … – see pathTags.ts
const getUpdatedPhotoTags = (route: ClimbingRoute) => {
  const updatedTags: FeatureTags = {};
  const newIndex = getNextWikimediaCommonsIndex(route.feature.tags);

  let offset = 0;
  Object.entries(route.paths).forEach(([photoName, points]) => {
    const photoKey = route.photoToKeyMap[photoName];

    if (photoKey) {
      Object.assign(
        updatedTags,
        getPathTagsPatch(
          route.feature.tags,
          `${photoKey}:path`,
          stringifyPath(points),
        ),
      );
    } else {
      const newKey = getWikimediaCommonsKey(newIndex + offset); // TODO this offset looks broken
      updatedTags[newKey] = `File:${photoName}`;
      Object.assign(
        updatedTags,
        getPathTagsPatch(
          route.feature.tags,
          `${newKey}:path`,
          stringifyPath(points),
        ),
      );
      offset += 1;
    }
  });
  return updatedTags;
};

const areUpdatedTagsSame = (
  updatedTags: FeatureTags,
  origTags: FeatureTags,
) => {
  const isSame = Object.keys(updatedTags).every(
    (key) => updatedTags[key] === origTags[key],
  );
  return isSame;
};

type ClimbingUpdate = {
  apiId: OsmId;
  updatedTags: FeatureTags;
};

// `…:path#N` continuations present in the fresh tags (e.g. added meanwhile by
// someone else) but not written by us would glue onto our new line – delete them.
export const getStalePathContinuations = (
  freshTags: FeatureTags,
  updatedTags: FeatureTags,
): FeatureTags =>
  Object.fromEntries(
    Object.keys(updatedTags)
      .filter((key) => key.endsWith('path')) // :path, :protection_path
      .flatMap((key) => getPathContinuationKeys(freshTags, key))
      .filter((key) => !(key in updatedTags))
      .map((key) => [key, '']),
  );

const constructChanges = async (
  updates: ClimbingUpdate[],
): Promise<DataItem[]> => {
  const dataItems = [];
  for (const { apiId, updatedTags } of updates) {
    const freshItem = await fetchFreshItem(apiId);
    const freshTags = Object.fromEntries(freshItem.tagsEntries);

    // we don't have to compare versions, because only :path tags are changed
    dataItems.push({
      ...freshItem,
      tagsEntries: Object.entries({
        ...freshTags,
        ...updatedTags,
        ...getStalePathContinuations(freshTags, updatedTags),
      }),
    } as DataItem);
  }

  return dataItems;
};

export const getClimbingCragUpdates = (
  crag: Feature,
  photoPaths: Array<string>,
  protectionPointsByPhoto?: Record<string, PathPoints>,
): ClimbingUpdate[] => {
  const updatedTags: FeatureTags = {};
  photoPaths.forEach((photoPath, index) => {
    updatedTags[`wikimedia_commons${index === 0 ? '' : `:${index + 1}`}`] =
      `File:${photoPath}`; // TODO this may change order of wikimedia_commons:# tags, we need photoPaths to store keys as well
  });
  if (protectionPointsByPhoto) {
    Object.assign(
      updatedTags,
      getCragProtectionTagPatch(crag.tags, protectionPointsByPhoto),
    );
  }
  const apiId = crag.osmMeta;
  return areUpdatedTagsSame(updatedTags, crag.tags)
    ? []
    : [{ apiId, updatedTags }];
};

export const getClimbingRouteUpdates = (
  routes: ClimbingRoute[],
): ClimbingUpdate[] => {
  const existingRoutes = routes.filter((route) => route.feature); // TODO new routes

  return existingRoutes.flatMap((route) => {
    const updatedTags = getUpdatedPhotoTags(route);
    const apiId = route.feature.osmMeta;
    return areUpdatedTagsSame(updatedTags, route.feature.tags)
      ? []
      : [{ apiId, updatedTags }];
  });
};

export const useSaveCragFactory = (setIsEditMode: Setter<boolean>) => {
  const { feature: crag, reloadFeature } = useFeatureContext();
  const { routes, photoPaths, protectionPointsByPhoto } = useClimbingContext();
  const { showToast } = useSnackbar();
  const { loggedIn, handleLogin } = useOsmAuthContext();

  return async () => {
    const updates = [
      ...getClimbingRouteUpdates(routes),
      ...getClimbingCragUpdates(crag, photoPaths, protectionPointsByPhoto),
    ];

    if (updates.length === 0) {
      showToast('No changes found.', 'warning');
      return;
    }

    if (!loggedIn || !hasOsmToken()) {
      handleLogin(); // leaves the page, the drawing is restored by useClimbingLoginDraft()
      return;
    }

    try {
      const changes = await constructChanges(updates);

      const comment = `${changes.length} routes`;
      const result = await saveChanges(crag, comment, changes);

      console.log('All routes saved', { updates, changes, result }); // eslint-disable-line no-console
      showToast('Data saved successfully!', 'success');
      setIsEditMode(false);
      await reloadFeature(); // saveChanges() already cleared the cache, so this re-fetches fresh data
    } catch (err) {
      console.error('Failed to save climbing crag', err); // eslint-disable-line no-console
      Sentry.captureException(err);
      showToast(`Save failed: ${getErrorMessage(err)}`, 'error');
    }
  };
};
