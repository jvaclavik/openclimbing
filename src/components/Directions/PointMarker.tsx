import React from 'react';

/** Primary color of the app; the map markers are rendered without a theme. */
const COLOR = '#ae2f0c';
const FONT = '"Source Sans 3", Helvetica, Arial, sans-serif';
const CHAR_CODE_A = 65;
const LETTERS = 26;

const getLetter = (index: number) =>
  index < LETTERS ? String.fromCharCode(CHAR_CODE_A + index) : '';

type Props = {
  index: number;
  /** a larger pin with a shadow */
  isOnMap?: boolean;
};

/** Point of the route, all of them look the same. */
export const PointMarker = ({ index, isOnMap }: Props) => (
  <svg
    display="block"
    width={isOnMap ? 36 : 24}
    viewBox={isOnMap ? '0 0 32 42' : '0 0 28 28'}
    style={
      isOnMap
        ? { filter: 'drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35))' }
        : undefined
    }
  >
    {isOnMap ? (
      <path
        d="M16 41 C13 34 2 27 2 16 A14 14 0 0 1 30 16 C30 27 19 34 16 41 Z"
        fill={COLOR}
        stroke="#fff"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    ) : (
      <circle cx="14" cy="14" r="14" fill={COLOR} />
    )}
    <text
      transform={isOnMap ? 'translate(16 16)' : 'translate(14 14)'}
      y="5"
      textAnchor="middle"
      fontFamily={FONT}
      fontSize="14"
      fontWeight="800"
      fill="#fff"
    >
      {getLetter(index)}
    </text>
  </svg>
);
