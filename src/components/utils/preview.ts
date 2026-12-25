import { Feature } from '../../services/types';

/** Highlighted on the map, eg. all the paths of a group at once. */
export type Preview = Feature | Feature[] | null;

export const getPreviewFeatures = (preview: Preview): Feature[] =>
  Array.isArray(preview) ? preview : [preview].filter(Boolean);
