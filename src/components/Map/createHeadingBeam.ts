const RADIUS = 64;

const ARROW =
  '<path d="M0 -30 L12 -11 Q0 -17 -12 -11 Z" fill="#1a8fe8" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>';

let lastId = 0;

/**
 * Beam from the user's place in the direction they look, for a plain dot also
 * with an arrow. It points to the north until it is rotated.
 */
export const createHeadingBeam = (
  className: string,
  { scale = 1, hasArrow = true } = {},
) => {
  lastId += 1;
  const id = `heading-beam-${lastId}`;
  const size = 2 * RADIUS * scale;
  const element = document.createElement('div');
  element.className = className;
  element.style.pointerEvents = 'none';
  element.innerHTML = `
    <svg width="${size}" height="${size}" viewBox="-64 -64 128 128" style="display:block">
      <defs>
        <radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="62">
          <stop offset="0.2" stop-color="#1a8fe8" stop-opacity="0.75"/>
          <stop offset="1" stop-color="#1a8fe8" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <path d="M0 0 L-33 -52 A62 62 0 0 1 33 -52 Z" fill="url(#${id})"/>
      ${hasArrow ? ARROW : ''}
    </svg>`;
  return element;
};
