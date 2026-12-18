import { useMemo, useRef } from 'react';
import styled from '@emotion/styled';
import React from 'react';
import { useClimbingContext } from '../contexts/ClimbingContext';
import { useRouteGroupSelection } from '../Multipitch/RouteGroupSelection';
import { RenderListRow } from './RouteListRow';
import {
  getGroupStartingAt,
  getListMultipitchGroups,
  getPitchInfoByIndex,
} from '../utils/multipitch';
import { MultipitchGroupHeader } from '../Multipitch/MultipitchGroupHeader';
import { PitchIndent } from '../Multipitch/PitchIndent';
import { GradeSystemSelect } from '../GradeSystemSelect';
import { t } from '../../../../services/intl';
import { Box } from '@mui/material';
import { useReplacePhotoIfNeeded } from '../utils/useReplacePhotoIfNeeded';
import { useUserSettingsContext } from '../../../utils/userSettings/UserSettingsContext';
import { useMobileMode } from '../../../helpers';

const Container = styled.div`
  width: 100%;
  margin: 0 auto;
`;

const MaxWidthContainer = styled.div`
  width: 100%;
  max-width: 800px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: row;
`;

const RowInner = styled.div<{
  isSelected: boolean;
  isHovered: boolean;
}>`
  cursor: pointer;
  display: flex;
  justify-content: center;
  -webkit-tap-highlight-color: rgba(255, 255, 255, 0.1);
  background: ${({ isSelected, isHovered, theme }) =>
    isSelected
      ? theme.palette.action.selected
      : isHovered
        ? theme.palette.action.hover
        : 'transparent'};
  position: relative;
  font-size: 16px;
  border-top: dotted 1px ${({ theme }) => theme.palette.divider};
  z-index: ${({ isSelected }) => (isSelected ? '2' : 'auto')};
  transition: background-color 0.1s;
`;

const GroupHeaderRow = styled.div`
  display: flex;
  justify-content: center;
  font-size: 16px;
  border-top: dotted 1px ${({ theme }) => theme.palette.divider};
`;

// Header numbers' centre: row padding 8px + half of the 22px column.
const PITCH_GUIDE_LEFT = 19;

const RowContent = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
`;

const TableHeader = styled.div`
  display: flex;
  justify-content: center;
  font-weight: 700;
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 11px;
  padding-top: 12px;
  padding-bottom: 4px;

  @container (max-width: 220px) {
    display: none;
  }
`;
const NameHeader = styled.div`
  flex: 1;
  padding-left: 40px;
`;

const BottomGradeSystem = styled.div`
  display: flex;
  justify-content: center;
  padding: 12px 8px 4px;
`;

export const RouteListDndContent = () => {
  const {
    routes,
    routeSelectedIndex,
    isRouteSelected,
    isEditMode,
    machine,
    routeIndexHovered,
    setRouteIndexHovered,
  } = useClimbingContext();
  const { selectRouteGroup, isRouteGroupSelected } = useRouteGroupSelection();
  const { userSettings } = useUserSettingsContext();
  const isMobileMode = useMobileMode();
  const parentRef = useRef<HTMLDivElement>(null);
  const replacePhotoIfNeeded = useReplacePhotoIfNeeded();
  const onRowClick = (index: number) => {
    if (userSettings['climbing.showRelatedPhotoByRouteClick'] && !isEditMode) {
      replacePhotoIfNeeded({
        selectedIndex: index,
      });
    }
    const routeNumber = routeSelectedIndex === index ? null : index;
    if (isEditMode) {
      machine.execute('editRoute', { routeNumber });
    } else {
      machine.execute('routeSelect', { routeNumber });
    }
  };

  // Selects all pitches of a multi-pitch route; a second click deselects.
  const onGroupClick = (routeNumbers: number[]) => {
    const first = Math.min(...routeNumbers);
    if (isRouteGroupSelected(routeNumbers)) {
      selectRouteGroup(null);
      machine.execute('routeSelect', { routeNumber: null });
      return;
    }
    if (userSettings['climbing.showRelatedPhotoByRouteClick'] && !isEditMode) {
      replacePhotoIfNeeded({ selectedIndex: first });
    }
    selectRouteGroup(routeNumbers);
    machine.execute(isEditMode ? 'editRoute' : 'routeSelect', {
      routeNumber: first,
    });
  };

  const stopPropagation = (e) => {
    e.stopPropagation();
  };

  const { multipitchGroups, pitchInfo } = useMemo(() => {
    const features = routes.map((route) => route.feature);
    const groups = getListMultipitchGroups(features);
    return {
      multipitchGroups: groups,
      pitchInfo: getPitchInfoByIndex(features, groups),
    };
  }, [routes]);

  return (
    <Container ref={parentRef}>
      {!isMobileMode && (
        <TableHeader>
          <MaxWidthContainer>
            <NameHeader>{t('member_features.climbing')}</NameHeader>
            <Box
              sx={{
                mr: 1,
              }}
            >
              <GradeSystemSelect orderByFeature />
            </Box>
          </MaxWidthContainer>
        </TableHeader>
      )}
      {routes.map((route, index) => {
        const isSelected = isRouteSelected(index);
        const group = getGroupStartingAt(multipitchGroups, index);
        const pitch = pitchInfo[index];
        const row = (
          <RenderListRow
            key={route.id}
            routeId={route.id}
            stopPropagation={stopPropagation}
            parentRef={parentRef}
            feature={route.feature}
            displayName={pitch ? `L${pitch.pitch}` : undefined}
          />
        );
        return (
          <React.Fragment key={route.id ?? index}>
            {group && (
              <GroupHeaderRow>
                <MaxWidthContainer>
                  <RowContent>
                    <MultipitchGroupHeader
                      group={group}
                      selected={isRouteGroupSelected(
                        group.pitches.map((pitch) => pitch.index),
                      )}
                      onClick={() =>
                        onGroupClick(group.pitches.map((pitch) => pitch.index))
                      }
                    />
                  </RowContent>
                </MaxWidthContainer>
              </GroupHeaderRow>
            )}
            <RowInner
              isSelected={isSelected}
              isHovered={routeIndexHovered === index}
              onMouseEnter={() => setRouteIndexHovered(index)}
              onMouseLeave={() => setRouteIndexHovered(null)}
              onClick={() => {
                onRowClick(index);
              }}
            >
              <MaxWidthContainer>
                <RowContent>
                  {pitch ? (
                    <PitchIndent
                      $guideLeft={PITCH_GUIDE_LEFT}
                      $last={pitch.lastInList}
                    >
                      {row}
                    </PitchIndent>
                  ) : (
                    row
                  )}
                </RowContent>
              </MaxWidthContainer>
            </RowInner>
          </React.Fragment>
        );
      })}
      {isMobileMode && (
        <BottomGradeSystem>
          <GradeSystemSelect orderByFeature />
        </BottomGradeSystem>
      )}
    </Container>
  );
};
