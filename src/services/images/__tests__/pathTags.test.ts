import {
  parsePathString,
  stringifyPath,
} from '../../../components/FeaturePanel/Climbing/utils/pathUtils';
import { PathPoints } from '../../../components/FeaturePanel/Climbing/types';
import {
  getJoinedPathTag,
  getPathTagsPatch,
  getSplitPathTags,
  splitPathValue,
} from '../pathTags';

const BASE = 'wikimedia_commons:path';

const TYPES = [undefined, 'bolt', 'anchor', 'piton'] as const;
const makePoints = (count: number, dotted = false): PathPoints =>
  Array.from({ length: count }, (_, i) => ({
    x: 0.12345 + i * 0.01,
    y: 0.98765 - i * 0.01,
    units: 'percentage',
    type: TYPES[i % TYPES.length],
    previousLineType: i > 0 && (dotted || i % 5 === 0) ? 'dotted' : 'solid',
  }));

const normalize = (points: PathPoints) =>
  parsePathString(stringifyPath(points));

describe('backward compatibility', () => {
  it('a line that fits into 255 chars stays in the single `…:path` key', () => {
    const value = stringifyPath(makePoints(5));
    expect(getPathTagsPatch({}, BASE, value)).toEqual({ [BASE]: value });
  });

  it('reads an existing single `…:path` tag unchanged', () => {
    const tags = { [BASE]: '0.682,0.823|0.642,0.453B:|0.557,0.177A' };
    expect(getJoinedPathTag(tags, BASE)).toBe(tags[BASE]);
  });
});

describe('long lines', () => {
  it('splits into `…:path`, `…:path#2`, … only between points', () => {
    const points = makePoints(45);
    const patch = getPathTagsPatch({}, BASE, stringifyPath(points));

    const keys = Object.keys(patch);
    expect(keys.length).toBeGreaterThanOrEqual(3);
    expect(keys).toEqual(
      keys.map((_, i) => (i === 0 ? BASE : `${BASE}#${i + 1}`)),
    );

    let pointCount = 0;
    keys.forEach((key) => {
      expect(patch[key].length).toBeLessThanOrEqual(255);
      // every part is a valid path on its own – no coordinate is cut
      const partPoints = parsePathString(patch[key]);
      partPoints.forEach(({ x, y }) => {
        expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      });
      pointCount += partPoints.length;
    });
    expect(pointCount).toBe(45);

    expect(parsePathString(getJoinedPathTag(patch, BASE))).toEqual(
      normalize(points),
    );
  });

  it('keeps dotted lines across the boundary of two parts', () => {
    const points = makePoints(30, true);
    const parts = splitPathValue(stringifyPath(points));
    expect(parts.length).toBeGreaterThan(1);
    expect(parts[0].endsWith(':')).toBe(true);

    const tags = getSplitPathTags(BASE, stringifyPath(points));
    expect(parsePathString(getJoinedPathTag(tags, BASE))).toEqual(
      normalize(points),
    );
  });

  it('works for numbered photos (`wikimedia_commons:2:path#2`)', () => {
    const points = makePoints(30);
    const base = 'wikimedia_commons:2:path';
    const tags = {
      [BASE]: '0.1,0.1|0.2,0.2', // other photo, must not be mixed in
      ...getSplitPathTags(base, stringifyPath(points)),
    };
    expect(tags[`${base}#2`]).toBeDefined();
    expect(parsePathString(getJoinedPathTag(tags, base))).toEqual(
      normalize(points),
    );
    expect(getJoinedPathTag(tags, BASE)).toBe('0.1,0.1|0.2,0.2');
  });
});

describe('deleting points', () => {
  const longTags = getSplitPathTags(BASE, stringifyPath(makePoints(45)));
  const continuationKeys = Object.keys(longTags).slice(1);
  const deleted = Object.fromEntries(continuationKeys.map((key) => [key, '']));

  it('has at least `#2` and `#3` to delete', () => {
    expect(continuationKeys.slice(0, 2)).toEqual([`${BASE}#2`, `${BASE}#3`]);
  });

  it('deletes continuations that are no longer needed', () => {
    const value = stringifyPath(makePoints(20));
    const patch = getPathTagsPatch(longTags, BASE, value);
    expect(patch[`${BASE}#2`]).toBeTruthy();
    continuationKeys.slice(1).forEach((key) => expect(patch[key]).toBe(''));
    expect(parsePathString(getJoinedPathTag(patch, BASE))).toEqual(
      normalize(makePoints(20)),
    );
  });

  it('back to a short line deletes all continuations', () => {
    const value = stringifyPath(makePoints(3));
    expect(getPathTagsPatch(longTags, BASE, value)).toEqual({
      [BASE]: value,
      ...deleted,
    });
  });

  it('deleting the whole line deletes the base key and continuations', () => {
    expect(getPathTagsPatch(longTags, BASE, undefined)).toEqual({
      [BASE]: undefined,
      ...deleted,
    });
  });

  it('does not touch continuation keys that do not exist', () => {
    const patch = getPathTagsPatch({ [BASE]: '0.1,0.1' }, BASE, '0.2,0.2');
    expect(patch).toEqual({ [BASE]: '0.2,0.2' });
  });
});

describe('getJoinedPathTag', () => {
  it('tolerates gaps in numbering', () => {
    const tags = { [BASE]: '0.1,0.1', [`${BASE}#3`]: '0.3,0.3' };
    expect(getJoinedPathTag(tags, BASE)).toBe('0.1,0.1|0.3,0.3');
  });

  it('ignores continuations without the base key', () => {
    expect(
      getJoinedPathTag({ [`${BASE}#2`]: '0.3,0.3' }, BASE),
    ).toBeUndefined();
  });
});
