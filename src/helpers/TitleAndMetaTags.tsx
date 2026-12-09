import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { getUtfStrikethrough, join } from '../utils';
import { Feature, TranslationId } from '../services/types';
import { useFeatureContext } from '../components/utils/FeatureContext';
import { getOsmappLink, getShortId } from '../services/helpers';
import { getLabel, getParentLabel, getDescription } from './featureLabel';
import { generateFeatureDescription } from './generateFeatureDescription';
import {
  PROJECT_ID,
  PROJECT_NAME,
  PROJECT_OG_IMAGE,
  PROJECT_SERP_DESCRIPTION,
  PROJECT_URL,
} from '../services/project';
import { intl, t } from '../services/intl';
import { CLIMBING_LIST_PATHS } from '../services/climbing-areas/climbingListTypes';

const isOpenClimbing = PROJECT_ID === 'openclimbing';

const CLIMBING_LIST_META: Record<
  string,
  { title: TranslationId; description: TranslationId }
> = {
  [CLIMBING_LIST_PATHS.rock]: {
    title: 'climbingareas.title',
    description: 'climbingareas.serp',
  },
  [CLIMBING_LIST_PATHS.ferrata]: {
    title: 'climbingareas.title_ferrata',
    description: 'climbingareas.serp_ferrata',
  },
  [CLIMBING_LIST_PATHS.gym]: {
    title: 'climbingareas.title_gym',
    description: 'climbingareas.serp_gym',
  },
};

// og:locale wants language_TERRITORY
const OG_LOCALES: Record<string, string> = {
  en: 'en_US',
  cs: 'cs_CZ',
  de: 'de_DE',
  es: 'es_ES',
  fr: 'fr_FR',
  it: 'it_IT',
  pl: 'pl_PL',
  uk: 'uk_UA',
  am: 'am_ET',
  ja: 'ja_JP',
  zh: 'zh_CN',
  'zh-CN': 'zh_CN',
  'zh-TW': 'zh_TW',
  'zh-HK': 'zh_HK',
};

const getOgLocale = () => OG_LOCALES[intl.lang] ?? OG_LOCALES.en;

const getCustomLabel = (feature: Feature) => {
  switch (feature.tags.climbing) {
    case 'area':
      return `${getLabel(feature)} - ${t('project.openclimbing.climbing_guide')}`;
    case 'crag':
    case 'route_bottom':
      const parentLabel = getParentLabel(feature);
      return `${getLabel(feature)}${parentLabel ? `, ${parentLabel}` : ''} - ${t('project.openclimbing.climbing_guide')}`;
    default:
      return join(getLabel(feature), ' – ', getParentLabel(feature));
  }
};

const getTitleLabel = (feature: Feature) => {
  const label = getCustomLabel(feature);

  return feature.deleted ? getUtfStrikethrough(label) : label;
};

const useLocalePrefix = () => {
  const router = useRouter();
  return router.locale && router.locale !== 'default'
    ? `/${router.locale}`
    : '';
};

// Self-referencing canonical URL, incl. the locale prefix (default locale has
// none). asPath omits the locale but may carry the ?nxtPall= Vercel quirk.
const useCanonicalUrl = () => {
  const router = useRouter();
  const localePrefix = useLocalePrefix();
  const path = router.asPath.split(/[?#]/)[0].replace(/\/+$/, '');
  return `${PROJECT_URL}${localePrefix}${path}`;
};

// Google "sitelinks searchbox": the app opens search results at /?q=… (see
// useHandleQuery), so this SearchAction target is a real, working URL.
const getWebsiteJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  url: PROJECT_URL,
  name: PROJECT_NAME,
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${PROJECT_URL}/?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
});

export const TitleAndMetaTags = () => {
  const { feature } = useFeatureContext();
  const canonicalUrl = useCanonicalUrl();
  const localePrefix = useLocalePrefix();
  const router = useRouter();
  const isHomepage =
    !feature && router.asPath.split(/[?#]/)[0].replace(/\/+$/, '') === '';

  if (feature) {
    // og:url keeps the locale prefix, otherwise link-preview crawlers
    // (WhatsApp, Facebook) re-fetch the unprefixed URL and show English.
    const url = `${PROJECT_URL}${localePrefix}${getOsmappLink(feature)}`;
    const titleLabel = getTitleLabel(feature);
    const title = `${titleLabel} | ${PROJECT_NAME}`;
    const description =
      getDescription(feature) ||
      generateFeatureDescription(feature) ||
      t(PROJECT_SERP_DESCRIPTION);
    const { center } = feature;

    const image = feature.imageDefs?.length
      ? `${PROJECT_URL}/api/og-image?id=${getShortId(feature.osmMeta)}`
      : PROJECT_OG_IMAGE;
    return (
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} />

        <meta property="og:type" content="website" />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title} />
        {center && (
          <>
            <meta
              property="place:location:longitude"
              content={`${center[0]}`}
            />
            <meta property="place:location:latitude" content={`${center[1]}`} />
          </>
        )}
        <meta property="og:site_name" content={PROJECT_NAME} />
        <meta property="og:locale" content={getOgLocale()} />
        {image && <meta property="og:image" content={image} />}
        <meta property="og:description" content={description} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta property="twitter:url" content={url} />
        {image && <meta name="twitter:image" content={image} />}
      </Head>
    );
  }

  const listMeta = CLIMBING_LIST_META[router.pathname];
  const title = listMeta
    ? `${t(listMeta.title)} | ${PROJECT_NAME}`
    : PROJECT_NAME;
  const pageTitle = listMeta
    ? title
    : `${PROJECT_NAME}${isOpenClimbing ? ` | ${t('project.openclimbing.climbing_guide')}` : ''}`;
  const url = listMeta ? canonicalUrl : PROJECT_URL;
  const image = PROJECT_OG_IMAGE;
  const description = listMeta
    ? t(listMeta.description)
    : t(PROJECT_SERP_DESCRIPTION);

  return (
    <Head>
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:site_name" content={PROJECT_NAME} />
      <meta property="og:locale" content={getOgLocale()} />
      {image && <meta property="og:image" content={image} />}
      <meta property="og:description" content={description} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta property="twitter:url" content={url} />
      {image && <meta name="twitter:image" content={image} />}

      {isHomepage && (
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getWebsiteJsonLd()),
          }}
        />
      )}
    </Head>
  );
};
