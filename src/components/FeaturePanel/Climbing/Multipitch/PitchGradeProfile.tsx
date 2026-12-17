import React from 'react';
import styled from '@emotion/styled';
import { Tooltip, useTheme } from '@mui/material';
import { t } from '../../../../services/intl';
import {
  getDifficulty,
  getDifficultyColor,
} from '../../../../services/tagging/climbing/routeGrade';
import { getGradeProfile, MultipitchPitch } from '../utils/multipitch';

const Bars = styled.span<{ $height: number }>`
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: ${({ $height }) => $height}px;
  vertical-align: middle;
`;

const Bar = styled.span`
  display: block;
  width: 6px;
  border-radius: 2px 2px 0 0;
  transition: opacity 0.1s;
`;

type Props = {
  pitches: MultipitchPitch[];
  height?: number;
  highlightedPitch?: number;
};

/** One bar per pitch, height and colour by grade – the shape of the route. */
export const PitchGradeProfile = ({
  pitches,
  height = 20,
  highlightedPitch,
}: Props) => {
  const theme = useTheme();
  const profile = getGradeProfile(pitches);

  return (
    <Tooltip title={t('multipitch.grade_profile')} arrow>
      <Bars $height={height} aria-label={t('multipitch.grade_profile')}>
        {pitches.map(({ feature, pitch, index }, position) => {
          const relative = profile[position];
          const difficulty = getDifficulty(feature.tags);
          const color =
            relative === null
              ? theme.palette.action.disabled
              : getDifficultyColor(difficulty, theme.palette.mode);
          const isDimmed =
            highlightedPitch !== undefined && highlightedPitch !== pitch;

          return (
            <Bar
              key={`${pitch}-${index}`}
              title={`L${pitch}${difficulty ? ` ${difficulty.grade}` : ''}`}
              style={{
                height: Math.max(3, Math.round((relative ?? 0.15) * height)),
                backgroundColor: color,
                opacity: isDimmed ? 0.35 : 1,
              }}
            />
          );
        })}
      </Bars>
    </Tooltip>
  );
};
