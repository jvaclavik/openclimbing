/** `url`, `url:2`, `url:3`… – not `url:en` nor `climbing:url:topo` */
export const isUrlKey = (key: string) => /^url(:\d+)?$/.test(key);

const getUrlIndex = (key: string) =>
  key === 'url' ? 1 : parseInt(key.split(':')[1], 10);

const getUrlKey = (index: number) => (index === 1 ? 'url' : `url:${index}`);

export const getUrlKeys = (keys: string[]) =>
  [...new Set(keys.filter(isUrlKey))].sort(
    (a, b) => getUrlIndex(a) - getUrlIndex(b),
  );

export const getNextUrlKey = (keys: string[]) => {
  const last = getUrlKeys(keys).at(-1);
  return getUrlKey(last ? getUrlIndex(last) + 1 : 1);
};

/** New name of every remaining url key, so there is no gap after the removal. */
export const getUrlKeysAfterRemoval = (
  keys: string[],
  removedKey: string,
): Record<string, string> =>
  Object.fromEntries(
    getUrlKeys(keys)
      .filter((key) => key !== removedKey)
      .map((key, i) => [key, getUrlKey(i + 1)]),
  );
