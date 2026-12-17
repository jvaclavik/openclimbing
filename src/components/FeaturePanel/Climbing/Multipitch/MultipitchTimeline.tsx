import React, { useState } from 'react';
import styled from '@emotion/styled';
import { Button, Stack, useTheme } from '@mui/material';
import { t } from '../../../../services/intl';
import { getShortId } from '../../../../services/helpers';
import {
  getDifficulties,
  getDifficulty,
  getDifficultyColor,
} from '../../../../services/tagging/climbing/routeGrade';
import { getDescription } from '../../../../helpers/featureLabel';
import { ConvertedRouteDifficultyBadge } from '../ConvertedRouteDifficultyBadge';
import { BoltCount } from '../BoltCount';
import { formatClimbingLength } from '../utils/formatClimbingLength';
import { MultipitchPitch, startsWithTransition } from '../utils/multipitch';

const RAIL_WIDTH = 30;
const LONG_DESCRIPTION = 110;

const Timeline = styled.div`
  display: flex;
  flex-direction: column;
`;

const Step = styled.div<{ $highlighted?: boolean; $clickable?: boolean }>`
  display: flex;
  gap: 10px;
  padding: 2px 6px;
  border-radius: 8px;
  cursor: ${({ $clickable }) => ($clickable ? 'pointer' : 'default')};
  background-color: ${({ $highlighted, theme }) =>
    $highlighted ? theme.palette.action.selected : 'transparent'};

  &:hover {
    background-color: ${({ $clickable, $highlighted, theme }) =>
      $highlighted
        ? theme.palette.action.selected
        : $clickable
          ? theme.palette.action.hover
          : 'transparent'};
  }
`;

const Rail = styled.div`
  width: ${RAIL_WIDTH}px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const RailLine = styled.div<{ $dotted?: boolean }>`
  flex: 1;
  min-height: 6px;
  border-left: 2px ${({ $dotted }) => ($dotted ? 'dotted' : 'solid')}
    ${({ theme }) => theme.palette.divider};
`;

const PitchBadge = styled.div<{ $color: string }>`
  min-width: 26px;
  height: 20px;
  margin-top: 4px;
  border-radius: 10px;
  padding: 0 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  background-color: ${({ $color }) => $color};
  color: ${({ theme, $color }) => theme.palette.getContrastText($color)};
`;

const BelayRing = styled.div`
  width: 10px;
  height: 10px;
  margin: 3px 0;
  border-radius: 50%;
  border: 2px solid ${({ theme }) => theme.palette.text.secondary};
  background-color: ${({ theme }) => theme.palette.background.paper};
`;

const ConnectorText = styled.div`
  font-size: 11px;
  color: ${({ theme }) => theme.palette.text.secondary};
  align-self: center;
`;

const Meta = styled.span`
  font-size: 13px;
  color: ${({ theme }) => theme.palette.text.secondary};
  white-space: nowrap;
`;

const Description = styled.div<{ $expanded: boolean }>`
  font-size: 13px;
  line-height: 1.4;
  color: ${({ theme }) => theme.palette.text.secondary};
  white-space: pre-line;
  ${({ $expanded }) =>
    $expanded
      ? ''
      : `
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  `}
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
  padding: 4px 0 6px;
`;

const PitchDescription = ({ text }: { text: string }) => {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > LONG_DESCRIPTION;

  return (
    <>
      <Description $expanded={expanded || !isLong}>{text}</Description>
      {isLong && (
        <Button
          size="small"
          variant="text"
          sx={{ p: 0, minWidth: 0, textTransform: 'none', fontSize: 12 }}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((value) => !value);
          }}
        >
          {expanded ? t('show_less') : t('show_more')}
        </Button>
      )}
    </>
  );
};

const Connector = ({ dotted, label }: { dotted?: boolean; label: string }) => (
  <Step>
    <Rail>{dotted ? <RailLine $dotted /> : <BelayRing />}</Rail>
    <ConnectorText>
      {dotted ? '┆ ' : ''}
      {label}
    </ConnectorText>
  </Step>
);

type PitchRowProps = {
  pitch: MultipitchPitch;
  isLast: boolean;
  highlighted: boolean;
  onClick?: () => void;
};

const PitchRow = ({ pitch, isLast, highlighted, onClick }: PitchRowProps) => {
  const theme = useTheme();
  const { feature } = pitch;
  const color = getDifficultyColor(
    getDifficulty(feature.tags),
    theme.palette.mode,
  );
  const length = formatClimbingLength(feature.tags?.['climbing:length']);
  const description = getDescription(feature);
  const hasGrade = getDifficulties(feature.tags).length > 0;

  return (
    <Step
      $highlighted={highlighted}
      $clickable={Boolean(onClick)}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
    >
      <Rail>
        <PitchBadge $color={color}>L{pitch.pitch}</PitchBadge>
        {!isLast && <RailLine />}
      </Rail>
      <Content>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          {hasGrade && (
            <ConvertedRouteDifficultyBadge
              routeDifficulties={getDifficulties(feature.tags)}
            />
          )}
          {length && <Meta>{length}</Meta>}
          <BoltCount tags={feature.tags} />
        </Stack>
        {description && <PitchDescription text={description} />}
      </Content>
    </Step>
  );
};

type Props = {
  pitches: MultipitchPitch[];
  highlightedPitch?: number;
  onPitchClick?: (pitch: MultipitchPitch) => void;
};

/** Pitches top to bottom like in a guidebook: pitch, belay, transition, … */
export const MultipitchTimeline = ({
  pitches,
  highlightedPitch,
  onPitchClick,
}: Props) => (
  <Timeline>
    {pitches.map((pitch, position) => (
      <React.Fragment key={getShortId(pitch.feature.osmMeta)}>
        {position > 0 && <Connector label={t('multipitch.belay')} />}
        {position > 0 && startsWithTransition(pitch.feature.tags) && (
          <Connector dotted label={t('multipitch.transition')} />
        )}
        <PitchRow
          pitch={pitch}
          isLast={position === pitches.length - 1}
          highlighted={highlightedPitch === pitch.pitch}
          onClick={onPitchClick ? () => onPitchClick(pitch) : undefined}
        />
      </React.Fragment>
    ))}
  </Timeline>
);
