import * as maplibregl from 'maplibre-gl';

/** Marks a place on the route line. */
export const createRouteDot = () => {
  const element = document.createElement('div');
  Object.assign(element.style, {
    width: '18px',
    height: '18px',
    boxSizing: 'border-box',
    borderRadius: '50%',
    background: '#fff',
    border: '4px solid #ae2f0c',
    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.4)',
    pointerEvents: 'none', // the map gets the events
  });
  return new maplibregl.Marker({ element });
};
