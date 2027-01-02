import type { ParsedUrlQuery } from 'querystring';
import { Feature } from '../../services/types';
import { getOsmappLink, withLangPrefix } from '../../services/helpers';
import { PROJECT_URL } from '../../services/project';

// Any feature url can be embedded: /relation/123?embed=topo
const EMBED_TYPES = ['map', 'topo'] as const;
export type EmbedType = (typeof EMBED_TYPES)[number];

export const getEmbedType = (query?: ParsedUrlQuery): EmbedType | undefined =>
  EMBED_TYPES.find((type) => type === query?.embed);

export const getEmbedPath = (feature: Feature, type: EmbedType, lang: string) =>
  `${withLangPrefix(getOsmappLink(feature), lang)}?embed=${type}`;

const escapeAttribute = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

type EmbedCodeOptions = { path: string; title: string; height: number };

export const getEmbedCode = ({ path, title, height }: EmbedCodeOptions) =>
  `<iframe src="${escapeAttribute(`${PROJECT_URL}${path}`)}" title="${escapeAttribute(title)}" width="100%" height="${height}" style="border:0" loading="lazy" allowfullscreen></iframe>`;
