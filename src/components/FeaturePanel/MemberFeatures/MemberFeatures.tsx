import React from 'react';
import { Box, Chip, Stack } from '@mui/material';
import Router from 'next/router';
import { getReactKey } from '../../../services/helpers';
import { useFeatureContext } from '../../utils/FeatureContext';
import { PanelLabel } from '../Climbing/PanelLabel';
import { MemberItem } from './MemberItem';
import { ClimbingItem } from './ClimbingItem';
import styled from '@emotion/styled';
import { Feature } from '../../../services/types';
import { isRouteMaster } from '../../../utils';
import { t } from '../../../services/intl';
import { getDividedFeaturesBySections } from '../Climbing/utils/getDividedFeaturesBySections';
import { PhotoCoverageRing } from '../Climbing/PhotoCoverageRing';
import { hasPathOnPhoto } from '../Climbing/utils/photo';
import {
  getGroupStartingAt,
  getListMultipitchGroups,
  getPitchInfoByIndex,
} from '../Climbing/utils/multipitch';
import { MultipitchGroupHeader } from '../Climbing/Multipitch/MultipitchGroupHeader';
import { PitchIndent } from '../Climbing/Multipitch/PitchIndent';
import { getMultipitchLink } from '../Climbing/Multipitch/getMultipitchLink';

// Header numbers' centre: -12px row margin + 8px padding + half of 22px.
const PITCH_GUIDE_LEFT = 7;

const getHeading = (feature: Feature) => {
  if (feature.tags.climbing === 'crag') {
    return t('member_features.climbing');
  }
  if (isRouteMaster(feature)) {
    return t('member_features.routes');
  }
  return t('member_features.subitems');
};

const Ul = styled.ul`
  padding: 0;
  list-style: none;
`;

export const MemberFeatures = () => {
  const { feature } = useFeatureContext();
  const { memberFeatures, tags } = feature;

  if (!memberFeatures?.length) {
    return null;
  }

  const isClimbingArea = tags.climbing === 'area';
  if (isClimbingArea) {
    return null;
  }

  const dividedFeaturesBySections =
    getDividedFeaturesBySections(memberFeatures);
  const climbingRoutesFeatures = dividedFeaturesBySections.routes;
  const otherFeatures = dividedFeaturesBySections.other;
  const headingNum = climbingRoutesFeatures.length || memberFeatures.length;
  const routesWithPhoto = climbingRoutesFeatures.filter((route) =>
    hasPathOnPhoto(route.tags),
  ).length;
  const multipitchGroups = getListMultipitchGroups(climbingRoutesFeatures);
  const pitchInfo = getPitchInfoByIndex(
    climbingRoutesFeatures,
    multipitchGroups,
  );

  return (
    <Box
      sx={{
        mb: 1,
      }}
    >
      <Box
        sx={{
          ml: -2,
          mr: -2,
        }}
      >
        <PanelLabel>
          <Stack
            direction="row"
            sx={{
              gap: 1.5,
              alignItems: 'center',
            }}
          >
            <div>{getHeading(feature)}</div>
            <Chip
              size="small"
              variant="outlined"
              label={
                <Stack
                  direction="row"
                  sx={{
                    gap: 0.75,
                    alignItems: 'center',
                  }}
                >
                  <span>{headingNum}</span>
                  {climbingRoutesFeatures.length > 0 && (
                    <PhotoCoverageRing
                      total={climbingRoutesFeatures.length}
                      withPhoto={routesWithPhoto}
                    />
                  )}
                </Stack>
              }
              sx={{ position: 'relative', top: -3 }}
            />
          </Stack>
        </PanelLabel>
      </Box>
      {climbingRoutesFeatures.length > 0 && (
        <Ul>
          {climbingRoutesFeatures.map((item, index) => {
            const group = getGroupStartingAt(multipitchGroups, index);
            const pitch = pitchInfo[index];
            const row = (
              <ClimbingItem
                feature={item}
                index={index}
                cragFeature={feature}
                displayName={pitch ? `L${pitch.pitch}` : undefined}
              />
            );
            return (
              <React.Fragment key={getReactKey(item)}>
                {group && (
                  // same negative margin as ClimbingItem rows
                  <Box sx={{ mx: '-12px' }}>
                    <MultipitchGroupHeader
                      group={group}
                      onClick={() =>
                        Router.push(getMultipitchLink(feature, group))
                      }
                    />
                  </Box>
                )}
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
              </React.Fragment>
            );
          })}
        </Ul>
      )}
      {otherFeatures.length > 0 && (
        <Ul>
          {otherFeatures.map((member) => (
            <MemberItem key={getReactKey(member)} feature={member} />
          ))}
        </Ul>
      )}
    </Box>
  );
};
