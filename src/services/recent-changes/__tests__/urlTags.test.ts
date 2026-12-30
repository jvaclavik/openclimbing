import { validateTags } from '../validateTags';

describe('url tags', () => {
  it.each(['url', 'url:2', 'website', 'website:2'])('validates %s', (key) => {
    const ids = (value: string) =>
      validateTags({ [key]: value }, 'node').map(({ id }) => id);
    expect(ids('https://example.com')).toEqual([]);
    expect(ids('example')).toEqual(['invalid_value']);
  });
});
