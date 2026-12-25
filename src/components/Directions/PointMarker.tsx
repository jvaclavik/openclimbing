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
  isDestination: boolean;
  /** larger, with a shadow, and the destination as a pin */
  isOnMap?: boolean;
};

/** Point of the route, the same in the list and in the map. */
export const PointMarker = ({ index, isDestination, isOnMap }: Props) => {
  const isPin = isDestination && isOnMap;
  const width = isPin ? 36 : isOnMap ? 30 : 24;
  const center = isPin ? 'translate(16 16)' : 'translate(14 14)';

  return (
    <svg
      display="block"
      width={width}
      viewBox={isPin ? '0 0 32 42' : '0 0 28 28'}
      style={
        isOnMap
          ? { filter: 'drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35))' }
          : undefined
      }
    >
      {isPin ? (
        <path
          d="M16 41 C13 34 2 27 2 16 A14 14 0 0 1 30 16 C30 27 19 34 16 41 Z"
          fill={COLOR}
          stroke="#fff"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ) : (
        <circle
          cx="14"
          cy="14"
          r="12.5"
          fill={isDestination ? COLOR : '#fff'}
          stroke={COLOR}
          strokeWidth="3"
        />
      )}
      <text
        transform={center}
        y="5"
        textAnchor="middle"
        fontFamily={FONT}
        fontSize="14"
        fontWeight="800"
        fill={isDestination ? '#fff' : COLOR}
      >
        {getLetter(index)}
      </text>
    </svg>
  );
};
