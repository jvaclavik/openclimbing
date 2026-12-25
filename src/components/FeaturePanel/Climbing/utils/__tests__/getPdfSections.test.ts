import { Feature } from '../../../../../services/types';
import { getPdfMapFeatures, getPdfSections } from '../getPdfSections';

let lastId = 0;
const make = (
  climbing: string,
  name: string,
  memberFeatures: Feature[] = [],
) => {
  lastId += 1;
  return {
    osmMeta: { type: 'relation', id: lastId },
    tags: { climbing, name },
    memberFeatures,
  } as unknown as Feature;
};
const area = (name: string, members?: Feature[]) => make('area', name, members);
const crag = (name: string, members?: Feature[]) => make('crag', name, members);

const describeSections = (feature: Feature) =>
  getPdfSections(feature).map(({ kind, feature: { tags }, path }) =>
    [kind, ...path.map((parent) => parent.tags.name), tags.name].join(' / '),
  );

describe('getPdfSections', () => {
  it('returns a single crag as is', () => {
    expect(describeSections(crag('A'))).toEqual(['crag / A']);
    expect(getPdfSections(null)).toEqual([]);
  });

  it('includes nested areas, direct crags first', () => {
    const exported = area('Top', [
      area('North', [area('Valley', [crag('N1')]), crag('N2')]),
      crag('Direct'),
      make('route', 'not a section'),
    ]);
    expect(describeSections(exported)).toEqual([
      'crag / Direct',
      'area / North',
      'crag / North / N2',
      'area / North / Valley',
      'crag / North / Valley / N1',
    ]);
  });

  it('prints a feature shared by more areas once, with its members', () => {
    const shared = crag('Shared', [make('route', 'R')]);
    const exported = area('Top', [
      area('North', [shared]),
      { ...shared, memberFeatures: [] },
    ]);
    const sections = getPdfSections(exported);
    expect(sections.map(({ feature }) => feature.tags.name)).toEqual([
      'Shared',
      'North',
    ]);
    expect(sections[0].feature.memberFeatures).toHaveLength(1);
  });

  it('survives areas which contain each other', () => {
    const top = area('Top');
    const north = area('North', [top]);
    top.memberFeatures = [{ ...north, memberFeatures: [] }];
    expect(describeSections(top)).toEqual(['area / North']);
  });
});

describe('getPdfMapFeatures', () => {
  const names = (feature: Feature) =>
    getPdfMapFeatures(getPdfSections(feature)).map(({ tags }) => tags.name);

  it('shows nested crags, but only subareas when there are too many', () => {
    expect(names(area('Top', [area('North', [crag('N1')])]))).toEqual(['N1']);

    const manyCrags = Array.from({ length: 41 }, (_, i) => crag(`N${i}`));
    expect(
      names(area('Top', [area('North', manyCrags), crag('Direct')])),
    ).toEqual(['Direct', 'North']);
  });
});
