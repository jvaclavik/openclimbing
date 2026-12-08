import type { NextApiRequest, NextApiResponse } from 'next';
import { fetchBetawatchPreviousVersion } from '../../../src/server/recent-changes/betawatchApi';
import type { ChangeDiffResponse } from '../../../src/services/recent-changes/types';

const OSM_TYPES = ['node', 'way', 'relation'];
const MAX_CACHE = 2000;

const cache = new Map<string, ChangeDiffResponse>();

const single = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async (req: NextApiRequest, res: NextApiResponse) => {
  const type = single(req.query.type);
  const id = Number(single(req.query.id));
  const version = Number(single(req.query.version));

  if (
    !OSM_TYPES.includes(type) ||
    !Number.isSafeInteger(id) ||
    !Number.isSafeInteger(version) ||
    id <= 0 ||
    version <= 0
  ) {
    res.status(400).json({ error: 'type, id and version are required' });
    return;
  }

  const key = `${type}/${id}/${version}`;
  try {
    let data = cache.get(key);
    if (!data) {
      data =
        version === 1
          ? { found: false }
          : await fetchBetawatchPreviousVersion(type, id, version);
      if (cache.size >= MAX_CACHE) cache.clear();
      cache.set(key, data);
    }
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    res.status(200).json(data);
  } catch (err) {
    console.error(err); // eslint-disable-line no-console
    res.status(502).json({ error: 'Diff is not available now.' });
  }
};
