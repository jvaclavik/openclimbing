import { Option } from './types';

const STORAGE_KEY = 'searchRecentOptions';
const MAX_RECENT = 5;

const getRecentKey = (option: Option): string | undefined => {
  switch (option.type) {
    case 'climbing':
      return `${option.climbing.osmType}/${option.climbing.osmId}`;
    case 'geocoder':
      return `${option.geocoder.properties.osm_type}/${option.geocoder.properties.osm_id}`;
    case 'preset':
      return option.preset.presetForSearch.key;
    default:
      return undefined; // coords, queries etc. are not worth remembering
  }
};

// similarity belongs to the original query, which is not displayed anymore
const withoutSimilarity = (option: Option): Option =>
  option.type === 'preset'
    ? {
        ...option,
        preset: {
          ...option.preset,
          nameSimilarity: 1,
          bestMatch: 1,
          textsByOneSimilarity: [],
        },
      }
    : option;

const getStoredOptions = (): Option[] => {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

export const addRecentOption = (option: Option) => {
  const key = getRecentKey(option);
  if (!key) {
    return;
  }

  const others = getStoredOptions().filter((o) => getRecentKey(o) !== key);
  const recent = [withoutSimilarity(option), ...others].slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recent));
  } catch {
    // storage is full or disabled, selecting the option must still work
  }
};

export const getRecentOptions = (): Option[] => {
  const recent = getStoredOptions();
  return recent.length
    ? [{ type: 'separator', separator: { section: 'recent' } }, ...recent]
    : [];
};
