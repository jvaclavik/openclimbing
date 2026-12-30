import { allPresets } from '../../../../../../../services/tagging/data';
import { findPreset } from '../../../../../../../services/tagging/presets';
import { TagsEntries } from '../../../../context/types';
import { switchPresetTags } from '../switchPreset';

const switchTo = (entries: TagsEntries, newPresetKey: string) => {
  const { presetKey } = findPreset('node', Object.fromEntries(entries));
  return switchPresetTags(entries, presetKey, allPresets[newPresetKey]);
};

describe('switchPresetTags', () => {
  it('does not duplicate a tag the item already has (#218)', () => {
    expect(
      switchTo(
        [
          ['sport', 'climbing'],
          ['name', 'Rock'],
        ],
        'climbing/crag',
      ),
    ).toEqual([
      ['sport', 'climbing'],
      ['climbing', 'crag'],
      ['name', 'Rock'],
    ]);
  });

  it('overwrites a different value of the same key', () => {
    expect(switchTo([['climbing', 'unknown']], 'climbing/crag')).toEqual([
      ['sport', 'climbing'],
      ['climbing', 'crag'],
    ]);
  });

  it('keeps a value list which already contains the new value', () => {
    expect(switchTo([['sport', 'climbing;hiking']], 'climbing/crag')).toEqual([
      ['sport', 'climbing;hiking'],
      ['climbing', 'crag'],
    ]);
  });

  it('replaces the tags of the old preset', () => {
    expect(
      switchTo(
        [
          ['amenity', 'parking'],
          ['name', 'Rock'],
        ],
        'climbing/crag',
      ),
    ).toEqual([
      ['sport', 'climbing'],
      ['climbing', 'crag'],
      ['name', 'Rock'],
    ]);
  });
});
