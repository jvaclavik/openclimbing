import React, { useState } from 'react';
import styled from '@emotion/styled';
import { Stack, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { t, tPlural } from '../../../../services/intl';
import { ConvertedRouteDifficultyBadge } from '../ConvertedRouteDifficultyBadge';
import {
  getMultipitchSummary,
  MultipitchGroup,
  MultipitchPitch,
} from '../utils/multipitch';
import { PitchGradeProfile } from './PitchGradeProfile';
import { MultipitchTimeline } from './MultipitchTimeline';
import { TickMultipitchButton } from './TickMultipitchButton';

const Meta = styled.span`
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 0.85em;
  white-space: nowrap;
`;

type SummaryProps = {
  name: string;
  pitches: MultipitchPitch[];
  highlightedPitch?: number;
};

/** "Komín přátelství · 4 pitches · 140 m  [6+]  ▂▇▂▁" */
export const MultipitchSummaryLine = ({
  name,
  pitches,
  highlightedPitch,
}: SummaryProps) => {
  const { pitchCount, lengthM, hardest } = getMultipitchSummary(pitches);

  return (
    <Stack
      direction="row"
      sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}
    >
      <Typography variant="inherit" component="span" sx={{ fontWeight: 700 }}>
        {name}
      </Typography>
      <Meta>
        {tPlural('climbing_badges.pitches', pitchCount)}
        {lengthM !== null ? ` · ${lengthM} m` : ''}
      </Meta>
      {hardest && (
        <ConvertedRouteDifficultyBadge routeDifficulties={[hardest]} />
      )}
      <PitchGradeProfile
        pitches={pitches}
        highlightedPitch={highlightedPitch}
      />
    </Stack>
  );
};

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  cursor: pointer;
  border-top: dotted 1px ${({ theme }) => theme.palette.divider};
  background-color: ${({ theme }) => theme.palette.action.hover};

  &:hover {
    background-color: ${({ theme }) => theme.palette.action.selected};
  }
`;

const Body = styled.div`
  padding: 4px 8px 8px;
  background-color: ${({ theme }) => theme.palette.action.hover};
`;

type Props = {
  group: MultipitchGroup;
  onPitchClick?: (pitch: MultipitchPitch) => void;
};

/**
 * Shown in a crag's route list above the first pitch of a multi-pitch route.
 * The pitch rows themselves stay in the list unchanged, so selecting routes,
 * photo highlighting and keyboard navigation keep working as before.
 */
export const MultipitchGroupHeader = ({ group, onPitchClick }: Props) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <Header
        role="button"
        aria-expanded={expanded}
        title={
          expanded ? t('multipitch.hide_pitches') : t('multipitch.show_pitches')
        }
        onClick={(e) => {
          e.stopPropagation();
          setExpanded((value) => !value);
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <MultipitchSummaryLine name={group.name} pitches={group.pitches} />
        </div>
        <ExpandMoreIcon
          fontSize="small"
          sx={{
            transform: expanded ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s',
          }}
        />
      </Header>
      {expanded && (
        <Body>
          <MultipitchTimeline
            pitches={group.pitches}
            onPitchClick={onPitchClick}
          />
          <TickMultipitchButton name={group.name} pitches={group.pitches} />
        </Body>
      )}
    </div>
  );
};
