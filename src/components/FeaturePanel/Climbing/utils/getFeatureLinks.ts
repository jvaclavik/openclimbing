import uniqBy from 'lodash/uniqBy';
import { getUrlKeys } from '../../../../helpers/urlTags';
import { Feature } from '../../../../services/types';
import { isOpenClimbingSelfLink } from '../../helpers/climbingGoogleSearch';
import { displayForm } from '../../renderers/helpers';

const isWebsiteKey = (key: string) => /^(contact:)?website(:|$)/.test(key);

const getLabel = (url: string) => {
  try {
    return displayForm(url);
  } catch {
    return url; // malformed percent-encoding
  }
};

/** Websites first, then `url`, `url:2`… – each address only once. */
export const getFeatureLinks = ({ tags = {} }: Pick<Feature, 'tags'>) => {
  const keys = Object.keys(tags);
  const urls = [...keys.filter(isWebsiteKey), ...getUrlKeys(keys)]
    .map((key) => tags[key].trim())
    .filter((url) => url && !isOpenClimbingSelfLink(url))
    .map((url) => ({
      href: /^https?:\/\//i.test(url) ? url : `http://${url}`,
      label: getLabel(url),
    }));

  return uniqBy(urls, ({ label }) => label);
};
