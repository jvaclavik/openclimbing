import React from 'react';
import { useClimbingContext } from '../contexts/ClimbingContext';
import { useConfig } from '../config';
import { PitchInfo } from '../utils/multipitch';

type Props = {
  routeIndex: number;
  info: PitchInfo;
};

/**
 * For a pitch of a multi-pitch route ("<name> L2"): a belay ring at the end of
 * its line when another pitch follows, and a small "L2" label next to the
 * middle of the line. Purely decorative – it never catches pointer events.
 */
export const PitchMarks = ({ routeIndex, info }: Props) => {
  const { getPathForRoute, getPixelPosition, routes, photoZoom, isEditMode } =
    useClimbingContext();
  const config = useConfig();

  const route = routes[routeIndex];
  const path = route ? getPathForRoute(route) : undefined;
  if (isEditMode || !path || path.length < 2) return null;

  const scale = photoZoom.scale;
  const end = getPixelPosition({
    ...path[path.length - 1],
    units: 'percentage',
  });
  const midIndex = Math.floor((path.length - 1) / 2);
  const a = getPixelPosition({ ...path[midIndex], units: 'percentage' });
  const b = getPixelPosition({ ...path[midIndex + 1], units: 'percentage' });
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };

  return (
    <g pointerEvents="none">
      {info.hasNext && (
        <>
          <circle
            cx={end.x}
            cy={end.y}
            r={7 / scale}
            fill={config.pathStrokeColor}
            stroke={config.pathBorderColor}
            strokeWidth={2.5 / scale}
          />
          <circle
            cx={end.x}
            cy={end.y}
            r={2.5 / scale}
            fill={config.pathBorderColor}
          />
        </>
      )}
      <text
        x={mid.x + 9 / scale}
        y={mid.y}
        fontSize={11 / scale}
        fontWeight={700}
        fontFamily="Roboto, sans-serif"
        dominantBaseline="middle"
        fill={config.pathStrokeColor}
        stroke={config.pathBorderColor}
        strokeWidth={3 / scale}
        paintOrder="stroke"
        style={{ userSelect: 'none' }}
      >
        L{info.pitch}
      </text>
    </g>
  );
};
