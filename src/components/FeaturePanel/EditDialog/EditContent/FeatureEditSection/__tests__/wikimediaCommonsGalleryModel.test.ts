import { FeatureTags } from '../../../../../../services/types';
import {
  getJoinedPathTag,
  getSplitPathTags,
} from '../../../../../../services/images/pathTags';
import {
  applyWikimediaPhotoSlots,
  slotsFromFileKeysOrder,
} from '../wikimediaCommonsGalleryModel';

const longPath = Array.from(
  { length: 40 },
  (_, i) => `0.${100 + i},0.${500 + i}B`,
).join('|');

const apply = (tags: FeatureTags, fileKeysOrder: string[]) => {
  let result: FeatureTags = {};
  applyWikimediaPhotoSlots(
    (update) => {
      result = Object.fromEntries(update(Object.entries(tags)));
    },
    slotsFromFileKeysOrder(tags, fileKeysOrder),
  );
  return result;
};

describe('applyWikimediaPhotoSlots', () => {
  const tags: FeatureTags = {
    climbing: 'route',
    wikimedia_commons: 'File:A.jpg',
    ...getSplitPathTags('wikimedia_commons:path', longPath),
    'wikimedia_commons:2': 'File:B.jpg',
    'wikimedia_commons:2:path': '0.1,0.2|0.3,0.4',
  };

  it('moves `#N` continuations together with their photo', () => {
    expect(tags['wikimedia_commons:path#2']).toBeDefined();

    const swapped = apply(tags, ['wikimedia_commons:2', 'wikimedia_commons']);

    expect(swapped.wikimedia_commons).toBe('File:B.jpg');
    expect(swapped['wikimedia_commons:path']).toBe('0.1,0.2|0.3,0.4');
    expect(swapped['wikimedia_commons:path#2']).toBeUndefined();

    expect(swapped['wikimedia_commons:2']).toBe('File:A.jpg');
    expect(swapped['wikimedia_commons:2:path#2']).toBeDefined();
    expect(getJoinedPathTag(swapped, 'wikimedia_commons:2:path')).toBe(
      longPath,
    );
    expect(swapped.climbing).toBe('route');
  });

  it('removing a photo removes its continuations as well', () => {
    const removed = apply(tags, ['wikimedia_commons:2']);
    expect(removed).toEqual({
      climbing: 'route',
      wikimedia_commons: 'File:B.jpg',
      'wikimedia_commons:path': '0.1,0.2|0.3,0.4',
    });
  });
});
