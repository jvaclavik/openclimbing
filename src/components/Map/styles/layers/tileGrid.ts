export type TileId = { z: number; x: number; y: number };
type Position = [number, number];

/** Grid squares along one tile side – ~64–128 px on screen, like Google Maps. */
const CELLS_PER_TILE = 8;
/** How deep to look for loaded child tiles (kept on screen after zoom out). */
const MAX_CHILD_DEPTH = 3;

const toKey = ({ z, x, y }: TileId) => `${z}/${x}/${y}`;

const hasLoadedAncestor = ({ z, x, y }: TileId, loaded: Set<string>) => {
  for (let up = 0; up <= z; up++) {
    if (loaded.has(toKey({ z: z - up, x: x >> up, y: y >> up }))) return true;
  }
  return false;
};

const getChildren = ({ z, x, y }: TileId): TileId[] =>
  [0, 1, 2, 3].map((i) => ({
    z: z + 1,
    x: 2 * x + (i % 2),
    y: 2 * y + (i >> 1),
  }));

type Piece = TileId & { cells: number };

const subtractLoaded = (
  tile: TileId,
  loaded: Set<string>,
  depth: number,
): Piece[] => {
  if (loaded.has(toKey(tile))) return [];

  const whole = [{ ...tile, cells: CELLS_PER_TILE >> depth }];
  if (depth === MAX_CHILD_DEPTH) return whole;

  const pieces = getChildren(tile).flatMap((child) =>
    subtractLoaded(child, loaded, depth + 1),
  );
  // nothing loaded inside → keep one big piece instead of its 64 parts
  const isUntouched =
    pieces.length === 4 && pieces.every((piece) => piece.z === tile.z + 1);
  return isUntouched ? whole : pieces;
};

/** Parts of the visible tiles which no loaded tile covers. */
export const getMissingPieces = (visible: TileId[], loaded: TileId[]) => {
  const loadedKeys = new Set(loaded.map(toKey));
  // the same tile may be visible in several world copies
  const unique = new Map(visible.map((tile) => [toKey(tile), tile]));

  return [...unique.values()]
    .filter((tile) => !hasLoadedAncestor(tile, loadedKeys))
    .flatMap(({ z, x, y }) => subtractLoaded({ z, x, y }, loadedKeys, 0));
};

const toLonLat = (z: number, x: number, y: number): Position => {
  const n = Math.PI * (1 - (2 * y) / 2 ** z);
  return [(x / 2 ** z) * 360 - 180, (Math.atan(Math.sinh(n)) * 180) / Math.PI];
};

// Only the top and left edges – the others belong to the neighbours, drawing
// them twice would make them darker.
const getLines = ({ z, x, y, cells }: Piece): Position[][] =>
  Array.from({ length: cells }, (_, i) => i / cells).flatMap((step) => [
    [toLonLat(z, x + step, y), toLonLat(z, x + step, y + 1)],
    [toLonLat(z, x, y + step), toLonLat(z, x + 1, y + step)],
  ]);

const getArea = ({ z, x, y }: Piece): Position[][] => [
  [
    toLonLat(z, x, y),
    toLonLat(z, x, y + 1),
    toLonLat(z, x + 1, y + 1),
    toLonLat(z, x + 1, y),
    toLonLat(z, x, y),
  ],
];

export const buildGrid = (pieces: Piece[]) => ({
  type: 'FeatureCollection' as const,
  features: pieces.length
    ? [
        {
          type: 'Feature' as const,
          properties: {},
          geometry: {
            type: 'MultiPolygon' as const,
            coordinates: pieces.map(getArea),
          },
        },
        {
          type: 'Feature' as const,
          properties: {},
          geometry: {
            type: 'MultiLineString' as const,
            coordinates: pieces.flatMap(getLines),
          },
        },
      ]
    : [],
});
