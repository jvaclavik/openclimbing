import { getOsmappLink } from '../../../../services/helpers';
import { Feature } from '../../../../services/types';
import { MultipitchGroup } from '../utils/multipitch';

/** Crag dialog with all pitches of the route selected. */
export const getMultipitchLink = (crag: Feature, group: MultipitchGroup) => {
  const first = Math.min(...group.pitches.map(({ index }) => index));
  return `${getOsmappLink(crag)}/climbing/route/${first}?multipitch=1`;
};
