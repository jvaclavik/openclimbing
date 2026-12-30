import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { GLYPHS, OSMAPP_SOURCES, OSMAPP_SPRITE } from '../consts';
import { overpassLayers } from './layers/overpassLayers';

/** Shaded relief only, so that cliffs and boulders stand out. */
export const mapterhornStyle: StyleSpecification = {
  version: 8,
  sprite: OSMAPP_SPRITE,
  glyphs: GLYPHS,
  sources: {
    ...OSMAPP_SOURCES, // keep default sources for faster switching
    mapterhorn: {
      type: 'raster-dem',
      tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
      encoding: 'terrarium',
      tileSize: 512,
      // Only the most detailed regions get here, the others end sooner (e.g.
      // Czechia at 14). MapLibre then overzooms the last tile available.
      maxzoom: 17,
    },
  },
  layers: [
    {
      id: 'mapterhorn-background',
      type: 'background',
      paint: { 'background-color': '#e4e4e4' },
    },
    {
      id: 'mapterhorn-hillshade',
      type: 'hillshade',
      source: 'mapterhorn',
      paint: {
        'hillshade-method': 'standard',
        'hillshade-exaggeration': 0.6,
        'hillshade-shadow-color': '#1f1f1f',
        'hillshade-highlight-color': '#ffffff',
        'hillshade-accent-color': '#5c5c5c',
      },
    },
    ...overpassLayers,
  ],
};
