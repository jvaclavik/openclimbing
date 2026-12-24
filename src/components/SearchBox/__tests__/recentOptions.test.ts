/**
 * @jest-environment jsdom
 */
import { addRecentOption, getRecentOptions } from '../recentOptions';
import { Option } from '../types';

const crag = (osmId: number) =>
  ({
    type: 'climbing',
    climbing: { type: 'crag', osmType: 'relation', osmId },
  }) as Option;

const getIds = () =>
  getRecentOptions().flatMap((option) =>
    option.type === 'climbing' ? [option.climbing.osmId] : [],
  );

describe('recentOptions', () => {
  beforeEach(() => window.localStorage.clear());

  it('returns nothing (not even a header) when there is no history', () => {
    expect(getRecentOptions()).toEqual([]);
  });

  it('puts the latest first, without duplicates, max 5', () => {
    [1, 2, 3, 4, 5, 6, 3].forEach((id) => addRecentOption(crag(id)));
    expect(getRecentOptions()[0]).toEqual({
      type: 'separator',
      separator: { section: 'recent' },
    });
    expect(getIds()).toEqual([3, 6, 5, 4, 2]);
  });

  it('ignores options which are not worth remembering', () => {
    addRecentOption({ type: 'osm', osm: { type: 'node', id: 1 } });
    expect(getRecentOptions()).toEqual([]);
  });

  it('survives corrupted storage', () => {
    window.localStorage.setItem('searchRecentOptions', '{oops');
    expect(getRecentOptions()).toEqual([]);
    addRecentOption(crag(1));
    expect(getIds()).toEqual([1]);
  });
});
