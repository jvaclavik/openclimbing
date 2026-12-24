import {
  canShareWithLangPrefix,
  doShortenerRedirect,
  withLangPrefix,
} from '../helpers';

describe('withLangPrefix', () => {
  const full = 'https://openclimbing.org/relation/21998658';
  const short = 'https://openclimbing.org/blkhysr';

  it('adds the selected language to full and short links', () => {
    expect(withLangPrefix(full, 'es')).toBe(
      'https://openclimbing.org/es/relation/21998658',
    );
    expect(withLangPrefix(short, 'cs')).toBe(
      'https://openclimbing.org/cs/blkhysr',
    );
  });

  it('leaves English and already prefixed URLs unchanged', () => {
    expect(withLangPrefix(full, 'en')).toBe(full);
    expect(withLangPrefix(full, 'default')).toBe(full);
    expect(withLangPrefix('https://openclimbing.org/es/relation/1', 'es')).toBe(
      'https://openclimbing.org/es/relation/1',
    );
  });

  it('treats only non-English languages as prefixable', () => {
    expect(canShareWithLangPrefix('es')).toBe(true);
    expect(canShareWithLangPrefix('zh-CN')).toBe(true);
    expect(canShareWithLangPrefix('en')).toBe(false);
    expect(canShareWithLangPrefix('default')).toBe(false);
  });
});

describe('doShortenerRedirect', () => {
  const redirect = (locale: string, slug: string) => {
    const end = jest.fn();
    const writeHead = jest.fn(() => ({ end }));
    const redirected = doShortenerRedirect({
      locale,
      query: { all: [slug] },
      res: { writeHead },
    });
    return { redirected, writeHead, end };
  };

  it('keeps the language prefix from the short URL', () => {
    const { redirected, writeHead, end } = redirect('es', 'blkhysr');
    expect(redirected).toBe(true);
    expect(writeHead).toHaveBeenCalledWith(301, {
      location: '/es/relation/17089246',
    });
    expect(end).toHaveBeenCalled();
  });

  it('redirects default locale without a language prefix', () => {
    const { writeHead } = redirect('default', 'blkhysr');
    expect(writeHead).toHaveBeenCalledWith(301, {
      location: '/relation/17089246',
    });
  });
});
