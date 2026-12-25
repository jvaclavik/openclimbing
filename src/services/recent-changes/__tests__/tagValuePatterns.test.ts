import { getTagValuePattern } from '../validateTags';

const patternMatches = (pattern: string, value: string) =>
  new RegExp(`^(?:${pattern})$`, 'v').test(value);

describe('getTagValuePattern', () => {
  it.each([
    ['climbing:length', ['12 m', "100'", '5.5'], ['abc', '']],
    ['climbing:grade:french', ['6a+', '8a', '7c/8a'], ['5', 'V3']],
    ['climbing:grade:yds_class:min', ['5.10a', '5.9+'], ['5.10z']],
    ['climbing:start', ['stand', 'Sit', 'JUMP'], ['run']],
    ['website', ['https://openclimbing.org'], ['openclimbing.org', 'ftp://x']],
    ['climbing:kids', ['yes', 'no'], ['1', 'true']],
  ])(
    '%s accepts valid values and rejects invalid ones',
    (key, valid, invalid) => {
      const pattern = getTagValuePattern(key);
      expect(pattern).toBeDefined();
      valid.forEach((value) =>
        expect(patternMatches(pattern!, value)).toBe(true),
      );
      invalid.forEach((value) =>
        expect(patternMatches(pattern!, value)).toBe(false),
      );
    },
  );

  it('returns undefined for keys without a validation rule', () => {
    expect(getTagValuePattern('name')).toBeUndefined();
    expect(getTagValuePattern('climbing:unknown')).toBeUndefined();
  });

  it('produces patterns valid under both unicode and unicode-set RegExp modes', () => {
    const keys = [
      'climbing:bolts',
      'climbing:bolted',
      'climbing:pitches',
      'climbing:routes',
      'climbing:start',
      'climbing:quality',
      'climbing:length',
      'climbing:length:min',
      'climbing:length:max',
      'climbing:beginner_friendly',
      'climbing:hazard:rockfall',
      'climbing:inclination:slab',
      'climbing:grade:aid',
      'climbing:grade:dry',
      'climbing:grade:ewbank',
      'climbing:grade:fb',
      'climbing:grade:font',
      'climbing:grade:french',
      'climbing:grade:hueco',
      'climbing:grade:ice',
      'climbing:grade:mixed',
      'climbing:grade:uiaa',
      'climbing:grade:yds_class',
      'climbing:url:topo',
      'website',
    ];
    keys.forEach((key) => {
      const pattern = getTagValuePattern(key);
      expect(pattern).toBeDefined();
      expect(() => new RegExp(`^(?:${pattern})$`, 'u')).not.toThrow();
      expect(() => new RegExp(`^(?:${pattern})$`, 'v')).not.toThrow();
    });
  });
});
