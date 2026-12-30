import { getSortedSections } from '../separators';
import { ClimbingOption, Option } from '../types';

const climbing = (type: string, name: string, routeCount?: number) =>
  ({
    type: 'climbing',
    climbing: { type, name, routeCount },
  }) as ClimbingOption;
const preset = (key: string) =>
  ({ type: 'preset', preset: { presetForSearch: { key } } }) as Option;
const place = { type: 'geocoder', geocoder: {} } as Option;

const toLabel = (option: Option) => {
  if (option.type === 'separator') return `# ${option.separator.section}`;
  if (option.type === 'climbing') return option.climbing.name;
  if (option.type === 'preset') return option.preset.presetForSearch.key;
  return option.type;
};

describe('getSortedSections', () => {
  it('sorts sections and keeps the order inside of them', () => {
    const options = getSortedSections({
      climbingOptions: [
        climbing('gym', 'gym'),
        climbing('crag', 'crag1'),
        climbing('ferrata', 'ferrata'),
        climbing('area', 'area'),
        climbing('crag', 'crag2'),
        climbing('route_top', 'route1'),
        climbing('route', 'route2'),
      ],
      firstTwoPresets: [preset('preset1')],
      geocoderOptions: [place],
      restPresets: [preset('preset2')],
    });

    expect(options.map(toLabel)).toEqual([
      '# climbing-area',
      'area',
      '# climbing-crag',
      'crag1',
      'crag2',
      '# climbing-route',
      'route1',
      'route2',
      '# climbing-ferrata',
      'ferrata',
      '# climbing-gym',
      'gym',
      '# preset',
      'preset1',
      '# geocoder',
      'geocoder',
      '# preset-rest',
      'preset2',
    ]);
  });

  it('sorts areas and crags by route count, ties stay by distance', () => {
    const options = getSortedSections({
      climbingOptions: [
        climbing('crag', 'crag unknown'),
        climbing('area', 'area 5', 5),
        climbing('crag', 'crag 3 near', 3),
        climbing('area', 'area 200', 200),
        climbing('crag', 'crag 3 far', 3),
        climbing('crag', 'crag 20', 20),
      ],
      firstTwoPresets: [],
      geocoderOptions: [],
      restPresets: [],
    });

    expect(options.map(toLabel)).toEqual([
      '# climbing-area',
      'area 200',
      'area 5',
      '# climbing-crag',
      'crag 20',
      'crag 3 near',
      'crag 3 far',
      'crag unknown',
    ]);
  });

  it('omits headers of empty sections', () => {
    const options = getSortedSections({
      climbingOptions: [],
      firstTwoPresets: [],
      geocoderOptions: [place],
      restPresets: [],
    });
    expect(options.map(toLabel)).toEqual(['# geocoder', 'geocoder']);
  });
});
