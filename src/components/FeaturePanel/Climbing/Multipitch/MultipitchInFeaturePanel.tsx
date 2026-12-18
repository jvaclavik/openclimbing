import React, { useEffect, useState } from 'react';
import Router from 'next/router';
import styled from '@emotion/styled';
import { Box, Typography } from '@mui/material';
import { useFeatureContext } from '../../../utils/FeatureContext';
import { getOsmappLink, getShortId } from '../../../../services/helpers';
import { fetchFeatureFromTiles } from '../../../../services/osm/fetchFeatureFromTiles';
import { t } from '../../../../services/intl';
import { Feature } from '../../../../services/types';
import { parseMultipitchName } from '../utils/routeMapDistribution';
import { getMultipitchGroups, startsWithTransition } from '../utils/multipitch';
import { ClimbingRouteTableRow } from '../RouteList/ClimbingRouteTableRow';
import { getDividedFeaturesBySections } from '../utils/getDividedFeaturesBySections';
import { MultipitchGroupHeader } from './MultipitchGroupHeader';
import { PitchIndent } from './PitchIndent';
import { getMultipitchLink } from './getMultipitchLink';

// Header numbers' centre: row padding 8px + half of the 22px column.
const GUIDE_LEFT = 19;

const Highlight = styled.div<{ $on: boolean }>`
  background-color: ${({ $on, theme }) =>
    $on ? theme.palette.action.selected : 'transparent'};
`;

const Transition = styled.div`
  padding: 4px 8px 4px 42px;
  font-size: 12px;
  color: ${({ theme }) => theme.palette.text.secondary};
`;

const useCragSiblings = (crag: Feature | undefined) => {
  const [siblings, setSiblings] = useState<Feature[] | null>(null);
  const cragId = crag?.osmMeta ? getShortId(crag.osmMeta) : null;

  useEffect(() => {
    setSiblings(null);
    if (!crag?.osmMeta) return undefined;

    let cancelled = false;
    fetchFeatureFromTiles(crag.osmMeta)
      .then((full) => {
        if (!cancelled) setSiblings(full.memberFeatures ?? []);
      })
      .catch(() => {
        // no siblings – the panel simply doesn't show the pitches
      });
    return () => {
      cancelled = true;
    };
  }, [cragId]); // eslint-disable-line react-hooks/exhaustive-deps

  return siblings;
};

/**
 * Detail of one pitch ("Komín přátelství L2"): the whole multi-pitch route
 * with this pitch highlighted. The other pitches are loaded from the crag.
 */
export const MultipitchInFeaturePanel = () => {
  const { feature } = useFeatureContext();
  const parsed = feature?.tags?.climbing
    ? parseMultipitchName(feature.tags.name ?? '')
    : null;
  const crag = parsed
    ? feature.parentFeatures?.find((parent) => parent.tags?.climbing === 'crag')
    : undefined;
  const siblings = useCragSiblings(crag);

  if (!parsed || !siblings) return null;

  // numbered like the crag's route list, so "29–31" matches the crag
  const cragRoutes = getDividedFeaturesBySections(siblings).routes;
  const group = getMultipitchGroups(cragRoutes).find(
    ({ key }) => key === parsed.base.toLocaleLowerCase(),
  );
  if (!group) return null;

  const lastPosition = group.pitches.length - 1;

  return (
    // padding, not margin: the parent Stack resets its children's margins
    <Box sx={{ width: '100%', pb: 2 }}>
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ display: 'block', lineHeight: 2 }}
      >
        {t('multipitch.part_of')} ·{' '}
        {t('multipitch.pitch_of', {
          pitch: String(parsed.pitch),
          count: String(group.pitches.length),
        })}
      </Typography>
      {/* same negative margin as the crag's route rows (ClimbingItem) */}
      <Box sx={{ mx: '-12px' }}>
        <MultipitchGroupHeader
          group={group}
          onClick={() => Router.push(getMultipitchLink(crag, group))}
        />
        {group.pitches.map(
          ({ feature: pitchFeature, pitch, index }, position) => (
            <React.Fragment key={getShortId(pitchFeature.osmMeta)}>
              {position > 0 && startsWithTransition(pitchFeature.tags) && (
                <PitchIndent $guideLeft={GUIDE_LEFT} $dotted>
                  <Transition>{t('multipitch.transition')}</Transition>
                </PitchIndent>
              )}
              <PitchIndent
                $guideLeft={GUIDE_LEFT}
                $last={position === lastPosition}
              >
                <Highlight $on={pitch === parsed.pitch}>
                  <ClimbingRouteTableRow
                    feature={pitchFeature}
                    index={index}
                    displayName={`L${pitch}`}
                    isHoverHighlighted={pitch !== parsed.pitch}
                    onClick={() => {
                      if (pitch !== parsed.pitch) {
                        Router.push(getOsmappLink(pitchFeature));
                      }
                    }}
                  />
                </Highlight>
              </PitchIndent>
            </React.Fragment>
          ),
        )}
      </Box>
    </Box>
  );
};
