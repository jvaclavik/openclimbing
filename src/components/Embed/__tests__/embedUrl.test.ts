import { Feature } from '../../../services/types';
import { getEmbedType, isEmbedSearch } from '../embedType';
import { getEmbedCode, getEmbedPath } from '../embedUrl';

const crag = {
  osmMeta: { type: 'relation', id: 123 },
  tags: {},
} as unknown as Feature;

describe('getEmbedType', () => {
  it('accepts only known types', () => {
    expect(getEmbedType({ embed: 'map' })).toBe('map');
    expect(getEmbedType({ embed: 'topo' })).toBe('topo');
    expect(getEmbedType({ embed: 'other' })).toBeUndefined();
    expect(getEmbedType({ embed: ['map', 'topo'] })).toBeUndefined();
    expect(getEmbedType({})).toBeUndefined();
    expect(getEmbedType(undefined)).toBeUndefined();
  });
});

describe('isEmbedSearch', () => {
  it('recognizes only the embed urls', () => {
    expect(isEmbedSearch('?embed=map')).toBe(true);
    expect(isEmbedSearch('?a=b&embed=topo')).toBe(true);
    expect(isEmbedSearch('?embed=other')).toBe(false);
    expect(isEmbedSearch('')).toBe(false);
  });
});

describe('getEmbedPath', () => {
  it('keeps the language', () => {
    expect(getEmbedPath(crag, 'topo', 'cs')).toBe(
      '/cs/relation/123?embed=topo',
    );
    expect(getEmbedPath(crag, 'map', 'en')).toBe('/relation/123?embed=map');
  });
});

describe('getEmbedCode', () => {
  it('escapes the title', () => {
    const code = getEmbedCode({
      path: '/relation/123?embed=map',
      title: '"><script>alert(1)</script>',
      height: 450,
    });
    expect(code).toContain(
      'src="https://openclimbing.org/relation/123?embed=map"',
    );
    expect(code).toContain('height="450"');
    expect(code).toContain(
      'title="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"',
    );
  });
});
