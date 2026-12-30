import { Feature } from '../../../../services/types';
import { getShortId } from '../../../../services/helpers';

export type PdfSection = {
  kind: 'area' | 'crag';
  feature: Feature;
  /** Areas between the exported one and this one, outermost first. */
  path: Feature[];
};

const isArea = (feature: Feature) => feature.tags?.climbing === 'area';
const isCrag = (feature: Feature) => feature.tags?.climbing === 'crag';

// A feature can be a member of more areas, but only its first occurrence has
// the members loaded.
const collectLoadedFeatures = (
  feature: Feature,
  loaded = new Map<string, Feature>(),
) => {
  for (const member of feature.memberFeatures ?? []) {
    const key = getShortId(member.osmMeta);
    if (!loaded.get(key)?.memberFeatures?.length) loaded.set(key, member);
    collectLoadedFeatures(member, loaded);
  }
  return loaded;
};

/**
 * Areas and crags in the printed order, each only once. The crags lying
 * directly in an area precede its subareas – after them, they would seem to
 * belong to the last subarea.
 */
export const getPdfSections = (exported: Feature | null): PdfSection[] => {
  if (!exported) return [];
  if (!isArea(exported)) return [{ kind: 'crag', feature: exported, path: [] }];

  const loaded = collectLoadedFeatures(exported);
  const visited = new Set([getShortId(exported.osmMeta)]);

  const visitArea = (area: Feature, path: Feature[]): PdfSection[] => {
    const takeMembers = (predicate: (feature: Feature) => boolean) =>
      (area.memberFeatures ?? []).filter(predicate).flatMap((member) => {
        const key = getShortId(member.osmMeta);
        if (visited.has(key)) return [];
        visited.add(key);
        return [loaded.get(key) ?? member];
      });

    const crags = takeMembers(isCrag).map((feature) => ({
      kind: 'crag' as const,
      feature,
      path,
    }));
    const subareas = takeMembers(isArea).flatMap((feature) => [
      { kind: 'area' as const, feature, path },
      ...visitArea(feature, [...path, feature]),
    ]);
    return [...crags, ...subareas];
  };

  return visitArea(exported, []);
};

/** More names than this wouldn't be readable on the overview map. */
const MAX_CRAGS_ON_MAP = 40;

/** All crags, or just the direct subareas and crags when there are too many. */
export const getPdfMapFeatures = (sections: PdfSection[]): Feature[] => {
  const crags = sections.filter(({ kind }) => kind === 'crag');
  const shown =
    crags.length > MAX_CRAGS_ON_MAP
      ? sections.filter(({ path }) => path.length === 0)
      : crags;
  return shown.map(({ feature }) => feature);
};
