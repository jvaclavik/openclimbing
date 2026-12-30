import { getFeatureLinks } from '../getFeatureLinks';

const labels = (tags: Record<string, string>) =>
  getFeatureLinks({ tags }).map(({ label }) => label);

describe('getFeatureLinks', () => {
  it('lists websites and then the numbered urls in order', () => {
    expect(
      labels({
        name: 'Crag',
        'url:10': 'https://ten.cz',
        'url:2': 'https://two.cz/topo',
        url: 'https://one.cz/',
        'contact:website': 'https://contact.cz',
        website: 'https://web.cz',
      }),
    ).toEqual(['contact.cz', 'web.cz', 'one.cz', 'two.cz/topo', 'ten.cz']);
  });

  it('prints the same address once and skips links to OpenClimbing', () => {
    expect(
      labels({
        website: 'http://web.cz/',
        url: 'https://web.cz',
        'url:2': 'https://openclimbing.org/relation/1',
      }),
    ).toEqual(['web.cz']);
  });

  it('survives values which are not valid urls', () => {
    expect(
      getFeatureLinks({ tags: { website: 'web.cz/%E0%A4%A', url: ' ' } }),
    ).toEqual([{ href: 'http://web.cz/%E0%A4%A', label: 'web.cz/%E0%A4%A' }]);
  });
});
