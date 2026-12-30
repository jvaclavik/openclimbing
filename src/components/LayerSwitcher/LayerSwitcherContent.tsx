import React from 'react';
import PersonAdd from '@mui/icons-material/PersonAdd';
import { isViewInsideBbox, LayersHeader, StyledList } from './helpers';
import { osmappLayers } from './osmappLayers';
import { Layer, useMapStateContext, View } from '../utils/MapStateContext';
import { useIsInCzechia } from '../utils/useIsInCzechia';
import { Overlays } from './Overlays';
import { BaseLayers } from './BaseLayers';
import { Box, Divider, Typography } from '@mui/material';
import { t } from '../../services/intl';
import { SunShadowPanel } from '../Map/SunShadow/SunShadow';
import { RadarPanel } from '../Map/Radar/Radar';
import { PrecipAccumPanel } from '../Map/Radar/PrecipAccum';
import { Terrain3dPanel } from '../Map/Terrain3d/Terrain3d';

type AllLayers = {
  basemapLayers: Layer[];
  overlayLayers: Layer[];
};

const getAllLayers = (
  userLayers: Layer[],
  view: View,
  isInCzechia: boolean,
): AllLayers => {
  const spacer: Layer = { type: 'spacer' as const, key: 'userSpacer' };
  const toLayer = ([key, layer]) => ({ ...layer, key });

  const entries = Object.entries(osmappLayers).filter(([_, layer]) => {
    if (layer.onlyInCzechia) return isInCzechia;
    if (!layer.bboxes) return true;
    return layer.bboxes.some((b) => isViewInsideBbox(view, b));
  });
  const basemaps = entries.filter(([, v]) => v.type === 'basemap');
  const overlays = entries.filter(([, v]) => v.type.startsWith('overlay'));

  const basemapLayers = [
    ...basemaps.map(toLayer),
    ...(userLayers.length ? [spacer] : []),
    ...userLayers.map((layer) => ({
      ...layer,
      key: layer.url,
      Icon: PersonAdd,
    })),
  ];

  return {
    basemapLayers,
    overlayLayers: overlays.map(toLayer),
  };
};

const MapExtras = () => (
  <>
    <Box
      sx={{
        px: 2,
        pt: 1.5,
        pb: 0.5,
      }}
    >
      <Typography
        variant="body2"
        sx={{
          color: 'text.secondary',
        }}
      >
        {t('layerswitcher.extras')}
      </Typography>
    </Box>
    <StyledList dense>
      <Terrain3dPanel />
      <SunShadowPanel />
      <RadarPanel />
      <PrecipAccumPanel />
    </StyledList>
  </>
);

export const LayerSwitcherContent = () => {
  const { view, userLayers } = useMapStateContext();
  const isInCzechia = useIsInCzechia();
  const { basemapLayers, overlayLayers } = getAllLayers(
    userLayers,
    view,
    isInCzechia,
  );

  return (
    <>
      <LayersHeader />
      <Divider />

      <BaseLayers baseLayers={basemapLayers} />
      <Divider />
      <MapExtras />
      <Divider />
      <Overlays overlayLayers={overlayLayers} />
    </>
  );
};
