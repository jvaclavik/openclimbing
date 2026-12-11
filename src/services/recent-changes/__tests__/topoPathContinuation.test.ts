import { getChangePhotos } from '../classifyChange';
import { validateTags } from '../validateTags';

const topoProblems = (tags: Record<string, string>) =>
  validateTags(tags, 'node').filter(({ id }) => id.includes('topo_path'));

describe('`…:path#N` continuations', () => {
  const tags = {
    climbing: 'route',
    wikimedia_commons: 'File:A.jpg',
    'wikimedia_commons:path': '0.1,0.2|0.3,0.4B:',
    'wikimedia_commons:path#2': '0.5,0.6|0.7,0.8A',
  };

  it('are valid', () => {
    expect(topoProblems(tags)).toEqual([]);
  });

  it('are reported when broken or without the base `…:path`', () => {
    expect(
      topoProblems({
        ...tags,
        'wikimedia_commons:path#3': '0.5,',
        'wikimedia_commons:2': 'File:B.jpg',
        'wikimedia_commons:2:path#2': '0.1,0.1',
      }).map(({ id, key }) => [id, key]),
    ).toEqual([
      ['invalid_topo_path', 'wikimedia_commons:path#3'],
      ['invalid_topo_path', 'wikimedia_commons:2:path#2'],
    ]);
  });

  it('are joined into the photo of a recent change', () => {
    expect(getChangePhotos(tags)).toEqual([
      { file: 'File:A.jpg', path: '0.1,0.2|0.3,0.4B:|0.5,0.6|0.7,0.8A' },
    ]);
  });
});
