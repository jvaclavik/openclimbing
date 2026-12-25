const HEIGHT = 8;
const HALF_WIDTH = 5;
const STROKE = 2;

/**
 * Small arrow next to the user's place in the direction they look, `distance`
 * px from its center. It points to the north until it is rotated.
 */
export const createHeadingArrow = (className: string, distance: number) => {
  const radius = distance + HEIGHT + STROKE;
  const element = document.createElement('div');
  element.className = className;
  element.style.pointerEvents = 'none';
  element.innerHTML = `
    <svg width="${2 * radius}" height="${2 * radius}" viewBox="${-radius} ${-radius} ${2 * radius} ${2 * radius}" style="display:block">
      <path d="M0 ${-distance - HEIGHT} L${HALF_WIDTH} ${-distance} Q0 ${-distance - 2} ${-HALF_WIDTH} ${-distance} Z"
        fill="#1a8fe8" stroke="#fff" stroke-width="${STROKE}" stroke-linejoin="miter" paint-order="stroke"/>
    </svg>`;
  return element;
};
