import { getTagProblems } from '../useTagProblems';

const item = (tags: Record<string, string>, shortId = 'n1') => ({
  shortId,
  tagsEntries: Object.entries(tags),
  toBeDeleted: false,
});

const route = {
  climbing: 'route',
  name: 'Route',
  'climbing:grade:uiaa': '6+',
};

describe('getTagProblems', () => {
  it('accepts a valid route', () => {
    expect(getTagProblems([item(route)])).toEqual([]);
  });

  it('reports the same problems as recent changes, errors first', () => {
    const problems = getTagProblems([
      item({ climbing: 'route', 'climbing:length': 'abc' }),
    ]);
    expect(problems.map(({ id, key }) => [id, key])).toEqual([
      ['invalid_value', 'climbing:length'],
      ['missing_name', 'name'],
      ['route_missing_grade', undefined],
    ]);
  });

  it('ignores empty tags, which are not saved', () => {
    expect(getTagProblems([item({ ...route, 'climbing:bolts': '' })])).toEqual(
      [],
    );
  });

  it('ignores deleted items', () => {
    const deleted = { ...item({ climbing: 'nonsense' }), toBeDeleted: true };
    expect(getTagProblems([deleted])).toEqual([]);
  });

  it('uses the type of the element', () => {
    const area = { climbing: 'area', name: 'Area' };
    expect(getTagProblems([item(area, 'r-1')])).toEqual([]);
    expect(getTagProblems([item(area, 'n-1')])).toMatchObject([
      { id: 'area_not_relation' },
    ]);
  });

  it('lists a problem shared by more selected items once', () => {
    const problems = getTagProblems([
      item({ ...route, 'climbing:length': 'abc' }, 'n1'),
      item({ ...route, 'climbing:length': 'xyz' }, 'n2'),
    ]);
    expect(problems).toHaveLength(1);
  });
});
