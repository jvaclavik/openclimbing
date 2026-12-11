import {
  getContinuationKeys,
  getContinuedTagsPatch,
  getJoinedTag,
  parseContinuationKey,
  splitTagValue,
} from '../continuationTags';

const TEXT = { separator: ' ' }; // e.g. a long `description`

describe('parseContinuationKey', () => {
  it('parses `key#N` for N ≥ 2', () => {
    expect(parseContinuationKey('description#3')).toEqual({
      baseKey: 'description',
      index: 3,
    });
    expect(parseContinuationKey('wikimedia_commons:2:path#2')).toEqual({
      baseKey: 'wikimedia_commons:2:path',
      index: 2,
    });
  });

  it('ignores base keys, `#1` and non-numeric suffixes', () => {
    expect(parseContinuationKey('description')).toBeNull();
    expect(parseContinuationKey('description#1')).toBeNull();
    expect(parseContinuationKey('description#x')).toBeNull();
  });
});

describe('getContinuationKeys', () => {
  it('returns only continuations of the given key, sorted numerically', () => {
    const tags = {
      description: 'a',
      'description#10': 'd',
      'description#3': 'c',
      'description#2': 'b',
      'description:cs#2': 'other key',
    };
    expect(getContinuationKeys(tags, 'description')).toEqual([
      'description#2',
      'description#3',
      'description#10',
    ]);
  });
});

describe('splitTagValue + getJoinedTag', () => {
  const words = Array.from({ length: 120 }, (_, i) => `word${i}`);
  const text = words.join(' ');

  it('splits only between atoms, every part ≤ 255 chars', () => {
    const parts = splitTagValue(text, TEXT);
    expect(parts.length).toBeGreaterThan(1);
    parts.forEach((part) => {
      expect(part.length).toBeLessThanOrEqual(255);
      part.split(' ').forEach((word) => expect(words).toContain(word));
    });
    expect(parts.join(' ')).toBe(text);
  });

  it('keeps an atom longer than max whole instead of corrupting it', () => {
    const long = 'x'.repeat(300);
    expect(splitTagValue(`a ${long} b`, TEXT)).toEqual(['a', long, 'b']);
  });

  it('joins the patch back to the original value', () => {
    const patch = getContinuedTagsPatch({}, 'description', text, TEXT);
    expect(getJoinedTag(patch, 'description', TEXT)).toBe(text);
  });

  it('returns a value without continuations unchanged', () => {
    expect(getJoinedTag({ description: ' hello ' }, 'description', TEXT)).toBe(
      'hello',
    );
  });
});
