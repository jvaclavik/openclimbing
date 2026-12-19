import { allPresets } from '../../../../../../../services/tagging/data';
import {
  getEmptyOptions,
  getRelatedPlaceOptions,
  TranslatedPreset,
} from '../useOptions';

const options = Object.values(allPresets).map((preset) => ({
  ...preset,
  name: preset.presetKey,
})) as TranslatedPreset[];

const getPresetKeys = (osmType: 'node' | 'way') =>
  getEmptyOptions(options, osmType).map(({ presetKey }) => presetKey);

describe('getEmptyOptions', () => {
  it('offers climbing presets, via ferrata and gym for a node', () => {
    expect(getPresetKeys('node')).toEqual([
      'type/site/climbing/area',
      'climbing/crag',
      'climbing/route_bottom',
      'climbing/via_ferrata_start',
      'leisure/sports_centre/climbing',
    ]);
  });

  it('offers climbing presets, via ferrata and gym for a way', () => {
    expect(getPresetKeys('way')).toEqual([
      'climbing/crag',
      'climbing/route',
      'climbing/via_ferrata',
      'leisure/sports_centre/climbing',
    ]);
  });
});

describe('getRelatedPlaceOptions', () => {
  const keys = (osmType: 'node' | 'way') =>
    getRelatedPlaceOptions(options, osmType).map(({ presetKey }) => presetKey);

  it('offers places for a node', () => {
    expect(keys('node')).toEqual([
      'amenity/parking',
      'public_transport/platform/bus_point',
      'amenity/toilets',
      'amenity/drinking_water',
      'tourism/information/board',
      'amenity/shelter',
      'tourism/camp_site',
    ]);
  });

  it('offers a path and areas for a way', () => {
    expect(keys('way')).toEqual(
      expect.arrayContaining(['amenity/parking', 'highway/path']),
    );
    expect(keys('way')).not.toContain('amenity/drinking_water');
  });
});
