import React, { useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { getLabel } from '../../../../helpers/featureLabel';
import { intl, t } from '../../../../services/intl';
import { Feature } from '../../../../services/types';
import { isClimbingCrag } from '../../../../utils';
import { EmbedType } from '../../../Embed/embedType';
import { getEmbedCode, getEmbedPath } from '../../../Embed/embedUrl';
import { useFeatureContext } from '../../../utils/FeatureContext';
import { osmToClimbingRoutes } from '../../Climbing/contexts/osmToClimbingRoutes';
import { getCragExportPhotoPaths } from '../../Climbing/utils/getCragExportPhotoPaths';
import { ActionButtons } from './ActionButtons';

const DEFAULT_HEIGHT = 450;
const MIN_HEIGHT = 200;

const useHasTopo = (feature: Feature) =>
  useMemo(
    () =>
      isClimbingCrag(feature) &&
      getCragExportPhotoPaths(feature, osmToClimbingRoutes(feature)).length > 0,
    [feature],
  );

const EmbedForm = () => {
  const { feature } = useFeatureContext();
  const hasTopo = useHasTopo(feature);
  const [selectedType, setSelectedType] = useState<EmbedType>();
  const [heightInput, setHeightInput] = useState(`${DEFAULT_HEIGHT}`);

  const type = hasTopo ? (selectedType ?? 'topo') : 'map';
  const height = Math.max(
    MIN_HEIGHT,
    parseInt(heightInput, 10) || DEFAULT_HEIGHT,
  );
  const title = getLabel(feature);
  const path = getEmbedPath(feature, type, intl.lang);
  const code = getEmbedCode({ path, title, height });

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        {hasTopo && (
          <ToggleButtonGroup
            exclusive
            size="small"
            value={type}
            onChange={(_, value) => value && setSelectedType(value)}
          >
            <ToggleButton value="topo">
              {t('sharedialog.embed_topo')}
            </ToggleButton>
            <ToggleButton value="map">
              {t('sharedialog.embed_map')}
            </ToggleButton>
          </ToggleButtonGroup>
        )}
        <TextField
          type="number"
          size="small"
          label={t('sharedialog.embed_height')}
          value={heightInput}
          onChange={({ target }) => setHeightInput(target.value)}
          onBlur={() => setHeightInput(`${height}`)}
          slotProps={{ htmlInput: { min: MIN_HEIGHT, step: 50 } }}
          sx={{ width: 130 }}
        />
      </Stack>
      <iframe
        key={path}
        src={path}
        title={title}
        width="100%"
        height={height}
        style={{ border: 0 }}
      />
      <Stack spacing={0.5} sx={{ alignItems: 'flex-end' }}>
        <TextField
          fullWidth
          multiline
          value={code}
          slotProps={{
            htmlInput: {
              readOnly: true,
              'aria-label': t('sharedialog.embed'),
              style: { fontFamily: 'monospace', fontSize: '0.875rem' },
            },
          }}
        />
        <ActionButtons payload={code} type="text" />
      </Stack>
    </Stack>
  );
};

export const EmbedSection = () => (
  <Accordion
    disableGutters
    elevation={0}
    sx={{ '&:before': { display: 'none' } }}
    slotProps={{ transition: { unmountOnExit: true } }} // don't load the preview until opened
  >
    <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ padding: 0 }}>
      <Typography variant="overline">{t('sharedialog.embed')}</Typography>
    </AccordionSummary>
    <AccordionDetails sx={{ padding: 0 }}>
      <EmbedForm />
    </AccordionDetails>
  </Accordion>
);
