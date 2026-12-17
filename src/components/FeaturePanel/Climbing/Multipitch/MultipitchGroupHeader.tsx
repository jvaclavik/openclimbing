import React, { useState } from 'react';
import styled from '@emotion/styled';
import { IconButton, MenuItem, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { t, tPlural } from '../../../../services/intl';
import { useOsmAuthContext } from '../../../utils/OsmAuthContext';
import { useSnackbar } from '../../../utils/SnackbarContext';
import { ConvertedRouteDifficultyBadge } from '../ConvertedRouteDifficultyBadge';
import { useMoreMenu } from '../useMoreMenu';
import { getMultipitchSummary, MultipitchGroup } from '../utils/multipitch';
import { PitchGuideStart } from './PitchIndent';
import { TickMultipitchDialog } from './TickMultipitchDialog';

const Container = styled.div`
  width: 100%;
  container-type: inline-size;
`;

// Same box as a route row (ClimbingRouteTableRow), so the grade and the "…"
// button line up with the pitch rows below.
const Row = styled('div', {
  shouldForwardProp: (prop) => !prop.startsWith('$'),
})<{ $clickable: boolean; $selected: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  border-bottom: solid 1px ${({ theme }) => theme.palette.divider};
  cursor: ${({ $clickable }) => ($clickable ? 'pointer' : 'default')};
  background-color: ${({ $selected, theme }) =>
    $selected ? theme.palette.action.selected : 'transparent'};
  transition: background-color 0.1s;

  &:hover {
    background-color: ${({ $clickable, $selected, theme }) =>
      $selected
        ? theme.palette.action.selected
        : $clickable
          ? theme.palette.action.hover
          : 'transparent'};
  }
`;

// Route numbers of the pitches, e.g. "29–31", in the column of the route
// numbers. It may overflow the 22px so the name stays aligned with the rows.
const NumbersColumn = styled.div`
  width: 22px;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 700;
  color: ${({ theme }) => theme.palette.text.secondary};
`;

// Centre of NumbersColumn in the row: 8px padding + half of 22px.
const GUIDE_LEFT = 19;

// "29–31" when the pitches follow each other in the crag, else "9, 12"
const getNumbers = (group: MultipitchGroup) => {
  const numbers = group.pitches
    .map(({ index }) => index + 1)
    .sort((a, b) => a - b);
  const first = numbers[0];
  const last = numbers[numbers.length - 1];
  return last - first === numbers.length - 1
    ? `${first}–${last}`
    : numbers.join(', ');
};

const NameColumn = styled.div`
  flex: 1;
  min-width: 0;
  user-select: text;
  -webkit-user-select: text;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  column-gap: 8px;
  row-gap: 2px;

  @container (max-width: 220px) {
    display: none;
  }
`;

const Meta = styled.span`
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 0.85em;
  white-space: nowrap;
`;

const GradeContainer = styled.div`
  @container (max-width: 220px) {
    margin-right: auto;
  }
`;

const MoreMenuContainer = styled.div`
  @container (max-width: 220px) {
    display: none;
  }
`;

const GroupMoreMenu = ({ onTick }: { onTick: () => void }) => {
  const { MoreMenu, handleClickMore, handleCloseMore } = useMoreMenu();
  const { loggedIn } = useOsmAuthContext();
  const { showToast } = useSnackbar();

  return (
    <>
      <IconButton color="secondary" onClick={handleClickMore}>
        <MoreHorizIcon color="secondary" />
      </IconButton>
      <MoreMenu>
        <MenuItem
          disableRipple
          onClick={(e) => {
            handleCloseMore(e);
            if (!loggedIn) {
              showToast(t('tick.login_required_to_add'), 'warning');
              return;
            }
            onTick();
          }}
        >
          <CheckIcon />
          {t('multipitch.tick_whole_route')}
        </MenuItem>
      </MoreMenu>
    </>
  );
};

type Props = {
  group: MultipitchGroup;
  /** Selects the whole route (all pitches). */
  onClick?: () => void;
  selected?: boolean;
};

/**
 * Row above the pitches of a multi-pitch route: route numbers, name, pitch
 * count, total length, hardest grade and a "…" menu to tick the whole route.
 * The pitch rows stay in the list (shown as "L1", "L2", …), so selecting
 * routes, photo highlighting and keyboard navigation keep working as before.
 */
export const MultipitchGroupHeader = ({
  group,
  onClick,
  selected = false,
}: Props) => {
  const [tickOpen, setTickOpen] = useState(false);
  const { pitchCount, lengthM, hardest } = getMultipitchSummary(group.pitches);

  return (
    // Clicks from the portaled menu bubble here through the React tree.
    <Container onClick={(e) => e.stopPropagation()}>
      <Row
        $clickable={Boolean(onClick)}
        $selected={selected}
        onClick={() => {
          // selecting the name to copy it isn't a click
          if (window.getSelection()?.toString()) return;
          onClick?.();
        }}
        role={onClick ? 'button' : undefined}
        aria-pressed={onClick ? selected : undefined}
      >
        <NumbersColumn>{getNumbers(group)}</NumbersColumn>
        <NameColumn>
          <Typography variant="inherit" component="h3" sx={{ lineHeight: 1.3 }}>
            {group.name}
          </Typography>
          <Meta>
            {tPlural('climbing_badges.pitches', pitchCount)}
            {lengthM !== null ? ` · ${lengthM} m` : ''}
          </Meta>
        </NameColumn>
        <GradeContainer>
          {hardest && (
            <ConvertedRouteDifficultyBadge routeDifficulties={[hardest]} />
          )}
        </GradeContainer>
        <MoreMenuContainer>
          <GroupMoreMenu onTick={() => setTickOpen(true)} />
        </MoreMenuContainer>
        <PitchGuideStart $left={GUIDE_LEFT} />
      </Row>
      {tickOpen && (
        <TickMultipitchDialog
          name={group.name}
          pitches={group.pitches}
          onClose={() => setTickOpen(false)}
        />
      )}
    </Container>
  );
};
