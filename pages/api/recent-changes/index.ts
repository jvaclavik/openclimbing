import type { NextApiRequest, NextApiResponse } from 'next';
import { queryToFilters } from '../../../src/services/recent-changes/filters';
import {
  getChangesWindow,
  queryRecentChanges,
} from '../../../src/server/recent-changes/recentChanges';

const single = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method !== 'GET') {
    res.status(405).setHeader('Allow', 'GET').end();
    return;
  }

  try {
    const { filters, bbox } = queryToFilters(req.query);
    const limit = Number(single(req.query.limit)) || 30;
    const cursor = single(req.query.cursor) || undefined;

    const result = await queryRecentChanges(getChangesWindow(), {
      filters,
      bbox,
      cursor,
      limit,
    });

    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(result);
  } catch (err) {
    console.error(err); // eslint-disable-line no-console
    res.status(502).json({ error: 'Recent changes are not available now.' });
  }
};
