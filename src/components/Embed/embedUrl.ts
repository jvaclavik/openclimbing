import { Feature } from '../../services/types';
import { getOsmappLink, withLangPrefix } from '../../services/helpers';
import { PROJECT_URL } from '../../services/project';
import { EmbedType } from './embedType';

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
