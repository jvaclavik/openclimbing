import { Feature } from '../../../../services/types';
import { ClimbingRoute } from '../types';
import { getWikimediaCommonsPhotoValues, removeFilePrefix } from './photo';

/**
 * Computes the photos that should be exported for one crag:
 * crag-level photos + per-route paths, but only those that actually have a
 * route drawn on them. Used by `CragPdfSection`, by its parents to
 * preload the images, and by the share dialog to tell if there is a topo.
 */
export const getCragExportPhotoPaths = (
  feature: Feature,
  routes: ClimbingRoute[],
): string[] => {
  const cragPhotos = getWikimediaCommonsPhotoValues(feature.tags).map(
    removeFilePrefix,
  );
  const routePhotos = routes.flatMap((r) =>
    r.paths ? Object.keys(r.paths) : [],
  );
  const all = Array.from(new Set([...cragPhotos, ...routePhotos]));
  return all.filter((photoPath) =>
    routes.some((route) => {
      const p = route.paths?.[photoPath];
      return p && p.length > 0;
    }),
  );
};
