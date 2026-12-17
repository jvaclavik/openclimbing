import React, { useState } from 'react';
import styled from '@emotion/styled';
import { IconButton, MenuItem, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import LinearScaleIcon from '@mui/icons-material/LinearScale';
import { t, tPlural } from '../../../../services/intl';
import { useOsmAuthContext } from '../../../utils/OsmAuthContext';
import { useSnackbar } from '../../../utils/SnackbarContext';
import { ConvertedRouteDifficultyBadge } from '../ConvertedRouteDifficultyBadge';
import { useMoreMenu } from '../useMoreMenu';
import { getMultipitchSummary, MultipitchGroup } from '../utils/multipitch';
import { PitchGradeProfile } from './PitchGradeProfile';
import { TickMultipitchDialog } from './TickMultipitchDialog';

const Container = styled.div`
  width: 100%;
  container-type: inline-size;
`;

// Same box as a route row (ClimbingRouteTableRow), so the grade and the "…"
// button line up with the pitch rows below.
const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  border-bottom: solid 1px ${({ theme }) => theme.palette.divider};
`;

const IconColumn = styled.div`
  width: 22px;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  color: ${({ theme }) => theme.palette.text.secondary};
`;

const NameColumn = styled.div`
  flex: 1;
  min-width: 0;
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
  highlightedPitch?: number;
};

/**
 * Row above the pitches of a multi-pitch route: name, pitch count, total
 * length, grade profile, hardest grade and a "…" menu to tick the whole route.
 * The pitch rows themselves stay in the list unchanged, so selecting routes,
 * photo highlighting and keyboard navigation keep working as before.
 */
export const MultipitchGroupHeader = ({ group, highlightedPitch }: Props) => {
  const [tickOpen, setTickOpen] = useState(false);
  const { pitchCount, lengthM, hardest } = getMultipitchSummary(group.pitches);

  return (
    // Clicks from the portaled menu bubble here through the React tree.
    <Container onClick={(e) => e.stopPropagation()}>
      <Row>
        <IconColumn>
          <LinearScaleIcon sx={{ fontSize: 20, transform: 'rotate(90deg)' }} />
        </IconColumn>
        <NameColumn>
          <Typography
            variant="inherit"
            component="h3"
            sx={{ fontWeight: 700, lineHeight: 1.3 }}
          >
            {group.name}
          </Typography>
          <Meta>
            {tPlural('climbing_badges.pitches', pitchCount)}
            {lengthM !== null ? ` · ${lengthM} m` : ''}
          </Meta>
          <PitchGradeProfile
            pitches={group.pitches}
            highlightedPitch={highlightedPitch}
          />
        </NameColumn>
        <GradeContainer>
          {hardest && (
            <ConvertedRouteDifficultyBadge routeDifficulties={[hardest]} />
          )}
        </GradeContainer>
        <MoreMenuContainer>
          <GroupMoreMenu onTick={() => setTickOpen(true)} />
        </MoreMenuContainer>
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
