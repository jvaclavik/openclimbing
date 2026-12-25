import { buildGrid, getMissingPieces } from '../tileGrid';

const tile = { z: 5, x: 10, y: 12 };

describe('getMissingPieces', () => {
  it('returns the whole tile once when nothing is loaded', () => {
    expect(getMissingPieces([tile, { ...tile }], [])).toEqual([
      { ...tile, cells: 8 },
    ]);
  });

  it('returns nothing when the tile or its ancestor is loaded', () => {
    expect(getMissingPieces([tile], [tile])).toEqual([]);
    expect(getMissingPieces([tile], [{ z: 3, x: 2, y: 3 }])).toEqual([]);
  });

  it('leaves out loaded children', () => {
    expect(getMissingPieces([tile], [{ z: 6, x: 20, y: 24 }])).toEqual([
      { z: 6, x: 21, y: 24, cells: 4 },
      { z: 6, x: 20, y: 25, cells: 4 },
      { z: 6, x: 21, y: 25, cells: 4 },
    ]);
  });

  it('leaves out loaded grandchildren', () => {
    const pieces = getMissingPieces([tile], [{ z: 7, x: 40, y: 48 }]);
    expect(pieces).toHaveLength(6);
    expect(pieces).not.toContainEqual(
      expect.objectContaining({ z: 7, x: 40, y: 48 }),
    );
  });
});

describe('buildGrid', () => {
  it('is empty without pieces', () => {
    expect(buildGrid([]).features).toEqual([]);
  });

  it('draws the area and 8 + 8 lines of a tile', () => {
    const [area, lines] = buildGrid([{ z: 0, x: 0, y: 0, cells: 8 }]).features;
    expect(area.geometry.coordinates).toHaveLength(1);
    expect(lines.geometry.coordinates).toHaveLength(16);
    expect(lines.geometry.coordinates[0][0]).toEqual([
      -180,
      expect.closeTo(85.0511, 3),
    ]);
  });
});
