import React from 'react';
import { Button, Stack } from '@mui/material';
import CropFreeIcon from '@mui/icons-material/CropFree';
import IosShareIcon from '@mui/icons-material/IosShare';
import { t } from '../../services/intl';
import { useSnackbar } from '../utils/SnackbarContext';
import { Card } from './Card';
import { showWholeRoute } from './routing/handleRouting';
import { RoutingResult } from './routing/types';

const useShareRoute = () => {
  const { showToast } = useSnackbar();

  return async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(t('sharedialog.copied'), 'success');
    } catch (error) {
      showToast(`${t('error')} – ${error}`, 'error');
    }
  };
};

export const RouteActions = ({ result }: { result: RoutingResult }) => {
  const share = useShareRoute();

  return (
    <Card $padding="8px">
      <Stack direction="row" sx={{ gap: 1 }}>
        <Button
          fullWidth
          startIcon={<CropFreeIcon />}
          onClick={() => showWholeRoute(result)}
          sx={{ height: 44 }}
        >
          {t('directions.navigation.overview')}
        </Button>
        <Button
          fullWidth
          startIcon={<IosShareIcon />}
          onClick={share}
          sx={{ height: 44 }}
        >
          {t('sharedialog.share')}
        </Button>
      </Stack>
    </Card>
  );
};
