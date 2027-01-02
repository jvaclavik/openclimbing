import type { ParsedUrlQuery } from 'querystring';

// Any feature url can be embedded: /relation/123?embed=topo
const EMBED_TYPES = ['map', 'topo'] as const;
export type EmbedType = (typeof EMBED_TYPES)[number];

export const getEmbedType = (query?: ParsedUrlQuery): EmbedType | undefined =>
  EMBED_TYPES.find((type) => type === query?.embed);

/** For code which runs in the browser before the router is ready. */
export const isEmbedSearch = (search: string) =>
  !!getEmbedType({ embed: new URLSearchParams(search).getAll('embed')[0] });
