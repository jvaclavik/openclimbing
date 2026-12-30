import { allPresets } from '../../../../../../services/tagging/data';
import { Preset } from '../../../../../../services/tagging/types/Presets';
import { TagsEntries } from '../../../context/types';

// `sport=climbing;hiking` already says `sport=climbing`, and the wildcard `*`
// is fulfilled by any value.
const isFulfilledBy = (existing: string | undefined, value: string) =>
  !!existing && (value === '*' || existing.split(';').includes(value));

// Replaces the tags of the old preset with the ones of the new preset and
// keeps everything else (name, description, …).
export const switchPresetTags = (
  entries: TagsEntries,
  oldPresetKey: string,
  newPreset: Preset | undefined,
): TagsEntries => {
  const oldPreset = allPresets[oldPresetKey];
  const toRemove = oldPreset ? (oldPreset.addTags ?? oldPreset.tags ?? {}) : {};

  const toAdd = newPreset
    ? Object.entries(newPreset.addTags ?? newPreset.tags ?? {})
    : [];

  const kept = entries.filter(
    ([key, value]) => !(toRemove[key] && toRemove[key] === value),
  );
  const keptTags = Object.fromEntries(kept);
  const added = toAdd.map(([key, value]): [string, string] => [
    key,
    isFulfilledBy(keptTags[key], value) ? keptTags[key] : value,
  ]);
  const addedKeys = new Set(added.map(([key]) => key));

  return [...added, ...kept.filter(([key]) => !addedKeys.has(key))];
};
