import React, { useEffect, useState } from 'react';
import Router from 'next/router';
import { Box, Typography } from '@mui/material';
import { useFeatureContext } from '../../../utils/FeatureContext';
import { getOsmappLink, getShortId } from '../../../../services/helpers';
import { fetchFeatureFromTiles } from '../../../../services/osm/fetchFeatureFromTiles';
import { t } from '../../../../services/intl';
import { Feature } from '../../../../services/types';
import { parseMultipitchName } from '../utils/routeMapDistribution';
import { getMultipitchGroups } from '../utils/multipitch';
import { MultipitchTimeline } from './MultipitchTimeline';
import { MultipitchSummaryLine } from './MultipitchGroupHeader';
import { TickMultipitchButton } from './TickMultipitchButton';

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

  const group = getMultipitchGroups(siblings).find(
    ({ key }) => key === parsed.base.toLocaleLowerCase(),
  );
  if (!group) return null;

  return (
    <Box sx={{ width: '100%', mb: 2 }}>
      <Typography variant="overline" color="text.secondary">
        {t('multipitch.part_of')} ·{' '}
        {t('multipitch.pitch_of', {
          pitch: String(parsed.pitch),
          count: String(group.pitches.length),
        })}
      </Typography>
      <Box sx={{ mb: 1 }}>
        <MultipitchSummaryLine
          name={group.name}
          pitches={group.pitches}
          highlightedPitch={parsed.pitch}
        />
      </Box>
      <MultipitchTimeline
        pitches={group.pitches}
        highlightedPitch={parsed.pitch}
        onPitchClick={({ feature: pitchFeature, pitch }) => {
          if (pitch !== parsed.pitch) {
            Router.push(getOsmappLink(pitchFeature));
          }
        }}
      />
      <TickMultipitchButton name={group.name} pitches={group.pitches} />
    </Box>
  );
};
