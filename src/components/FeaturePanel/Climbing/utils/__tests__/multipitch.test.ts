import { Feature, FeatureTags } from '../../../../../services/types';
import {
  getGroupStartingAt,
  getMultipitchGroups,
  getMultipitchSummary,
  getPitchCount,
  getListMultipitchGroups,
  getPitchInfoByIndex,
  getPitchNames,
  startsWithTransition,
} from '../multipitch';
import { parseMultipitchName } from '../routeMapDistribution';

const route = (tags: FeatureTags, id = 1): Feature =>
  ({
    type: 'Feature',
    center: [14, 50],
    osmMeta: { type: 'node', id },
    tags: { climbing: 'route_bottom', ...tags },
    properties: { class: 'climbing', subclass: 'climbing' },
  }) as Feature;

const crag = [
  route({ name: 'Single', 'climbing:grade:uiaa': '7' }, 1),
  route(
    {
      name: 'Komín přátelství L2',
      'climbing:grade:uiaa': '6+',
      'climbing:length': '35',
    },
    2,
  ),
  route(
    {
      name: 'Komín přátelství L1',
      'climbing:grade:uiaa': '5',
      'climbing:length': '30 m',
    },
    3,
  ),
  route({ name: 'Lonely L2', 'climbing:grade:uiaa': '4' }, 4),
  route(
    {
      name: 'komín přátelství L3',
      'climbing:grade:uiaa': '5-',
      'climbing:length': '40',
    },
    5,
  ),
];

describe('getPitchCount', () => {
  it('reads climbing:pitches only when it is more than one', () => {
    expect(getPitchCount({ 'climbing:pitches': '4' })).toBe(4);
    expect(getPitchCount({ 'climbing:pitches': '1' })).toBeNull();
    expect(getPitchCount({ 'climbing:pitches': 'yes' })).toBeNull();
    expect(getPitchCount({})).toBeNull();
    expect(getPitchCount(undefined)).toBeNull();
  });
});

describe('getMultipitchGroups', () => {
  it('groups pitches by name and sorts them by pitch number', () => {
    const groups = getMultipitchGroups(crag);
    expect(groups).toHaveLength(1);
    expect(groups[0].name).toBe('Komín přátelství');
    expect(groups[0].pitches.map(({ pitch, index }) => [pitch, index])).toEqual(
      [
        [1, 2],
        [2, 1],
        [3, 4],
      ],
    );
  });

  it('ignores a lone pitch without siblings', () => {
    const groups = getMultipitchGroups(crag);
    expect(groups.some((group) => group.key === 'lonely')).toBe(false);
  });

  it('finds the group by the first listed pitch', () => {
    const groups = getMultipitchGroups(crag);
    expect(getGroupStartingAt(groups, 1)?.name).toBe('Komín přátelství');
    expect(getGroupStartingAt(groups, 2)).toBeUndefined();
  });
});

describe('getMultipitchSummary', () => {
  it('sums lengths and picks the hardest pitch', () => {
    const [group] = getMultipitchGroups(crag);
    expect(getMultipitchSummary(group.pitches)).toEqual({
      pitchCount: 3,
      lengthM: 105,
      hardest: { gradeSystem: 'uiaa', grade: '6+' },
    });
  });

  it('has no total length when a pitch has none', () => {
    const [group] = getMultipitchGroups([
      route({ name: 'A L1', 'climbing:length': '20' }, 1),
      route({ name: 'A L2' }, 2),
    ]);
    expect(getMultipitchSummary(group.pitches).lengthM).toBeNull();
  });

  it('has no length when no pitch has one', () => {
    const [group] = getMultipitchGroups([
      route({ name: 'A L1' }, 1),
      route({ name: 'A L2' }, 2),
    ]);
    expect(getMultipitchSummary(group.pitches)).toEqual({
      pitchCount: 2,
      lengthM: null,
      hardest: undefined,
    });
  });
});

describe('startsWithTransition', () => {
  it('detects a dotted first segment', () => {
    expect(
      startsWithTransition({
        wikimedia_commons: 'File:Wall.jpg',
        'wikimedia_commons:path': '0.1,0.9:|0.2,0.88|0.25,0.7',
      }),
    ).toBe(true);
  });

  it('ignores solid lines and dotted segments later on', () => {
    expect(
      startsWithTransition({
        'wikimedia_commons:path': '0.1,0.9|0.2,0.88:|0.25,0.7',
      }),
    ).toBe(false);
    expect(startsWithTransition({})).toBe(false);
  });
});

describe('getPitchInfoByIndex', () => {
  it('marks pitches that have a following pitch', () => {
    const info = getPitchInfoByIndex(crag);
    expect(info[0]).toBeUndefined();
    expect(info[2]).toMatchObject({ pitch: 1, pitchCount: 3, hasNext: true });
    expect(info[1]).toMatchObject({ pitch: 2, pitchCount: 3, hasNext: true });
    expect(info[4]).toMatchObject({ pitch: 3, pitchCount: 3, hasNext: false });
    expect(info[3]).toBeUndefined();
  });
});

describe('getListMultipitchGroups', () => {
  it('keeps only groups whose pitches follow each other in the list', () => {
    const list = [
      route({ name: 'A L1' }, 1),
      route({ name: 'B' }, 2),
      route({ name: 'C L1' }, 3),
      route({ name: 'A L2' }, 4),
      route({ name: 'C L2' }, 5),
      route({ name: 'D L1' }, 6),
      route({ name: 'D L2' }, 7),
    ];
    // A is split by B and C, C by A – only D is one block
    expect(getListMultipitchGroups(list).map(({ name }) => name)).toEqual([
      'D',
    ]);
  });

  it('marks the last row of a group in list order', () => {
    const list = [route({ name: 'D L1' }, 1), route({ name: 'D L2' }, 2)];
    const info = getPitchInfoByIndex(list, getListMultipitchGroups(list));
    expect(info.map((pitch) => pitch?.lastInList)).toEqual([false, true]);
  });
});

describe('getPitchNames', () => {
  it('names pitches L1…LN and they parse back as one group', () => {
    const names = getPitchNames('  Komín  přátelství ', 3);
    expect(names).toEqual([
      'Komín přátelství L1',
      'Komín přátelství L2',
      'Komín přátelství L3',
    ]);
    expect(names.map(parseMultipitchName)).toEqual([
      { base: 'Komín přátelství', pitch: 1 },
      { base: 'Komín přátelství', pitch: 2 },
      { base: 'Komín přátelství', pitch: 3 },
    ]);
    expect(
      getMultipitchGroups(names.map((name, i) => route({ name }, i))),
    ).toHaveLength(1);
  });

  it('returns nothing for a blank name or an invalid count', () => {
    expect(getPitchNames(' ', 3)).toEqual([]);
    expect(getPitchNames('X', 1)).toEqual([]);
    expect(getPitchNames('X', 2.5)).toEqual([]);
    expect(getPitchNames('X', 31)).toEqual([]);
    expect(getPitchNames('X', Number.NaN)).toEqual([]);
  });
});
