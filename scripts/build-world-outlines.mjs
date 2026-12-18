// Builds public/data/world-outlines.json – a small, low-detail world map of
// country borders and coastlines that the map shows before the basemap tiles
// load (see src/components/Map/styles/layers/worldOutlinesLayer.ts).
//
// Sources: Natural Earth (public domain)
// https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_boundary_lines_land.geojson
// https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_coastline.geojson
//
// Usage: node scripts/build-world-outlines.mjs <boundary_lines_land.geojson> <coastline.geojson>
import fs from 'fs';

const OUTPUT = 'public/data/world-outlines.json';

// Coastlines are much longer than borders, so they are simplified harder.
const OPTIONS = {
  border: { decimals: 3, tolerance: 0.005, minSize: 0, maxLat: 90 },
  coast: { decimals: 2, tolerance: 0.02, minSize: 0.1, maxLat: 75 },
};

const segmentDistance2 = ([px, py], [ax, ay], [bx, by]) => {
  const dx = bx - ax;
  const dy = by - ay;
  const length2 = dx * dx + dy * dy;
  const t = length2
    ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length2))
    : 0;
  const x = ax + t * dx - px;
  const y = ay + t * dy - py;
  return x * x + y * y;
};

// Douglas-Peucker
const simplify = (points, tolerance) => {
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let max = 0;
    let index = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segmentDistance2(points[i], points[a], points[b]);
      if (d > max) {
        max = d;
        index = i;
      }
    }
    if (max > tolerance ** 2) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
};

const getSize = (line) => {
  const xs = line.map(([x]) => x);
  const ys = line.map(([, y]) => y);
  return Math.max(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  );
};

const buildFeature = (inputPath, kind) => {
  const { decimals, tolerance, minSize, maxLat } = OPTIONS[kind];
  const factor = 10 ** decimals;
  const round = (n) => Math.round(n * factor) / factor;

  const input = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  const lines = [];
  for (const { geometry } of input.features) {
    const parts =
      geometry.type === 'LineString'
        ? [geometry.coordinates]
        : geometry.coordinates;
    for (const part of parts) {
      const line = [];
      for (const [x, y] of simplify(part, tolerance)) {
        const last = line.at(-1);
        const point = [round(x), round(y)];
        if (!last || last[0] !== point[0] || last[1] !== point[1]) {
          line.push(point);
        }
      }
      const isTooSmall = getSize(line) < minSize; // tiny islands
      const isTooFar = Math.min(...line.map(([, y]) => y)) > maxLat; // arctic
      if (line.length > 1 && !isTooSmall && !isTooFar) {
        lines.push(line);
      }
    }
  }

  return {
    type: 'Feature',
    properties: { kind },
    geometry: { type: 'MultiLineString', coordinates: lines },
  };
};

const [bordersPath, coastPath] = process.argv.slice(2);
const output = {
  type: 'FeatureCollection',
  features: [
    buildFeature(bordersPath, 'border'),
    buildFeature(coastPath, 'coast'),
  ],
};
fs.writeFileSync(OUTPUT, JSON.stringify(output));
