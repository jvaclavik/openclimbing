import {
  doShortenerRedirect,
  getFeatureShareLink,
  getShareLangPrefix,
} from '../helpers';
import { intl } from '../intl';
import { PROJECT_URL } from '../project';
import { getShortenerSlug } from '../shortener';
import { Feature } from '../types';

const feature = {
  osmMeta: { type: 'relation', id: 19074317 },
} as Feature;
const slug = getShortenerSlug(feature.osmMeta);

const withLang = (lang: string, fn: () => void) => {
  const original = intl.lang;
  intl.lang = lang;
  try {
    fn();
  } finally {
    intl.lang = original;
  }
};

describe('share links carry the language for link previews', () => {
  it('has no prefix for English', () =>
    withLang('en', () => {
      expect(getShareLangPrefix()).toBe('');
      expect(getFeatureShareLink(feature)).toBe(
        `${PROJECT_URL}/relation/19074317`,
      );
    }));

  it('prefixes full and short links with a non-English language', () =>
    withLang('cs', () => {
      expect(getFeatureShareLink(feature)).toBe(
        `${PROJECT_URL}/cs/relation/19074317`,
      );
      expect(getFeatureShareLink(feature, true)).toBe(
        `${PROJECT_URL}/cs/${slug}`,
      );
    }));

  it('supports region languages', () =>
    withLang('zh-TW', () => {
      expect(getShareLangPrefix()).toBe('/zh-TW');
    }));
});

describe('doShortenerRedirect', () => {
  const run = (locale: string) => {
    const writeHead = jest.fn(() => ({ end: jest.fn() }));
    const handled = doShortenerRedirect({
      locale,
      query: { all: [slug] },
      res: { writeHead },
    });
    return { handled, writeHead };
  };

  it('keeps the locale prefix', () => {
    const { handled, writeHead } = run('cs');
    expect(handled).toBe(true);
    expect(writeHead).toHaveBeenCalledWith(301, {
      location: '/cs/relation/19074317',
    });
  });

  it('has no prefix for the default locale', () => {
    const { writeHead } = run('default');
    expect(writeHead).toHaveBeenCalledWith(301, {
      location: '/relation/19074317',
    });
  });
});
