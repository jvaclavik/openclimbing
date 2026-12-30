import {
  getNextUrlKey,
  getUrlKeys,
  getUrlKeysAfterRemoval,
  isUrlKey,
} from '../urlTags';

describe('urlTags', () => {
  it('recognizes only the numbered url keys', () => {
    expect(['url', 'url:2', 'url:10'].every(isUrlKey)).toBe(true);
    expect(['website', 'url:en', 'climbing:url:topo'].some(isUrlKey)).toBe(
      false,
    );
  });

  it('sorts the keys by number', () => {
    expect(getUrlKeys(['url:10', 'name', 'url:2', 'url', 'url:2'])).toEqual([
      'url',
      'url:2',
      'url:10',
    ]);
  });

  it('returns the next free key', () => {
    expect(getNextUrlKey(['name', 'website'])).toBe('url');
    expect(getNextUrlKey(['url'])).toBe('url:2');
    expect(getNextUrlKey(['url:3'])).toBe('url:4');
  });

  it('closes the gap after removal', () => {
    expect(getUrlKeysAfterRemoval(['url', 'url:2', 'url:3'], 'url')).toEqual({
      'url:2': 'url',
      'url:3': 'url:2',
    });
  });
});
